<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Application;
use App\Services\RazorpayService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use RuntimeException;

class ApplicantPaymentController extends Controller
{
    private function owned(Request $request, int $id): Application
    {
        $applicant = $request->user();
        return Application::query()->where('institution_id', $applicant->institution_id)->where('applicant_id', $applicant->id)->whereKey($id)->with('intake')->firstOrFail();
    }

    public function createOrder(Request $request, int $id, RazorpayService $razorpay)
    {
        $application = $this->owned($request, $id);
        abort_unless($application->status === 'draft', 409, 'Only draft applications can be paid.');
        $feePolicy = DB::table('admission_intake_policies')->where('institution_id',$application->institution_id)->where('intake_id',$application->intake_id)->first();
        $feePolicy = $feePolicy ? (json_decode($feePolicy->fee_policy ?: '{}', true) ?: []) : [];
        $feeRequired = (bool)($feePolicy['application_fee_required'] ?? true);
        if (!$feeRequired) return response()->json(['message' => 'Application fee is waived by the approved intake policy.', 'fee_required' => false, 'paid' => true]);
        $feeAmount = array_key_exists('application_fee',$feePolicy) ? (float)$feePolicy['application_fee'] : (float)$application->intake->application_fee;
        $amountPaise = (int) round($feeAmount * 100);
        if ($amountPaise < 1) return response()->json(['message' => 'No application fee is configured for this intake.', 'fee_required' => true], 422);
        $paid = DB::table('admission_payment_orders')->where('institution_id', $application->institution_id)->where('application_id', $application->id)->where('purpose', 'application_fee')->where('status', 'paid')->exists();
        if ($paid) return response()->json(['message' => 'Application fee is already paid.'], 409);
        $existingOrder = DB::table('admission_payment_orders')->where('institution_id', $application->institution_id)
            ->where('application_id', $application->id)->where('purpose', 'application_fee')
            ->where('status', 'created')->where('expires_at', '>', now())->latest('id')->first();
        if ($existingOrder) {
            return response()->json(['order' => [
                'id' => $existingOrder->id, 'order_id' => $existingOrder->provider_order_reference,
                'amount' => (int) round(((float) $existingOrder->amount) * 100), 'currency' => 'INR',
                'key_id' => (string) config('services.razorpay.key_id'), 'name' => 'OolaEdNerve',
                'description' => 'Admission application fee', 'receipt' => $existingOrder->order_number,
            ]]);
        }
        $orderNumber = 'APP-' . strtoupper(Str::random(12));
        try { $gateway = $razorpay->createOrder($amountPaise, $orderNumber, ['institution_id' => (string) $application->institution_id, 'application_id' => (string) $application->id, 'purpose' => 'application_fee']); }
        catch (RuntimeException $e) { return response()->json(['message' => $e->getMessage()], 503); }
        $idOrder = DB::table('admission_payment_orders')->insertGetId([
            'institution_id' => $application->institution_id, 'application_id' => $application->id, 'purpose' => 'application_fee',
            'order_number' => $orderNumber, 'amount' => number_format($amountPaise / 100, 2, '.', ''), 'currency' => 'INR',
            'status' => 'created', 'provider' => 'razorpay', 'provider_order_reference' => $gateway['id'],
            'idempotency_key' => (string) Str::uuid(), 'expires_at' => now()->addMinutes(30), 'created_at' => now(), 'updated_at' => now(),
        ]);
        return response()->json(['order' => ['id' => $idOrder, 'order_id' => $gateway['id'], 'amount' => $amountPaise, 'currency' => 'INR', 'key_id' => $gateway['key_id'], 'name' => 'OolaEdNerve', 'description' => 'Admission application fee', 'receipt' => $orderNumber]]);
    }


    public function history(Request $request, int $id)
    {
        $application = $this->owned($request, $id);

        $orders = DB::table('admission_payment_orders')
            ->where('institution_id', $application->institution_id)
            ->where('application_id', $application->id)
            ->orderByDesc('created_at')
            ->get();

        $orderIds = $orders->pluck('id')->all();
        $transactions = empty($orderIds)
            ? collect()
            : DB::table('admission_payment_transactions')
                ->where('institution_id', $application->institution_id)
                ->whereIn('payment_order_id', $orderIds)
                ->orderByDesc('processed_at')
                ->get()
                ->groupBy('payment_order_id');

        return response()->json([
            'payments' => $orders->map(function ($order) use ($transactions) {
                $attempts = ($transactions->get($order->id) ?? collect())->map(function ($transaction) {
                    $payload = is_array($transaction->verified_payload)
                        ? $transaction->verified_payload
                        : (json_decode((string) $transaction->verified_payload, true) ?: []);

                    return [
                        'payment_id' => $transaction->provider_transaction_reference,
                        'status' => $transaction->status,
                        'amount' => (string) $transaction->amount,
                        'currency' => $transaction->currency,
                        'payment_method' => $payload['method'] ?? null,
                        'processed_at' => $transaction->processed_at,
                    ];
                })->values();

                return [
                    'id' => (int) $order->id,
                    'order_number' => $order->order_number,
                    'purpose' => $order->purpose,
                    'amount' => (string) $order->amount,
                    'currency' => $order->currency,
                    'status' => $order->status,
                    'provider' => $order->provider,
                    'provider_order_reference' => $order->provider_order_reference,
                    'created_at' => $order->created_at,
                    'paid_at' => $order->paid_at,
                    'transactions' => $attempts,
                ];
            })->values(),
        ]);
    }

    public function verify(Request $request, int $id, RazorpayService $razorpay)
    {
        $application = $this->owned($request, $id);
        $data = $request->validate(['order_id' => ['required', 'string', 'max:100'], 'payment_id' => ['required', 'string', 'max:100'], 'signature' => ['required', 'string', 'max:256']]);
        $order = DB::table('admission_payment_orders')->where('institution_id', $application->institution_id)->where('application_id', $application->id)->where('purpose', 'application_fee')->where('provider_order_reference', $data['order_id'])->first();
        abort_unless($order, 404, 'Application payment order not found.');
        if ($order->status === 'paid') return response()->json(['message' => 'Application fee already verified.', 'paid' => true]);
        try { $payment = $razorpay->verifyCapturedPayment($data['order_id'], $data['payment_id'], $data['signature'], (int) round(((float) $order->amount) * 100)); }
        catch (RuntimeException $e) { return response()->json(['message' => $e->getMessage()], 422); }
        DB::transaction(function () use ($application, $order, $data, $payment) {
            $locked = DB::table('admission_payment_orders')->where('id', $order->id)->lockForUpdate()->first();
            if ($locked->status === 'paid') return;
            DB::table('admission_payment_transactions')->insert([
                'institution_id' => $application->institution_id, 'payment_order_id' => $locked->id,
                'provider_transaction_reference' => $data['payment_id'], 'event_reference' => $data['payment_id'],
                'status' => 'captured', 'amount' => $locked->amount, 'currency' => 'INR',
                'verified_payload' => json_encode(['payment_id' => $data['payment_id'], 'order_id' => $data['order_id'], 'status' => $payment['status'] ?? null, 'method' => $payment['method'] ?? null]),
                'processed_at' => now(), 'created_at' => now(), 'updated_at' => now(),
            ]);
            DB::table('admission_payment_orders')->where('id', $locked->id)->update(['status' => 'paid', 'paid_at' => now(), 'updated_at' => now()]);
        });
        return response()->json(['message' => 'Application fee payment verified.', 'paid' => true]);
    }
}
