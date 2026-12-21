<?php

namespace App\Http\Controllers\Api;

use App\Events\DomainNotificationRequested;
use App\Http\Controllers\Controller;
use App\Models\FeePayment;
use App\Models\StudentFeeDue;
use App\Models\StudentProfile;
use App\Services\RazorpayService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use RuntimeException;

class StudentFeePaymentController extends Controller
{
    private function student(Request $request): StudentProfile
    {
        $user = $request->user();
        abort_unless($user && $user->isInstitutionUser() && $user->hasRole('student'), 403, 'Student access required.');
        $student = StudentProfile::query()->where('institution_id', $user->institution_id)->where('user_id', $user->id)->firstOrFail();
        abort_unless(in_array($student->enrollment_status, ['current', 'withheld'], true), 403, 'Student fee payment is not available for this account.');
        return $student;
    }

    public function createOrder(Request $request, RazorpayService $razorpay)
    {
        $student = $this->student($request);
        $data = $request->validate(['due_ids' => ['required', 'array', 'min:1', 'max:30'], 'due_ids.*' => ['required', 'integer', 'distinct']]);
        $dues = StudentFeeDue::query()->where('institution_id', $student->institution_id)->where('student_profile_id', $student->id)
            ->whereIn('id', $data['due_ids'])->whereIn('status', ['pending', 'partial'])->lockForUpdate()->get();
        if ($dues->count() !== count(array_unique($data['due_ids']))) return response()->json(['message' => 'One or more selected dues are unavailable or already paid. Refresh your fee statement.'], 422);
        $allocations = $dues->map(fn($due) => ['due_id' => $due->id, 'amount_paise' => (int) round(((float) $due->amount - (float) $due->paid_amount) * 100)])->filter(fn($a) => $a['amount_paise'] > 0)->values()->all();
        $amount = array_sum(array_column($allocations, 'amount_paise'));
        if ($amount < 1) return response()->json(['message' => 'There is no outstanding balance for the selected dues.'], 422);
        $activeOrders = DB::table('student_fee_payment_orders')->where('institution_id', $student->institution_id)
            ->where('student_profile_id', $student->id)->where('status', 'created')->where('created_at', '>=', now()->subMinutes(25))
            ->orderByDesc('id')->get();
        foreach ($activeOrders as $activeOrder) {
            if ((int) $activeOrder->amount_paise === $amount && (json_decode($activeOrder->due_allocations, true) ?: []) === $allocations) {
                return response()->json(['order' => [
                    'id' => $activeOrder->id,
                    'order_id' => $activeOrder->provider_order_reference,
                    'amount' => $amount,
                    'currency' => 'INR',
                    'key_id' => (string) config('services.razorpay.key_id'),
                    'name' => 'OolaEdNerve',
                    'description' => 'Student fee payment',
                    'receipt' => $activeOrder->order_number,
                ]]);
            }
        }
        $orderNumber = 'STF-' . strtoupper(Str::random(12));
        try {
            $order = $razorpay->createOrder($amount, $orderNumber, ['institution_id' => (string) $student->institution_id, 'student_profile_id' => (string) $student->id, 'purpose' => 'student_fee']);
        } catch (RuntimeException $e) {
            return response()->json(['message' => $e->getMessage()], 503);
        }
        $id = DB::table('student_fee_payment_orders')->insertGetId([
            'institution_id' => $student->institution_id,
            'student_profile_id' => $student->id,
            'order_number' => $orderNumber,
            'provider_order_reference' => $order['id'],
            'due_allocations' => json_encode($allocations),
            'amount_paise' => $amount,
            'currency' => 'INR',
            'status' => 'created',
            'created_at' => now(),
            'updated_at' => now(),
        ]);
        return response()->json(['order' => ['id' => $id, 'order_id' => $order['id'], 'amount' => $amount, 'currency' => 'INR', 'key_id' => $order['key_id'], 'name' => 'OolaEdNerve', 'description' => 'Student fee payment', 'receipt' => $orderNumber]]);
    }

