<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Concerns\RequiresAccountType;
use App\Http\Controllers\Controller;
use App\Http\Requests\UpdateStudentProfileRequest;
use App\Models\Result;
use App\Models\StudentProfile;
use App\Services\AuditService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class StudentController extends Controller
{
    use RequiresAccountType;

    public function __construct(
        private readonly AuditService $audit
    ) {}

    /**
     * List students enrolled at the caller's institution.
     * Filters: ?q=, ?programme_id=, ?academic_session_id=, ?status=
     */
    public function index(Request $request)
    {
        $request->validate([
            'q' => ['nullable', 'string', 'max:120'],
            'programme_id' => ['nullable', 'integer', 'min:1'],
            'academic_session_id' => ['nullable', 'integer', 'min:1'],
            'status' => ['nullable', 'in:current,leave,withheld,graduated,terminated'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ]);

        $institutionId = $request->user()->institution_id;

        $query = StudentProfile::where('institution_id', $institutionId)
            ->with(['user:id,name,email,phone,status', 'programme:id,code,name,level,duration_semesters', 'academicSession:id,code,name'])
            ->orderBy('admitted_on', 'desc');

        if ($q = trim((string) $request->query('q'))) {
            // Keep the OR branch grouped so it can never bypass institution scope.
            $query->where(function ($search) use ($q) {
                $search->whereHas('user', fn ($u) => $u
                    ->where('name', 'like', "%{$q}%")
                    ->orWhere('email', 'like', "%{$q}%"))
                    ->orWhere('application_number', 'like', "%{$q}%")
                    ->orWhere('registration_number', 'like', "%{$q}%");
            });
        }

        if ($programmeId = $request->query('programme_id')) {
            $query->where('programme_id', (int) $programmeId);
        }

        if ($sessionId = $request->query('academic_session_id')) {
            $query->where('academic_session_id', (int) $sessionId);
        }

        if ($status = $request->query('status')) {
            $query->where('enrollment_status', $status);
        }

        return response()->json(
            $query->paginate(min(100, max(1, (int) $request->query('per_page', 20) ?: 20)))
        );
    }

    public function show(Request $request, int $id)
    {
        $student = StudentProfile::where(
            'institution_id',
            $request->user()->institution_id
        )
            ->with([
                'user:id,name,email,phone,status,last_login_at',
                'programme:id,code,name,level,duration_semesters',
                'academicSession:id,code,name',
                'academicSection:id,code,name,semester,academic_session_id',
            ])
            ->findOrFail($id);

        return response()->json([
            'student' => $student,
        ]);
    }

    /**
     * Consolidated Student 360 academic record. Every query is constrained to
     * the authenticated institution and the selected student profile.
     */
    public function academicRecords(Request $request, int $id)
    {
        $user = $request->user();
        abort_unless(
            $user && ($user->isInstitutionAdmin()
                || $user->hasRole('registrar')
                || $user->hasRole('examination_officer')),
            403,
            'You are not allowed to view complete student academic records.'
        );

        $institutionId = (int) $user->institution_id;
        $student = StudentProfile::where('institution_id', $institutionId)
            ->with([
                'user:id,name,email,phone,status',
                'programme:id,code,name,level,duration_semesters',
                'academicSession:id,code,name,start_date,end_date',
                'academicSection:id,code,name,semester,academic_session_id',
            ])
            ->findOrFail($id);

        $registrations = DB::table('subject_registrations as sr')
            ->join('programme_subjects as ps', function ($join) {
                $join->on('ps.id', '=', 'sr.programme_subject_id')
                    ->on('ps.institution_id', '=', 'sr.institution_id');
            })
            ->join('subjects as sub', function ($join) {
                $join->on('sub.id', '=', 'ps.subject_id')
                    ->on('sub.institution_id', '=', 'sr.institution_id');
            })
            ->join('academic_sessions as sess', function ($join) {
                $join->on('sess.id', '=', 'sr.academic_session_id')
                    ->on('sess.institution_id', '=', 'sr.institution_id');
            })
            ->leftJoin('elective_groups as eg', function ($join) {
                $join->on('eg.id', '=', 'sr.elective_group_id')
                    ->on('eg.institution_id', '=', 'sr.institution_id');
            })
            ->where('sr.institution_id', $institutionId)
            ->where('sr.student_profile_id', $student->id)
            ->orderBy('sess.start_date')
            ->orderBy('sr.semester')
            ->orderBy('sub.code')
            ->get([
                'sr.id',
                'sr.semester',
                'sr.status',
                'sr.registered_at',
                'sess.code as session_code',
                'sess.name as session_name',
                'sub.id as subject_id',
                'sub.code as subject_code',
                'sub.name as subject_name',
                'sub.credits as subject_credits',
                'ps.credit_override',
                'ps.requirement_type',
                'eg.name as elective_group_name',
            ]);

        $attendanceBySubject = DB::table('attendance_records as ar')
            ->join('attendance_sheets as ash', function ($join) {
                $join->on('ash.id', '=', 'ar.attendance_sheet_id')
                    ->on('ash.institution_id', '=', 'ar.institution_id');
            })
            ->join('timetable_entries as te', function ($join) {
                $join->on('te.id', '=', 'ash.timetable_entry_id')
                    ->on('te.institution_id', '=', 'ash.institution_id');
            })
            ->join('subjects as sub', function ($join) {
                $join->on('sub.id', '=', 'te.subject_id')
                    ->on('sub.institution_id', '=', 'te.institution_id');
            })
            ->where('ar.institution_id', $institutionId)
            ->where('ar.student_profile_id', $student->id)
            ->groupBy('te.semester', 'sub.id', 'sub.code', 'sub.name')
            ->orderBy('te.semester')
            ->orderBy('sub.code')
            ->get([
                'te.semester',
                'sub.id as subject_id',
                'sub.code as subject_code',
                'sub.name as subject_name',
                DB::raw('COUNT(ar.id) as total_classes'),
                DB::raw("SUM(CASE WHEN ar.status IN ('present', 'late') THEN 1 ELSE 0 END) as attended_classes"),
                DB::raw("SUM(CASE WHEN ar.status = 'absent' THEN 1 ELSE 0 END) as absent_classes"),
            ])
            ->map(function ($row) {
                $row->total_classes = (int) $row->total_classes;
                $row->attended_classes = (int) $row->attended_classes;
                $row->absent_classes = (int) $row->absent_classes;
                $row->attendance_percentage = $row->total_classes > 0
                    ? round($row->attended_classes / $row->total_classes * 100, 2)
                    : 0.0;

                return $row;
            });

        $attendanceTotals = [
            'total_classes' => (int) $attendanceBySubject->sum('total_classes'),
            'attended_classes' => (int) $attendanceBySubject->sum('attended_classes'),
            'absent_classes' => (int) $attendanceBySubject->sum('absent_classes'),
        ];
        $attendanceTotals['attendance_percentage'] = $attendanceTotals['total_classes'] > 0
            ? round($attendanceTotals['attended_classes'] / $attendanceTotals['total_classes'] * 100, 2)
            : null;

        $recentAttendance = DB::table('attendance_records as ar')
            ->join('attendance_sheets as ash', function ($join) {
                $join->on('ash.id', '=', 'ar.attendance_sheet_id')
                    ->on('ash.institution_id', '=', 'ar.institution_id');
            })
            ->join('timetable_entries as te', function ($join) {
                $join->on('te.id', '=', 'ash.timetable_entry_id')
                    ->on('te.institution_id', '=', 'ash.institution_id');
            })
            ->join('subjects as sub', function ($join) {
                $join->on('sub.id', '=', 'te.subject_id')
                    ->on('sub.institution_id', '=', 'te.institution_id');
            })
            ->where('ar.institution_id', $institutionId)
            ->where('ar.student_profile_id', $student->id)
            ->orderByDesc('ash.date')
            ->limit(12)
            ->get([
                'ash.date',
                'ar.status',
                'sub.code as subject_code',
                'sub.name as subject_name',
                'te.semester',
            ]);

        $results = Result::where('institution_id', $institutionId)
            ->where('student_profile_id', $student->id)
            ->with(['exam:id,title,kind,academic_session_id,programme_id,semester,status,published_at', 'exam.academicSession:id,code,name'])
            ->whereHas('exam', fn ($q) => $q->where('status', 'published'))
            ->orderByDesc('computed_at')
            ->get();

        $resultHistory = DB::table('results_history as rh')
            ->join('exams as e', function ($join) {
                $join->on('e.id', '=', 'rh.exam_id')
                    ->on('e.institution_id', '=', 'rh.institution_id');
            })
            ->where('rh.institution_id', $institutionId)
            ->where('rh.student_profile_id', $student->id)
            ->orderByDesc('rh.computed_at')
            ->get([
                'rh.id',
                'rh.exam_id',
                'rh.version',
                'rh.total_obtained',
                'rh.total_max',
                'rh.percentage',
                'rh.grade',
                'rh.result_status',
                'rh.breakdown',
                'rh.computed_at',
                'e.title as exam_title',
                'e.kind as exam_kind',
                'e.semester',
            ])
            ->map(function ($row) {
                $snapshot = json_decode((string) ($row->breakdown ?? ''), true) ?: [];
                $row->subject_results = $snapshot['subjects'] ?? [];
                unset($row->breakdown);

                return $row;
            });

        // GPA is calculated only from published subject-level snapshots for
        // end-semester/supplementary exams. Older aggregate-only result rows
        // are deliberately excluded rather than guessed into subject grades.
        $latestSubjectResults = [];
        foreach ($results as $result) {
            $exam = $result->exam;
            if (! $exam || ! in_array($exam->kind, ['end_sem', 'supplementary'], true)) {
                continue;
            }

            $subjectRows = data_get($result->breakdown, 'subjects', []);
            foreach ($subjectRows as $subjectRow) {
                $subjectId = (int) ($subjectRow['subject_id'] ?? 0);
                $credits = (float) ($subjectRow['credits'] ?? 0);
                $points = $subjectRow['grade_points'] ?? null;
                if ($subjectId < 1 || $credits <= 0 || $points === null) {
                    continue;
                }

                $key = (int) $exam->semester.':'.$subjectId;
                if (! isset($latestSubjectResults[$key])) {
                    $latestSubjectResults[$key] = [
                        'semester' => (int) $exam->semester,
                        'subject_id' => $subjectId,
                        'subject_code' => $subjectRow['code'] ?? '',
                        'subject_name' => $subjectRow['name'] ?? '',
                        'credits' => $credits,
                        'grade' => $subjectRow['grade'] ?? '',
                        'grade_points' => (float) $points,
                        'result_status' => ! empty($subjectRow['pass']) ? 'pass' : 'fail',
                        'computed_at' => optional($result->computed_at)->toISOString(),
                    ];
                }
            }
        }

        $semesterGpa = collect($latestSubjectResults)
            ->groupBy('semester')
            ->map(function ($rows, $semester) {
                $credits = (float) $rows->sum('credits');
                $weightedPoints = (float) $rows->sum(fn ($row) => $row['credits'] * $row['grade_points']);

                return [
                    'semester' => (int) $semester,
                    'credits' => round($credits, 2),
                    'earned_points' => round($weightedPoints, 2),
                    'sgpa' => $credits > 0 ? round($weightedPoints / $credits, 2) : null,
                    'subjects' => $rows->values(),
                ];
            })
            ->sortBy('semester')
            ->values();

        $allCredits = (float) collect($latestSubjectResults)->sum('credits');
        $allWeightedPoints = (float) collect($latestSubjectResults)
            ->sum(fn ($row) => $row['credits'] * $row['grade_points']);

        return response()->json([
            'student' => $student,
            'academic' => [
                'registrations' => $registrations,
                'total_registered_subjects' => $registrations->where('status', 'registered')->count(),
                'completed_subjects' => $registrations->where('status', 'completed')->count(),
            ],
            'attendance' => [
                'summary' => $attendanceTotals,
                'by_subject' => $attendanceBySubject,
                'recent' => $recentAttendance,
            ],
            'examinations' => [
                'published_results' => $results->map(fn ($result) => [
                    'id' => $result->id,
                    'exam_id' => $result->exam_id,
                    'exam_title' => $result->exam?->title,
                    'exam_kind' => $result->exam?->kind,
                    'semester' => $result->exam?->semester,
                    'session' => $result->exam?->academicSession?->code,
                    'published_at' => $result->exam?->published_at,
                    'obtained' => $result->total_obtained,
                    'maximum' => $result->total_max,
                    'percentage' => $result->percentage,
                    'grade' => $result->grade,
                    'status' => $result->result_status,
                    'version' => $result->version,
                    'subject_results' => data_get($result->breakdown, 'subjects', []),
                ])->values(),
                'history' => $resultHistory,
            ],
            'gpa' => [
                'available' => $allCredits > 0,
                'basis' => 'Published end-semester and supplementary subject results with configured ordinance grade points and programme subject credits.',
                'cgpa' => $allCredits > 0 ? round($allWeightedPoints / $allCredits, 2) : null,
                'total_credits' => round($allCredits, 2),
                'semesters' => $semesterGpa,
            ],
        ]);
    }

    public function update(UpdateStudentProfileRequest $request, int $id)
    {
        $this->ensureInstitutionAdmin($request);

        $institutionId = $request->user()->institution_id;

        $student = StudentProfile::where('institution_id', $institutionId)
            ->findOrFail($id);

        $changes = $request->validated();
        $student->update($changes);

        $this->audit->record(
            $request,
            event: 'student_profile.updated',
            module: 'institution',
            subject: $student,
            oldValues: ['changed_fields' => array_keys($changes)],
            newValues: ['changed_fields' => array_keys($changes)],
            institutionId: $institutionId,
        );

        return response()->json([
            'message' => 'Student profile updated.',
            'student' => $student->fresh([
                'user', 'programme', 'academicSession',
            ]),
        ]);
    }

    /**
     * Change enrollment state (current | leave | withheld | graduated | terminated).
     */
    public function updateStatus(Request $request, int $id)
    {
        $this->ensureInstitutionAdmin($request);

        $institutionId = $request->user()->institution_id;

        $validated = $request->validate([
            'enrollment_status' => ['required', 'in:current,leave,withheld,graduated,terminated'],
            'left_on' => ['nullable', 'date', 'after_or_equal:admitted_on'],
            'remarks' => ['nullable', 'string'],
        ]);

        $student = StudentProfile::where('institution_id', $institutionId)
            ->findOrFail($id);

        $beforeStatus = $student->enrollment_status;

        $student->update([
            'enrollment_status' => $validated['enrollment_status'],
            'left_on' => $validated['left_on'] ?? $student->left_on,
            'remarks' => $validated['remarks'] ?? $student->remarks,
        ]);

        $this->audit->record(
            $request,
            event: 'student_profile.status_changed',
            module: 'institution',
            subject: $student,
            oldValues: ['enrollment_status' => $beforeStatus],
            newValues: ['enrollment_status' => $validated['enrollment_status']],
            institutionId: $institutionId,
        );

        return response()->json([
            'message' => 'Enrollment status updated.',
            'student' => $student->fresh(),
        ]);
    }
}
