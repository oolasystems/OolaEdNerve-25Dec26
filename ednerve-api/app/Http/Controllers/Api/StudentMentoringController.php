<?php

namespace App\Http\Controllers\Api;

use App\Events\DomainNotificationRequested;
use App\Http\Controllers\Controller;
use App\Models\StudentProfile;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class StudentMentoringController extends Controller
{
    private function authorizeView(Request $request): int
    {
        $user = $request->user();
        abort_unless($user && $user->isInstitutionUser() && (
            $user->isInstitutionAdmin() || $user->hasPermission('mentoring.view')
            || $user->hasPermission('mentoring.manage')
        ), 403);

        return (int) $user->institution_id;
    }

    private function authorizeManage(Request $request): int
    {
        $user = $request->user();
        abort_unless($user && $user->isInstitutionUser() && (
            $user->isInstitutionAdmin() || $user->hasPermission('mentoring.manage')
        ), 403);

        return (int) $user->institution_id;
    }

    private function student(int $institutionId, int $studentId): StudentProfile
    {
        return StudentProfile::where('institution_id', $institutionId)->findOrFail($studentId);
    }

    public function options(Request $request)
    {
        $institutionId = $this->authorizeView($request);
        $user = $request->user();
        $assignedStudentIds = DB::table('student_mentor_assignments')
            ->where('institution_id', $institutionId)->where('mentor_user_id', $user->id)
            ->whereNull('ends_on')->pluck('student_profile_id');
        $isManager = $user->isInstitutionAdmin() || $user->hasPermission('mentoring.manage');
        $studentsQuery = DB::table('student_profiles as s')
            ->join('users as u', 'u.id', '=', 's.user_id')
            ->where('s.institution_id', $institutionId)
            ->where('s.enrollment_status', 'current')
            ->orderBy('u.name');
        if (! $isManager && ! $user->isInstitutionAdmin()) {
            $studentsQuery->whereIn('s.id', $assignedStudentIds);
        }
        $students = $studentsQuery->get(['s.id', 'u.name', 's.registration_number']);
        if (! $isManager && ! $user->isInstitutionAdmin()) {
            return response()->json(['students' => $students, 'mentors' => DB::table('users')->where('id', $user->id)->get(['id', 'name'])]);
        }
        $mentors = DB::table('users as u')
            ->join('user_role_assignments as ura', function ($join) use ($institutionId) {
                $join->on('ura.user_id', '=', 'u.id')->where('ura.institution_id', '=', $institutionId)->where('ura.status', '=', 'active');
            })
            ->join('roles as r', 'r.id', '=', 'ura.role_id')
            ->where('u.institution_id', $institutionId)->where('u.status', 'active')
            ->whereIn('r.code', ['faculty', 'hod', 'dean', 'academic_coordinator'])
            ->orderBy('u.name')->distinct()->get(['u.id', 'u.name']);

        return response()->json(['students' => $students, 'mentors' => $mentors]);
    }

    public function index(Request $request)
    {
        $institutionId = $this->authorizeView($request);
        $user = $request->user();
        $query = DB::table('student_mentor_assignments as a')
            ->join('student_profiles as s', function ($join) {
                $join->on('s.id', '=', 'a.student_profile_id')->on('s.institution_id', '=', 'a.institution_id');
            })
            ->join('users as student', 'student.id', '=', 's.user_id')
            ->join('users as mentor', 'mentor.id', '=', 'a.mentor_user_id')
            ->where('a.institution_id', $institutionId)
            ->whereNull('a.ends_on')
            ->select('a.id', 'a.student_profile_id', 'student.name as student_name', 's.registration_number',
                'a.mentor_user_id', 'mentor.name as mentor_name', 'a.assignment_type', 'a.starts_on', 'a.workload_limit');

        if (! $user->isInstitutionAdmin() && ! $user->hasPermission('mentoring.manage')) {
            $query->where('a.mentor_user_id', $user->id);
        }

        return response()->json(['assignments' => $query->orderBy('mentor.name')->orderBy('student.name')->get()]);
    }

    public function assign(Request $request)
    {
        $institutionId = $this->authorizeManage($request);
        $data = $request->validate([
            'student_profile_id' => ['required', 'integer'],
            'mentor_user_id' => ['required', 'integer'],
            'assignment_type' => ['required', Rule::in(['gfm', 'tg', 'academic_mentor'])],
            'workload_limit' => ['nullable', 'integer', 'min:1', 'max:500'],
            'starts_on' => ['required', 'date'],
        ]);
        $student = $this->student($institutionId, (int) $data['student_profile_id']);
        $mentor = DB::table('users as u')->join('user_role_assignments as ura', function ($join) use ($institutionId) {
            $join->on('ura.user_id', '=', 'u.id')->where('ura.institution_id', '=', $institutionId)->where('ura.status', '=', 'active');
        })->join('roles as r', 'r.id', '=', 'ura.role_id')
            ->where('u.institution_id', $institutionId)->where('u.id', $data['mentor_user_id'])
            ->where('u.account_type', 'institution')->where('u.status', 'active')
            ->whereIn('r.code', ['faculty', 'hod', 'dean', 'academic_coordinator'])
            ->select('u.id')->first();
        abort_unless($mentor, 422, 'Mentor must be an active user at this institution.');

        $created = DB::transaction(function () use ($request, $institutionId, $student, $mentor, $data) {
            DB::table('users')->where('id', $mentor->id)->lockForUpdate()->first();
            $active = DB::table('student_mentor_assignments')
                ->where('institution_id', $institutionId)->where('mentor_user_id', $mentor->id)
                ->where('assignment_type', $data['assignment_type'])->whereNull('ends_on')
                ->lockForUpdate()->get();
            $currentForStudent = $active->firstWhere('student_profile_id', $student->id);
            $establishedLimit = $active->pluck('workload_limit')->filter()->min();
            $limit = $establishedLimit
                ? min((int) $establishedLimit, (int) ($data['workload_limit'] ?? $establishedLimit))
                : (int) ($data['workload_limit'] ?? 50);
            $activeCount = $active->count() - ($currentForStudent ? 1 : 0);
            abort_if($activeCount >= $limit, 422, 'Mentor workload limit reached.');

            DB::table('student_mentor_assignments')->where('institution_id', $institutionId)
                ->where('student_profile_id', $student->id)->where('assignment_type', $data['assignment_type'])
                ->whereNull('ends_on')->update(['ends_on' => now()->toDateString(), 'updated_at' => now()]);
            $id = DB::table('student_mentor_assignments')->insertGetId([
                'institution_id' => $institutionId, 'student_profile_id' => $student->id,
                'mentor_user_id' => $mentor->id, 'assignment_type' => $data['assignment_type'],
                'workload_limit' => $limit, 'starts_on' => $data['starts_on'],
                'assigned_by' => $request->user()->id, 'created_at' => now(), 'updated_at' => now(),
            ]);

            return DB::table('student_mentor_assignments')->where('id', $id)->first();
        });

        $mentorUser = User::where('institution_id', $institutionId)->find($mentor->id);
        $studentUser = User::where('institution_id', $institutionId)->find($student->user_id);
        $typeLabel = match ($data['assignment_type']) {
            'gfm' => 'Guardian Faculty Member (GFM)',
            'tg' => 'Teacher Guardian (TG)',
            default => 'Academic Mentor',
        };
        $recipients = array_values(array_filter([$mentorUser, $studentUser]));
        if ($recipients !== []) {
            DomainNotificationRequested::dispatch(
                templateKey: 'mentoring.mentor_assigned',
                institutionId: $institutionId,
                recipients: $recipients,
                variables: [
                    'mentor_name' => $mentorUser?->name ?? 'Faculty',
                    'student_name' => $studentUser?->name ?? 'Student',
                    'assignment_type_label' => $typeLabel,
                    'starts_on' => $data['starts_on'],
                ],
                options: [
                    'action_url' => '/institution/mentoring',
                    'action_label' => 'Open mentoring',
                    'dedupe_key' => "mentor_assign_{$created->id}",
                ],
            );
        }

        return response()->json(['assignment' => $created], 201);
    }

    public function guardians(Request $request, int $studentId)
    {
        $institutionId = $this->authorizeView($request);
        $student = $this->student($institutionId, $studentId);

        return response()->json(['guardians' => DB::table('student_guardians')->where('institution_id', $institutionId)
            ->where('student_profile_id', $student->id)->orderByDesc('is_primary')->get()]);
    }

    public function saveGuardian(Request $request, int $studentId)
    {
        $institutionId = $this->authorizeManage($request);
        $student = $this->student($institutionId, $studentId);
        $data = $request->validate([
            'id' => ['nullable', 'integer'], 'name' => ['required', 'string', 'max:160'],
            'relationship' => ['required', 'string', 'max:60'], 'phone' => ['nullable', 'string', 'max:40'],
            'email' => ['nullable', 'email', 'max:190'], 'address' => ['nullable', 'string', 'max:1000'],
            'is_primary' => ['sometimes', 'boolean'], 'is_emergency_contact' => ['sometimes', 'boolean'],
            'contact_consent' => ['sometimes', 'boolean'],
        ]);

        return DB::transaction(function () use ($data, $student, $institutionId) {
            if (! empty($data['is_primary'])) {
                DB::table('student_guardians')->where('institution_id', $institutionId)
                    ->where('student_profile_id', $student->id)->update(['is_primary' => false]);
            }
            $id = $data['id'] ?? null;
            unset($data['id']);
            if ($id) {
                $updated = DB::table('student_guardians')->where('institution_id', $institutionId)
                    ->where('student_profile_id', $student->id)->where('id', $id)->update([...$data, 'updated_at' => now()]);
                abort_unless($updated, 404);
            } else {
                $id = DB::table('student_guardians')->insertGetId([...$data, 'institution_id' => $institutionId,
                    'student_profile_id' => $student->id, 'created_at' => now(), 'updated_at' => now()]);
            }

            return response()->json(['guardian' => DB::table('student_guardians')->where('id', $id)->first()]);
        });
    }

    public function records(Request $request, int $studentId)
    {
        $institutionId = $this->authorizeView($request);
        $student = $this->student($institutionId, $studentId);
        $query = DB::table('student_mentoring_records as r')->join('users as mentor', 'mentor.id', '=', 'r.mentor_user_id')
            ->where('r.institution_id', $institutionId)->where('r.student_profile_id', $student->id)
            ->select('r.id', 'r.mentor_user_id', 'mentor.name as mentor_name', 'r.interaction_type',
                'r.occurred_at', 'r.subject', 'r.notes', 'r.follow_up_action', 'r.follow_up_due_on', 'r.visibility');
        $user = $request->user();
        if (! $user->isInstitutionAdmin() && ! $user->hasPermission('mentoring.manage')) {
            $query->where('r.mentor_user_id', $user->id);
        }

        return response()->json(['records' => $query->orderByDesc('r.occurred_at')->paginate(30)]);
    }

    public function saveRecord(Request $request, int $studentId)
    {
        $institutionId = $this->authorizeView($request);
        $student = $this->student($institutionId, $studentId);
        $data = $request->validate([
            'mentor_user_id' => ['required', 'integer'], 'interaction_type' => ['required', Rule::in(['meeting', 'call', 'email', 'other'])],
            'occurred_at' => ['required', 'date'], 'subject' => ['required', 'string', 'max:180'],
            'notes' => ['required', 'string', 'max:10000'], 'follow_up_action' => ['nullable', 'string', 'max:3000'],
            'follow_up_due_on' => ['nullable', 'date'], 'visibility' => ['sometimes', Rule::in(['staff', 'guardian'])],
        ]);
        $activeAssignment = DB::table('student_mentor_assignments')->where('institution_id', $institutionId)
            ->where('student_profile_id', $student->id)->where('mentor_user_id', $data['mentor_user_id'])->whereNull('ends_on')->exists();
        abort_unless($activeAssignment, 422, 'The selected user is not an active mentor for this student.');
        abort_unless($request->user()->isInstitutionAdmin()
            || $request->user()->hasPermission('mentoring.manage')
            || (int) $request->user()->id === (int) $data['mentor_user_id'], 403);
        $id = DB::table('student_mentoring_records')->insertGetId([
            ...$data, 'institution_id' => $institutionId, 'student_profile_id' => $student->id,
            'recorded_by' => $request->user()->id, 'visibility' => $data['visibility'] ?? 'staff',
            'created_at' => now(), 'updated_at' => now(),
        ]);

        if (! empty($data['follow_up_due_on'])) {
            $mentorUser = User::where('institution_id', $institutionId)->find($data['mentor_user_id']);
            $studentUser = User::where('institution_id', $institutionId)->find($student->user_id);
            if ($mentorUser) {
                DomainNotificationRequested::dispatch(
                    templateKey: 'mentoring.follow_up_reminder',
                    institutionId: $institutionId,
                    recipients: [$mentorUser],
                    variables: [
                        'student_name' => $studentUser?->name ?? 'Student',
                        'subject' => $data['subject'],
                        'follow_up_due_on' => $data['follow_up_due_on'],
                    ],
                    options: [
                        'action_url' => '/institution/mentoring',
                        'action_label' => 'View mentoring records',
                        'dedupe_key' => "mentor_followup_{$id}",
                    ],
                );
            }
        }

        return response()->json(['record' => DB::table('student_mentoring_records')->where('id', $id)->first()], 201);
    }

    public function interventions(Request $request)
    {
        $institutionId = $this->authorizeView($request);
        $user = $request->user();
        $isManager = $user->isInstitutionAdmin() || $user->hasPermission('mentoring.manage');
        $assignedStudentIds = DB::table('student_mentor_assignments')->where('institution_id', $institutionId)
            ->where('mentor_user_id', $user->id)->whereNull('ends_on')->pluck('student_profile_id');
        $query = DB::table('student_interventions as i')->join('student_profiles as s', function ($join) {
            $join->on('s.id', '=', 'i.student_profile_id')->on('s.institution_id', '=', 'i.institution_id');
        })->join('users as u', 'u.id', '=', 's.user_id')
            ->where('i.institution_id', $institutionId)
            ->select('i.*', 'u.name as student_name', 's.registration_number');
        if (! $isManager) {
            $query->where(function ($scope) use ($user, $assignedStudentIds) {
                $scope->where('i.assigned_to', $user->id)->orWhereIn('i.student_profile_id', $assignedStudentIds);
            });
        }
        if ($request->filled('status')) {
            $query->where('i.status', $request->validate(['status' => ['in:open,in_progress,resolved,closed']])['status']);
        }

        return response()->json(['interventions' => $query->orderByRaw("CASE WHEN i.status IN ('open','in_progress') THEN 0 ELSE 1 END")
            ->orderBy('i.review_due_on')->paginate(30)]);
    }

    public function saveIntervention(Request $request)
    {
        $institutionId = $this->authorizeManage($request);
        $data = $request->validate([
            'student_profile_id' => ['required', 'integer'], 'assigned_to' => ['nullable', 'integer'],
            'category' => ['required', Rule::in(['academic', 'attendance', 'wellbeing', 'conduct', 'other'])],
            'severity' => ['required', Rule::in(['low', 'medium', 'high', 'urgent'])],
            'title' => ['required', 'string', 'max:180'], 'description' => ['required', 'string', 'max:5000'],
            'action_plan' => ['nullable', 'string', 'max:5000'], 'review_due_on' => ['nullable', 'date'],
        ]);
        $student = $this->student($institutionId, (int) $data['student_profile_id']);
        if (! empty($data['assigned_to'])) {
            abort_unless(DB::table('users')->where('id', $data['assigned_to'])->where('institution_id', $institutionId)->exists(), 422);
        }
        $id = DB::table('student_interventions')->insertGetId([
            ...$data, 'institution_id' => $institutionId, 'student_profile_id' => $student->id,
            'opened_by' => $request->user()->id, 'created_at' => now(), 'updated_at' => now(),
        ]);

        if (! empty($data['assigned_to'])) {
            $assignee = User::where('institution_id', $institutionId)->find($data['assigned_to']);
            $studentUser = User::where('institution_id', $institutionId)->find($student->user_id);
            if ($assignee) {
                DomainNotificationRequested::dispatch(
                    templateKey: 'mentoring.intervention_assigned',
                    institutionId: $institutionId,
                    recipients: [$assignee],
                    variables: [
                        'title' => $data['title'],
                        'severity' => $data['severity'],
                        'student_name' => $studentUser?->name ?? 'Student',
                    ],
                    options: [
                        'action_url' => '/institution/mentoring',
                        'action_label' => 'Review intervention',
                        'dedupe_key' => "intervention_{$id}",
                    ],
                );
            }
        }

        return response()->json(['intervention' => DB::table('student_interventions')->where('id', $id)->first()], 201);
    }

    public function updateIntervention(Request $request, int $id)
    {
        $institutionId = $this->authorizeManage($request);
        $data = $request->validate([
            'status' => ['sometimes', Rule::in(['open', 'in_progress', 'resolved', 'closed'])],
            'action_plan' => ['sometimes', 'nullable', 'string', 'max:5000'],
            'review_due_on' => ['sometimes', 'nullable', 'date'],
        ]);
        $row = DB::table('student_interventions')->where('institution_id', $institutionId)->where('id', $id)->first();
        abort_unless($row, 404);
        DB::table('student_interventions')->where('id', $id)->update([
            ...$data, 'resolved_at' => in_array($data['status'] ?? '', ['resolved', 'closed'], true) ? now() : $row->resolved_at,
            'updated_at' => now(),
        ]);

        return response()->json(['intervention' => DB::table('student_interventions')->where('id', $id)->first()]);
    }

    public function report(Request $request)
    {
        $institutionId = $this->authorizeView($request);
        $user = $request->user();
        $isManager = $user->isInstitutionAdmin() || $user->hasPermission('mentoring.manage');
        $assignedStudentIds = DB::table('student_mentor_assignments')->where('institution_id', $institutionId)
            ->where('mentor_user_id', $user->id)->whereNull('ends_on')->pluck('student_profile_id');
        $assignmentsQuery = DB::table('student_mentor_assignments as a')->join('users as u', 'u.id', '=', 'a.mentor_user_id')
            ->where('a.institution_id', $institutionId)->whereNull('a.ends_on')
            ->groupBy('a.mentor_user_id', 'u.name', 'a.assignment_type')
            ->select('a.mentor_user_id', 'u.name as mentor_name', 'a.assignment_type', DB::raw('COUNT(*) as mentee_count'));
        $activitiesQuery = DB::table('student_mentoring_records')->where('institution_id', $institutionId)
            ->select('interaction_type', DB::raw('COUNT(*) as count'))->groupBy('interaction_type');
        $interventionsQuery = DB::table('student_interventions')->where('institution_id', $institutionId)
            ->select('status', DB::raw('COUNT(*) as count'))->groupBy('status');
        if (! $isManager) {
            $assignmentsQuery->where('a.mentor_user_id', $user->id);
            $activitiesQuery->where('mentor_user_id', $user->id);
            $interventionsQuery->where(function ($scope) use ($user, $assignedStudentIds) {
                $scope->where('assigned_to', $user->id)->orWhereIn('student_profile_id', $assignedStudentIds);
            });
        }
        $assignments = $assignmentsQuery->get();
        $activities = $activitiesQuery->get();
        $interventions = $interventionsQuery->get();
        $attendanceQuery = DB::table('attendance_records as ar')
            ->join('student_profiles as sp', function ($join) {
                $join->on('sp.id', '=', 'ar.student_profile_id')->on('sp.institution_id', '=', 'ar.institution_id');
            })
            ->join('users as u', 'u.id', '=', 'sp.user_id')
            ->where('ar.institution_id', $institutionId)
            ->groupBy('sp.id', 'u.name', 'sp.registration_number')
            ->havingRaw('SUM(CASE WHEN ar.status IN (?, ?) THEN 1 ELSE 0 END) * 100.0 / NULLIF(COUNT(ar.id), 0) < ?', ['present', 'late', 75])
            ->select('sp.id as student_profile_id', 'u.name as student_name', 'sp.registration_number',
                DB::raw('COUNT(ar.id) as total_classes'),
                DB::raw("SUM(CASE WHEN ar.status IN ('present','late') THEN 1 ELSE 0 END) as attended_classes"));
        $performanceQuery = DB::table('results as r')
            ->join('student_profiles as sp', function ($join) {
                $join->on('sp.id', '=', 'r.student_profile_id')->on('sp.institution_id', '=', 'r.institution_id');
            })
            ->join('users as u', 'u.id', '=', 'sp.user_id')
            ->join('exams as e', function ($join) {
                $join->on('e.id', '=', 'r.exam_id')->on('e.institution_id', '=', 'r.institution_id');
            })
            ->where('r.institution_id', $institutionId)->where('e.status', 'published')
            ->where('r.percentage', '<', 40)
            ->select('sp.id as student_profile_id', 'u.name as student_name', 'sp.registration_number',
                'e.title as exam_title', 'r.percentage', 'r.computed_at')
            ->orderByDesc('r.computed_at');
        if (! $isManager) {
            $attendanceQuery->whereIn('sp.id', $assignedStudentIds);
            $performanceQuery->whereIn('sp.id', $assignedStudentIds);
        }
        $attendanceAlerts = $attendanceQuery->orderBy('student_name')->limit(500)->get()
            ->map(function ($row) {
                $row->attendance_percentage = $row->total_classes > 0
                    ? round($row->attended_classes / $row->total_classes * 100, 2) : 0;
                $row->alert_type = 'low_attendance';

                return $row;
            });
        $performanceAlerts = $performanceQuery->limit(500)->get()
            ->map(function ($row) {
                $row->alert_type = 'low_performance';

                return $row;
            });

        return response()->json([
            'assignments' => $assignments,
            'activities' => $activities,
            'interventions' => $interventions,
            'alerts' => ['low_attendance' => $attendanceAlerts, 'low_performance' => $performanceAlerts],
        ]);
    }
}
