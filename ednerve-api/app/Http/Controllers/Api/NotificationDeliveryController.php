<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\NotificationDelivery;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class NotificationDeliveryController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        $query = NotificationDelivery::query()
            ->where('institution_id', $user->institution_id)
            ->with('user:id,name,email')
            ->orderByDesc('created_at');

        if ($request->filled('status')) {
            $query->where('status', $request->string('status')->toString());
        }
        if ($request->filled('channel')) {
            $query->where('channel', $request->string('channel')->toString());
        }
        if ($request->filled('q')) {
            $q = $request->string('q')->toString();
            $query->where(function ($sub) use ($q) {
                $sub->where('subject', 'like', '%' . $q . '%')
                    ->orWhere('template_key', 'like', '%' . $q . '%')
                    ->orWhere('to_email', 'like', '%' . $q . '%');
            });
        }

        $perPage = min((int) $request->integer('per_page', 25), 100);
        $deliveries = $query->paginate($perPage);

        return response()->json([
            'data' => $deliveries->items(),
            'meta' => [
                'current_page' => $deliveries->currentPage(),
                'last_page' => $deliveries->lastPage(),
                'per_page' => $deliveries->perPage(),
                'total' => $deliveries->total(),
            ],
        ]);
    }

    public function retry(Request $request, int $id): JsonResponse
    {
        $user = $request->user();
        $delivery = NotificationDelivery::query()
            ->where('institution_id', $user->institution_id)
            ->findOrFail($id);

        if (! in_array($delivery->status, ['failed', 'pending'], true)) {
            return response()->json([
                'message' => 'Only failed or pending deliveries can be retried.',
            ], 422);
        }

        app(\App\Services\NotificationService::class)->retryDelivery($delivery);

        return response()->json([
            'message' => 'Delivery retried.',
            'data' => $delivery->fresh(),
        ]);
    }
}
