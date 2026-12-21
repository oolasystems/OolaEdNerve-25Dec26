<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Notification;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class NotificationController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        $query = $user->notifications()->where('institution_id', $user->institution_id);

        $status = $request->string('status', 'all')->toString();
        if ($status === 'unread') {
            $query->whereNull('read_at');
        } elseif ($status === 'read') {
            $query->whereNotNull('read_at');
        }
        if ($request->filled('category')) {
            $query->where('data->category', $request->string('category')->toString());
        }
        if ($request->filled('q')) {
            $q = $request->string('q')->toString();
            $query->where(function ($sub) use ($q) {
                $sub->where('data->title', 'like', '%' . $q . '%')
                    ->orWhere('data->message', 'like', '%' . $q . '%');
            });
        }

        $perPage = min((int) $request->integer('per_page', 20), 50);
        $notifications = $query->paginate($perPage);

        $categories = [
            ['key' => 'admissions', 'label' => 'Admissions', 'description' => 'Admissions related notifications', 'default_channels' => ['in_app' => true, 'email' => true]],
            ['key' => 'academic', 'label' => 'Academic', 'description' => 'Academic related notifications', 'default_channels' => ['in_app' => true, 'email' => true]],
            ['key' => 'examinations', 'label' => 'Examinations', 'description' => 'Examination related notifications', 'default_channels' => ['in_app' => true, 'email' => true]],
            ['key' => 'finance', 'label' => 'Finance', 'description' => 'Finance related notifications', 'default_channels' => ['in_app' => true, 'email' => true]],
            ['key' => 'mentoring', 'label' => 'Mentoring', 'description' => 'Mentoring related notifications', 'default_channels' => ['in_app' => true, 'email' => true]],
            ['key' => 'attendance', 'label' => 'Attendance', 'description' => 'Attendance related notifications', 'default_channels' => ['in_app' => true, 'email' => true]],
            ['key' => 'timetable', 'label' => 'Timetable', 'description' => 'Timetable related notifications', 'default_channels' => ['in_app' => true, 'email' => true]],
            ['key' => 'system', 'label' => 'System', 'description' => 'System related notifications', 'default_channels' => ['in_app' => true, 'email' => true]],
        ];

        return response()->json([
            'notifications' => [
                'current_page' => $notifications->currentPage(),
                'data' => $notifications->items(),
                'last_page' => $notifications->lastPage(),
                'per_page' => $notifications->perPage(),
                'total' => $notifications->total(),
                'from' => $notifications->firstItem(),
                'to' => $notifications->lastItem(),
            ],
            'unread_count' => $user->notifications()->where('institution_id', $user->institution_id)->whereNull('read_at')->count(),
            'categories' => $categories,
        ]);
    }

    public function unreadCount(Request $request): JsonResponse
    {
        $user = $request->user();
        $count = $user->notifications()->where('institution_id', $user->institution_id)->whereNull('read_at')->count();
        return response()->json(['unread_count' => $count]);
    }

    public function markRead(Request $request, string $id): JsonResponse
    {
        $user = $request->user();
        $notification = $user->notifications()->where('id', $id)->where('institution_id', $user->institution_id)->firstOrFail();
        if (! $notification->read_at) {
            $notification->markAsRead();
        }
        $unreadCount = $user->notifications()->where('institution_id', $user->institution_id)->whereNull('read_at')->count();
        return response()->json(['message' => 'Notification marked as read.', 'notification' => $notification->fresh(), 'unread_count' => $unreadCount]);
    }

    public function markAllRead(Request $request): JsonResponse
    {
        $user = $request->user();
        $updated = $user->notifications()->where('institution_id', $user->institution_id)->whereNull('read_at')->update(['read_at' => now()]);
        return response()->json(['message' => 'All notifications marked as read.', 'updated' => $updated, 'unread_count' => 0]);
    }
}
