<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\NotificationPreference;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class NotificationPreferenceController extends Controller
{
    private array $categories = ['admissions', 'academic', 'examinations', 'finance', 'mentoring', 'attendance', 'timetable', 'system'];

    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        $prefs = NotificationPreference::query()
            ->where('user_id', $user->id)
            ->get()
            ->keyBy('category');

        $labels = [
            'admissions' => ['label' => 'Admissions', 'description' => 'Application and admission updates'],
            'academic' => ['label' => 'Academic', 'description' => 'Syllabus, curriculum and academic updates'],
            'examinations' => ['label' => 'Examinations', 'description' => 'Exam schedules, duties and results'],
            'finance' => ['label' => 'Finance', 'description' => 'Fees, payments and receipts'],
            'mentoring' => ['label' => 'Mentoring', 'description' => 'Mentoring meetings and follow-ups'],
            'attendance' => ['label' => 'Attendance', 'description' => 'Attendance alerts and updates'],
            'timetable' => ['label' => 'Timetable', 'description' => 'Timetable changes'],
            'system' => ['label' => 'System', 'description' => 'System and account notifications'],
        ];

        $result = [];
        foreach ($this->categories as $cat) {
            $p = $prefs->get($cat);
            $result[] = [
                'category' => $cat,
                'label' => $labels[$cat]['label'] ?? ucfirst($cat),
                'description' => $labels[$cat]['description'] ?? '',
                'channels' => $p ? ($p->channels ?? ['in_app' => true, 'email' => true]) : ['in_app' => true, 'email' => true],
            ];
        }

        return response()->json(['preferences' => $result, 'editable' => true]);
    }

    public function update(Request $request): JsonResponse
    {
        $user = $request->user();
        $validated = $request->validate([
            'preferences' => ['required', 'array'],
            'preferences.*.category' => ['required', 'string', 'in:' . implode(',', $this->categories)],
            'preferences.*.channels' => ['required', 'array'],
            'preferences.*.channels.in_app' => ['required', 'boolean'],
            'preferences.*.channels.email' => ['required', 'boolean'],
        ]);

        foreach ($validated['preferences'] as $pref) {
            NotificationPreference::updateOrCreate(
                ['user_id' => $user->id, 'category' => $pref['category']],
                [
                    'institution_id' => $user->institution_id,
                    'channels' => $pref['channels'],
                ]
            );
        }

        return $this->index($request);
    }
}
