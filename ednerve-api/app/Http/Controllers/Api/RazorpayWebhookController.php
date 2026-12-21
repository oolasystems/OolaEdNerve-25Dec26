<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\FeePayment;
use App\Models\StudentFeeDue;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class RazorpayWebhookController extends Controller
{
    public function handle(Request $request)
    {
        $secret = (string) config('services.razorpay.webhook_secret');
        $signature = (string) $request->header('X-Razorpay-Signature');
        abort_if($secret === '' || $signature === '', 401, 'Webhook signature is not configured or missing.');
        $expected = hash_hmac('sha256', $request->getContent(), $secret);
        abort_unless(hash_equals($expected, $signature), 401, 'Invalid Razorpay webhook signature.');

        $event = (string) $request->input('event');
        $payment = $request->input('payload.payment.entity');
        if (!is_array($payment) || empty($payment['order_id']) || empty($payment['id'])) {
            return response()->json(['received' => true, 'ignored' => true]);
        }

        $orderId = (string) $payment['order_id'];
        $paymentId = (string) $payment['id'];
        $amount = (int) ($payment['amount'] ?? 0);
        $currency = (string) ($payment['currency'] ?? '');

        if ($event === 'payment.failed') {
            DB::table('admission_payment_orders')->where('provider_order_reference', $orderId)->where('status', '!=', 'paid')->update(['status' => 'failed', 'updated_at' => now()]);
            DB::table('student_fee_payment_orders')->where('provider_order_reference', $orderId)->where('status', '!=', 'paid')->update(['status' => 'failed', 'updated_at' => now()]);
            return response()->json(['received' => true]);
        }
        if ($event !== 'payment.captured' || ($payment['status'] ?? null) !== 'captured' || $currency !== 'INR') {
            return response()->json(['received' => true, 'ignored' => true]);
        }

        $admissionOrder = DB::table('admission_payment_orders')->where('provider_order_reference', $orderId)->first();
        if ($admissionOrder) {
            abort_unless($amount === (int) round(((float) $admissionOrder->amount) * 100), 422, 'Webhook amount does not match the admission payment order.');
            DB::transaction(function () use ($admissionOrder, $paymentId, $payment, $amount) {
                $locked = DB::table('admission_payment_orders')->where('id', $admissionOrder->id)->lockForUpdate()->first();
                if ($locked->status === 'paid') return;
                $already = DB::table('admission_payment_transactions')->where('institution_id', $locked->institution_id)->where('event_reference', $paymentId)->exists();
                if (!$already) {
                    DB::table('admission_payment_transactions')->insert([
                        'institution_id' => $locked->institution_id, 'payment_order_id' => $locked->id,
                        'provider_transaction_reference' => $paymentId, 'event_reference' => $paymentId,
                        'status' => 'captured', 'amount' => number_format($amount / 100, 2, '.', ''), 'currency' => 'INR',
                        'verified_payload' => json_encode(['event' => 'payment.captured', 'payment_id' => $paymentId, 'order_id' => $payment['order_id'], 'method' => $payment['method'] ?? null]),
                        'processed_at' => now(), 'created_at' => now(), 'updated_at' => now(),
                    ]);
                }
                DB::table('admission_payment_orders')->where('id', $locked->id)->update(['status' => 'paid', 'paid_at' => now(), 'updated_at' => now()]);
            });
            return response()->json(['received' => true, 'processed' => 'admission_fee']);
        }

        $studentOrder = DB::table('student_fee_payment_orders')->where('provider_order_reference', $orderId)->first();
        if (!$studentOrder) return response()->json(['received' => true, 'ignored' => true]);
        abort_unless($amount === (int) $studentOrder->amount_paise, 422, 'Webhook amount does not match the student fee order.');

        DB::transaction(function () use ($studentOrder, $paymentId, $amount) {
            $locked = DB::table('student_fee_payment_orders')->where('id', $studentOrder->id)->lockForUpdate()->first();
            if ($locked->status === 'paid' || $locked->status === 'reconciliation_required') return;
            $allocations = json_decode($locked->due_allocations, true) ?: [];
            $dues = [];
            foreach ($allocations as $allocation) {
                $due = StudentFeeDue::query()->where('institution_id', $locked->institution_id)
                    ->where('student_profile_id', $locked->student_profile_id)->whereKey($allocation['due_id'])->lockForUpdate()->first();
                if (!$due || (int) round(((float) $due->amount - (float) $due->paid_amount) * 100) !== (int) $allocation['amount_paise']) {
                    DB::table('student_fee_payment_orders')->where('id', $locked->id)->update([
                        'status' => 'reconciliation_required', 'provider_payment_reference' => $paymentId, 'updated_at' => now(),
                    ]);
                    return;
                }
                $dues[] = [$due, (int) $allocation['amount_paise']];
            }
            $receipt = 'RCP-' . strtoupper(Str::random(10));
            FeePayment::create([
                'institution_id' => $locked->institution_id, 'student_profile_id' => $locked->student_profile_id,
                'receipt_number' => $receipt, 'amount' => number_format($amount / 100, 2, '.', ''),
                'payment_method' => 'razorpay', 'reference' => $paymentId, 'paid_at' => now(),
                'received_by' => null, 'remarks' => 'Razorpay online payment (webhook verified)',
            ]);
            foreach ($dues as [$due, $amountPaise]) {
                $due->paid_amount = min((float) $due->amount, (float) $due->paid_amount + ($amountPaise / 100));
                $due->status = $due->paid_amount >= (float) $due->amount ? 'paid' : 'partial';
                $due->save();
            }
            DB::table('student_fee_payment_orders')->where('id', $locked->id)->update([
                'status' => 'paid', 'provider_payment_reference' => $paymentId, 'receipt_number' => $receipt,
                'paid_at' => now(), 'updated_at' => now(),
            ]);
        });

        return response()->json(['received' => true, 'processed' => 'student_fee']);
    }
}