    public function verify(Request $request, RazorpayService $razorpay)
    {
        $student = $this->student($request);
        $data = $request->validate(['order_id' => ['required', 'string', 'max:100'], 'payment_id' => ['required', 'string', 'max:100'], 'signature' => ['required', 'string', 'max:256']]);
        $order = DB::table('student_fee_payment_orders')->where('institution_id', $student->institution_id)->where('student_profile_id', $student->id)->where('provider_order_reference', $data['order_id'])->first();
        abort_unless($order, 404, 'Payment order not found.');
        if ($order->status === 'paid') return response()->json(['message' => 'Payment already verified.', 'receipt_number' => $order->receipt_number]);
        try {
            $payment = $razorpay->verifyCapturedPayment($data['order_id'], $data['payment_id'], $data['signature'], (int) $order->amount_paise);
        } catch (RuntimeException $e) {
            return response()->json(['message' => $e->getMessage()], 422);
        }
        $receipt = DB::transaction(function () use ($student, $order, $data, $payment) {
            $locked = DB::table('student_fee_payment_orders')->where('id', $order->id)->lockForUpdate()->first();
            if ($locked->status === 'paid') return $locked->receipt_number;
            $allocations = json_decode($locked->due_allocations, true) ?: [];
            foreach ($allocations as $allocation) {
                $due = StudentFeeDue::query()->where('institution_id', $student->institution_id)->where('student_profile_id', $student->id)->whereKey($allocation['due_id'])->lockForUpdate()->firstOrFail();
                $balance = max(0, (int) round(((float) $due->amount - (float) $due->paid_amount) * 100));
                if ($balance !== (int) $allocation['amount_paise']) {
                    DB::table('student_fee_payment_orders')->where('id', $locked->id)->update([
                        'status' => 'reconciliation_required',
                        'provider_payment_reference' => $data['payment_id'],
                        'updated_at' => now(),
                    ]);
                    return ['reconciliation_required' => true];
                }
            }
            $receiptNumber = 'RCP-' . strtoupper(Str::random(10));
            $paymentRow = FeePayment::create([
                'institution_id' => $student->institution_id,
                'student_profile_id' => $student->id,
                'receipt_number' => $receiptNumber,
                'amount' => number_format(((int) $locked->amount_paise) / 100, 2, '.', ''),
                'payment_method' => 'upi',
                'reference' => $data['payment_id'],
                'paid_at' => now(),
                'received_by' => null,
                'remarks' => 'Razorpay online payment'
            ]);
            foreach ($allocations as $allocation) {
                $due = StudentFeeDue::query()->where('institution_id', $student->institution_id)->where('student_profile_id', $student->id)->whereKey($allocation['due_id'])->lockForUpdate()->firstOrFail();
                $paid = (float) $due->paid_amount + ((int) $allocation['amount_paise'] / 100);
                $due->paid_amount = min((float) $due->amount, $paid);
                $due->status = $due->paid_amount >= (float) $due->amount ? 'paid' : 'partial';
                $due->save();
            }
            DB::table('student_fee_payment_orders')->where('id', $locked->id)->update(['status' => 'paid', 'provider_payment_reference' => $data['payment_id'], 'receipt_number' => $receiptNumber, 'paid_at' => now(), 'updated_at' => now()]);
            return $receiptNumber;
        });
        if (is_array($receipt) && ($receipt['reconciliation_required'] ?? false)) {
            return response()->json(['message' => 'Razorpay confirmed your payment, but the fee balance changed while checkout was open. The payment has been flagged for accounts-office reconciliation. Do not pay again.', 'payment_status' => 'reconciliation_required'], 409);
        }
        if ($student->user) {
            DomainNotificationRequested::dispatch(
                templateKey: 'finance.payment_received',
                institutionId: (int) $student->institution_id,
                recipients: [$student->user],
                variables: [
                    'amount' => 'INR ' . number_format(((int) $order->amount_paise) / 100, 2),
                    'receipt_number' => (string) $receipt,
                ],
                options: [
                    'action_url' => '/institution/student/fees',
                    'action_label' => 'View receipts',
                    'dedupe_key' => "online_fee_payment_{$receipt}",
                ],
            );
        }

        return response()->json(['message' => 'Payment verified and receipt generated.', 'receipt_number' => $receipt]);
    }
}
