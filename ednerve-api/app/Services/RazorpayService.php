<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;
use RuntimeException;

class RazorpayService
{
    public function createOrder(int $amountPaise, string $receipt, array $notes = []): array
    {
        $key = (string) config('services.razorpay.key_id');
        $secret = (string) config('services.razorpay.key_secret');
        if ($key === '' || $secret === '') {
            throw new RuntimeException('Razorpay is not configured. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET on the API server.');
        }
        try {
            $response = Http::withBasicAuth($key, $secret)
                ->acceptJson()->asJson()->timeout(20)
                ->post('https://api.razorpay.com/v1/orders', [
                    'amount' => $amountPaise,
                    'currency' => 'INR',
                    'receipt' => Str::limit($receipt, 40, ''),
                    'notes' => $notes,
                ]);
        } catch (\Throwable $exception) {
            throw new RuntimeException('Unable to connect to Razorpay. Please try again later.', 0, $exception);
        }
        if (!$response->successful() || !$response->json('id')) {
            throw new RuntimeException('Razorpay could not create the payment order. ' . (string) $response->json('error.description', 'Please try again later.'));
        }
        return ['id' => $response->json('id'), 'amount' => (int) $response->json('amount'), 'currency' => $response->json('currency', 'INR'), 'key_id' => $key];
    }

    public function verifyCapturedPayment(string $orderId, string $paymentId, string $signature, int $expectedAmountPaise): array
    {
        $secret = (string) config('services.razorpay.key_secret');
        $key = (string) config('services.razorpay.key_id');
        if ($secret === '' || $key === '') throw new RuntimeException('Razorpay is not configured.');
        $expected = hash_hmac('sha256', $orderId . '|' . $paymentId, $secret);
        if (!hash_equals($expected, $signature)) throw new RuntimeException('Payment signature verification failed.');
        try {
            $response = Http::withBasicAuth($key, $secret)->acceptJson()->timeout(20)
                ->get('https://api.razorpay.com/v1/payments/' . rawurlencode($paymentId));
        } catch (\Throwable $exception) {
            throw new RuntimeException('Unable to verify payment with Razorpay. Please retry verification later.', 0, $exception);
        }
        if (!$response->successful()) throw new RuntimeException('Unable to verify payment with Razorpay.');
        $payment = $response->json();
        if (($payment['order_id'] ?? null) !== $orderId || (int) ($payment['amount'] ?? 0) !== $expectedAmountPaise || ($payment['currency'] ?? null) !== 'INR') {
            throw new RuntimeException('Razorpay payment does not match this order.');
        }
        if (($payment['status'] ?? null) === 'authorized') {
            try {
                $capture = Http::withBasicAuth($key, $secret)->acceptJson()->asJson()->timeout(20)
                    ->post('https://api.razorpay.com/v1/payments/' . rawurlencode($paymentId) . '/capture', ['amount' => $expectedAmountPaise, 'currency' => 'INR']);
            } catch (\Throwable $exception) {
                throw new RuntimeException('Payment is authorised but capture could not be confirmed. Retry verification later.', 0, $exception);
            }
            if (!$capture->successful()) throw new RuntimeException('Payment is authorised but capture failed. Contact the accounts office before retrying.');
            $payment = $capture->json();
        }
        if (($payment['status'] ?? null) !== 'captured') throw new RuntimeException('Razorpay payment is not captured.');
        return $payment;
    }
}
