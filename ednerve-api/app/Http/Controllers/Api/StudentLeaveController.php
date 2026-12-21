<?php

namespace App\Http\Controllers\Api;

use App\Events\DomainNotificationRequested;
use App\Http\Controllers\Controller;
use App\Models\StudentProfile;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Illuminate\Support\Str;

class StudentLeaveController extends Controller
{
    private function student(Request $request): StudentProfile
    {
        $user = $request->user();
        abort_unless($user && $user->isInstitutionUser() && $user->hasRole('student'), 403, 'Student access required.');
        return StudentProfile::query()->where('institution_id', $user->institution_id)->where('user_id', $user->id)->firstOrFail();
    }

    public function index(Request $request)
    {
        $student = $this->student($request);
        $items = DB::table('student_leave_applications')->where('institution_id', $student->institution_id)
            ->where('student_profile_id', $student->id)->latest()->get();
        return response()->json(['leave_applications' => $items]);
    }

    public function store(Request $request)
    {
        $student = $this->student($request);
        $data = $request->validate([
            'leave_type' => ['required', Rule::in(['medical', 'personal', 'family', 'official', 'other'])],
            'from_date' => ['required', 'date', 'after_or_equal:today'],
            'to_date' => ['required', 'date', 'after_or_equal:from_date'],
            'reason' => ['required', 'string', 'min:10', 'max:3000'],
            'supporting_document' => ['nullable', 'file', 'mimes:pdf,jpg,jpeg,png', 'max:5120'],
        ]);
        $overlap = DB::table('student_leave_applications')->where('institution_id', $student->institution_id)
            ->where('student_profile_id', $student->id)->whereIn('status', ['pending', 'approved'])
            ->whereDate('from_date', '<=', $data['to_date'])->whereDate('to_date', '>=', $data['from_date'])->exists();
        if ($overlap) throw ValidationException::withMessages(['from_date' => ['An overlapping pending or approved leave request already exists.']]);
        $path = $request->file('supporting_document')?->store("student-leaves/{$student->institution_id}/{$student->id}", 'local');
        $id = DB::table('student_leave_applications')->insertGetId([
            'institution_id' => $student->institution_id, 'student_profile_id' => $student->id,
            'request_number' => 'LVR-' . strtoupper(Str::random(12)), 'leave_type' => $data['leave_type'],
            'from_date' => $data['from_date'], 'to_date' => $data['to_date'], 'reason' => $data['reason'],
            'supporting_document_disk' => $path ? 'local' : null, 'supporting_document_path' => $path,
            'status' => 'pending', 'created_at' => now(), 'updated_at' => now(),
        ]);
        $leave = DB::table('student_leave_applications')->where('id', $id)->first();
        DomainNotificationRequested::dispatch(
            templateKey: 'timetable_attendance.leave_submitted',
            institutionId: (int) $student->institution_id,
            permissionCode: 'attendance.mark',
            variables: [
                'student_name' => $request->user()->name,
                'request_number' => $leave->request_number,
                'from_date' => $leave->from_date,
                'to_date' => $leave->to_date,
            ],
            options: [
                'action_url' => '/institution/attendance/mark',
                'action_label' => 'Review leave requests',
                'dedupe_key' => "leave_sub_{$id}",
            ],
        );

        return response()->json(['message' => 'Leave application submitted for review.', 'leave_application' => $leave], 201);
    }

    public function staffIndex(Request $request)
    {
        $user = $request->user();
        abort_unless($user->isInstitutionAdmin() || $user->hasPermission('attendance.view'), 403);
        return response()->json(['leave_applications' => DB::table('student_leave_applications as l')
            ->join('student_profiles as s', function ($join) { $join->on('s.id', '=', 'l.student_profile_id')->on('s.institution_id', '=', 'l.institution_id'); })
            ->join('users as u', 'u.id', '=', 's.user_id')->where('l.institution_id', $user->institution_id)
            ->orderByRaw("CASE WHEN l.status='pending' THEN 0 ELSE 1 END")->orderByDesc('l.created_at')
            ->get(['l.*', 'u.name as student_name', 's.registration_number'])]);
    }

    public function downloadDocument(Request $request, int $id)
    {
        $user = $request->user();
        abort_unless($user->isInstitutionAdmin() || $user->hasPermission('attendance.view'), 403);
        $leave = DB::table('student_leave_applications')->where('institution_id', $user->institution_id)->where('id', $id)->first();
        abort_unless($leave && $leave->supporting_document_path && $leave->supporting_document_disk, 404, 'Supporting document not found.');
        abort_unless(Storage::disk($leave->supporting_document_disk)->exists($leave->supporting_document_path), 404, 'Supporting document is unavailable.');
        return Storage::disk($leave->supporting_document_disk)->download($leave->supporting_document_path);
    }

    public function decide(Request $request, int $id)
    {
        $user = $request->user();
        abort_unless($user->isInstitutionAdmin() || $user->hasPermission('attendance.mark'), 403);
        $data = $request->validate(['decision' => ['required', Rule::in(['approved', 'rejected'])], 'remarks' => ['nullable', 'string', 'max:2000']]);
        $updated = DB::table('student_leave_applications')->where('institution_id', $user->institution_id)->where('id', $id)->where('status', 'pending')->update([
            'status' => $data['decision'], 'reviewed_by' => $user->id, 'reviewed_at' => now(), 'review_remarks' => $data['remarks'] ?? null, 'updated_at' => now(),
        ]);
        abort_unless($updated, 404, 'Pending leave application not found.');
        $leave = DB::table('student_leave_applications')->where('id', $id)->first();
        $profile = StudentProfile::where('institution_id', $user->institution_id)->with('user')->find($leave->student_profile_id);
        if ($profile?->user) {
            DomainNotificationRequested::dispatch(
                templateKey: 'timetable_attendance.leave_decided',
                institutionId: (int) $user->institution_id,
                recipients: [$profile->user],
                variables: [
                    'request_number' => $leave->request_number,
                    'from_date' => $leave->from_date,
                    'to_date' => $leave->to_date,
                    'decision' => $data['decision'],
                ],
                options: [
                    'action_url' => '/institution/student/leave',
                    'action_label' => 'View leave status',
                    'dedupe_key' => "leave_dec_{$id}_{$data['decision']}",
                ],
            );
        }

        return response()->json(['message' => 'Leave application ' . $data['decision'] . '.', 'leave_application' => $leave]);
    }
}
