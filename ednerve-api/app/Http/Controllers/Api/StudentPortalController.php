<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Events\DomainNotificationRequested;
use App\Models\AcademicCalendarEvent;
use App\Models\Exam;
use App\Models\ExamEligibility;
use App\Models\ExamSubject;
use App\Models\FeePayment;
use App\Models\FeeRefund;
use App\Models\LessonPlanEntry;
use App\Models\StudentFeeDue;
use App\Models\StudentProfile;
use App\Models\StudentServiceRequest;
use App\Models\SubjectRegistration;
use App\Models\TimetableEntry;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class StudentPortalController extends Controller
{
    private function student(Request $request, bool $allowPreEnrolment = false): StudentProfile
    {
        $user = $request->user();
        abort_unless($user && $user->isInstitutionUser() && $user->hasRole('student'), 403, 'Student access required.');

        $student = StudentProfile::query()
            ->where('institution_id', $user->institution_id)
            ->where('user_id', $user->id)
            ->with([
                'user:id,name,email,phone,status,profile_photo',
                'programme:id,code,name,level,duration_semesters',
                'academicSession:id,code,name,start_date,end_date',
                'academicSection:id,code,name,semester,academic_session_id,programme_id',
            ])->firstOrFail();
        abort_if(!$allowPreEnrolment && $student->enrollment_status !== 'current', 403, 'Your student account is active for first-year fee payment. Academic services will be enabled after enrolment.');
        return $student;
    }

    public function profile(Request $request)
    {
        $student = $this->student($request, true);
        return response()->json(['student' => $student]);
    }

    public function updateProfile(Request $request)
    {
        $student = $this->student($request);
        $data = $request->validate([
            'phone' => ['sometimes', 'nullable', 'string', 'max:30'],
            'guardian_name' => ['sometimes', 'nullable', 'string', 'max:120'],
            'guardian_relation' => ['sometimes', 'nullable', 'string', 'max:40'],
            'guardian_phone' => ['sometimes', 'nullable', 'string', 'max:30'],
            'address_line' => ['sometimes', 'nullable', 'string', 'max:2000'],
            'city' => ['sometimes', 'nullable', 'string', 'max:100'],
            'state' => ['sometimes', 'nullable', 'string', 'max:100'],
            'pin_code' => ['sometimes', 'nullable', 'string', 'max:12'],
        ]);
        if (array_key_exists('phone', $data)) {
            $student->user->phone = $data['phone'];
            $student->user->save();
            unset($data['phone']);
        }
        $student->fill($data)->save();
        return response()->json(['message' => 'Profile updated.', 'student' => $student->fresh([
            'user:id,name,email,phone,status,profile_photo',
            'programme:id,code,name,level,duration_semesters',
            'academicSession:id,code,name,start_date,end_date',
            'academicSection:id,code,name,semester,academic_session_id,programme_id',
        ])]);
    }

    public function academic(Request $request)
    {
        $student = $this->student($request);
        $institutionId = (int) $student->institution_id;
        $curriculum = DB::table('programme_subjects as ps')
            ->join('subjects as s', function ($join) {
                $join->on('s.id', '=', 'ps.subject_id')->on('s.institution_id', '=', 'ps.institution_id');
            })
            ->where('ps.institution_id', $institutionId)
            ->where('ps.programme_id', $student->programme_id)
            ->where('ps.status', 'active')
            ->orderBy('ps.semester')->orderBy('ps.position')
            ->get([
                'ps.id', 'ps.semester', 'ps.requirement_type', 'ps.entry_type',
                'ps.curriculum_code', 'ps.credit_override', 's.id as subject_id',
                's.code', 's.name', 's.credits', 's.subject_type',
            ]);
        $registrations = SubjectRegistration::query()
            ->where('institution_id', $institutionId)
            ->where('student_profile_id', $student->id)
            ->with([
                'academicSession:id,code,name',
                'programmeSubject.subject:id,code,name,credits,subject_type',
                'electiveGroup:id,code,name',
            ])->orderByDesc('id')->get();
        $learningPlan = LessonPlanEntry::query()
            ->where('institution_id', $institutionId)
            ->where('programme_id', $student->programme_id)
            ->where(function ($q) use ($student) {
                $q->whereNull('academic_session_id')->orWhere('academic_session_id', $student->academic_session_id);
            })
            ->where(function ($q) use ($student) {
                $q->whereNull('section')->orWhere('section', $student->academicSection?->code ?? '');
            })
            ->with(['subject:id,code,name', 'faculty:id,name'])
            ->orderByRaw('COALESCE(taught_date, planned_date) DESC')
            ->get(['id', 'subject_id', 'faculty_user_id', 'unit_number', 'topic', 'planned_date', 'taught_date', 'status', 'remarks']);

        return response()->json([
            'student' => $student,
            'curriculum' => $curriculum,
            'registrations' => $registrations,
            'learning_plan' => $learningPlan,
        ]);
    }

    public function calendar(Request $request)
    {
        $student = $this->student($request);
        $events = AcademicCalendarEvent::query()
            ->where('institution_id', $student->institution_id)
            ->where('status', 'active')
            ->where(function ($q) use ($student) {
                $q->whereNull('academic_session_id')
                    ->orWhere('academic_session_id', $student->academic_session_id);
            })
            ->whereDate('starts_on', '>=', now()->subMonths(3)->toDateString())
            ->with('academicSession:id,code,name')
            ->orderBy('starts_on')->get();
        return response()->json(['events' => $events]);
    }

    public function timetable(Request $request)
    {
        $student = $this->student($request);
        $section = $student->academicSection;
        if (!$student->programme_id || !$section) {
            return response()->json(['timetable' => [], 'message' => 'Your academic section has not yet been assigned.']);
        }
        $rows = TimetableEntry::query()
            ->where('institution_id', $student->institution_id)
            ->where('programme_id', $student->programme_id)
            ->where('semester', $section->semester)
            ->where('section', $section->code)
            ->where('status', 'active')
            ->with(['subject:id,code,name,credits,subject_type', 'faculty:id,name',])
            ->orderBy('day_of_week')->orderBy('period_no')->get();
        return response()->json(['timetable' => $rows]);
    }

    public function attendance(Request $request)
    {
        $student = $this->student($request);
        $rows = DB::table('attendance_records as ar')
            ->join('attendance_sheets as sh', function ($join) {
                $join->on('sh.id', '=', 'ar.attendance_sheet_id')->on('sh.institution_id', '=', 'ar.institution_id');
            })
            ->join('timetable_entries as te', function ($join) {
                $join->on('te.id', '=', 'sh.timetable_entry_id')->on('te.institution_id', '=', 'sh.institution_id');
            })
            ->join('subjects as s', function ($join) {
                $join->on('s.id', '=', 'te.subject_id')->on('s.institution_id', '=', 'te.institution_id');
            })
            ->where('ar.institution_id', $student->institution_id)
            ->where('ar.student_profile_id', $student->id)
            ->orderByDesc('sh.date')
            ->get(['ar.id', 'ar.status', 'ar.remarks', 'sh.date', 's.id as subject_id', 's.code', 's.name']);
        $summary = $rows->groupBy('subject_id')->map(function ($items) {
            $present = $items->whereIn('status', ['present', 'late'])->count();
            $total = $items->count();
            return [
                'subject_id' => $items->first()->subject_id,
                'code' => $items->first()->code,
                'name' => $items->first()->name,
                'present' => $present,
                'absent' => $items->where('status', 'absent')->count(),
                'late' => $items->where('status', 'late')->count(),
                'total' => $total,
                'percentage' => $total ? round(($present / $total) * 100, 2) : 0,
            ];
        })->values();
        $total = $rows->count();
        $attended = $rows->whereIn('status', ['present', 'late'])->count();
        return response()->json([
            'summary' => $summary,
            'overall' => ['present' => $attended, 'total' => $total, 'percentage' => $total ? round($attended / $total * 100, 2) : 0],
            'history' => $rows,
            'leave_applications' => DB::table('student_leave_applications')
                ->where('institution_id', $student->institution_id)
                ->where('student_profile_id', $student->id)->orderByDesc('created_at')->get(),
        ]);
    }

    public function examinations(Request $request)
    {
        $student = $this->student($request);
        $exams = Exam::query()
            ->where('institution_id', $student->institution_id)
            ->where('programme_id', $student->programme_id)
            ->where('semester', $student->academicSection?->semester ?? 0)
            ->where(function ($q) use ($student) {
                $q->whereNull('section')->orWhere('section', $student->academicSection?->code ?? '');
            })
            ->with(['academicSession:id,code,name', 'subjects.subject:id,code,name'])
            ->orderByDesc('created_at')->get()
            ->map(function ($exam) use ($student) {
                $result = $exam->status === 'published'
                    ? DB::table('results')->where('institution_id', $student->institution_id)
                        ->where('exam_id', $exam->id)->where('student_profile_id', $student->id)->first()
                    : null;
                $eligibility = ExamEligibility::query()->where('institution_id', $student->institution_id)
                    ->whereIn('exam_subject_id', $exam->subjects->pluck('id'))
                    ->where('student_profile_id', $student->id)->where('status', 'short')->exists();
                return [
                    'id' => $exam->id, 'title' => $exam->title, 'kind' => $exam->kind,
                    'status' => $exam->status, 'instructions' => $exam->instructions,
                    'academic_session' => $exam->academicSession,
                    'subjects' => $exam->subjects->map(fn ($entry) => [
                        'id' => $entry->id, 'code' => $entry->subject?->code, 'name' => $entry->subject?->name,
                        'date' => $entry->exam_date?->toDateString(), 'start_time' => $entry->start_time,
                        'end_time' => $entry->end_time, 'venue' => $entry->venue,
                    ]),
                    'hall_ticket_available' => $exam->status === 'published' && !$eligibility,
                    'eligibility_blocked' => $eligibility,
                    'result' => $result ? [
                        'total_obtained' => $result->total_obtained, 'total_max' => $result->total_max,
                        'percentage' => $result->percentage, 'grade' => $result->grade,
                        'result_status' => $result->result_status,
                    ] : null,
                ];
            });
        return response()->json(['examinations' => $exams]);
    }

    public function hallTicket(Request $request, int $examId)
    {
        $student = $this->student($request);
        $exam = Exam::query()
            ->where('institution_id', $student->institution_id)
            ->where('programme_id', $student->programme_id)
            ->where('semester', $student->academicSection?->semester ?? 0)
            ->where(function ($q) use ($student) {
                $q->whereNull('section')->orWhere('section', $student->academicSection?->code ?? '');
            })
            ->whereKey($examId)
            ->with(['programme:id,code,name', 'academicSession:id,code,name', 'subjects.subject:id,code,name'])
            ->firstOrFail();

        abort_unless($exam->status === 'published', 403, 'Hall tickets are not available for this examination yet.');
        $subjectIds = $exam->subjects->pluck('id');
        $blocked = ExamEligibility::query()
            ->where('institution_id', $student->institution_id)
            ->whereIn('exam_subject_id', $subjectIds)
            ->where('student_profile_id', $student->id)
            ->where('status', 'short')->exists();
        abort_if($blocked, 403, 'Hall ticket is withheld due to examination eligibility. Please contact the examination office.');

        $institution = DB::table('institutions')->where('id', $student->institution_id)->first();
        return response()->json([
            'institution' => ['name' => $institution->name ?? '', 'code' => $institution->code ?? ''],
            'exam' => $exam,
            'student' => $student,
            'hall_ticket_number' => strtoupper(($institution->code ?? 'EXM') . '/' . $exam->id . '/' . ($student->application_number ?? str_pad((string) $student->id, 6, '0', STR_PAD_LEFT))),
        ]);
    }

    public function finance(Request $request)
    {
        $student = $this->student($request, true);
        $dues = StudentFeeDue::query()->where('institution_id', $student->institution_id)
            ->where('student_profile_id', $student->id)
            ->with(['feeHead:id,code,name', 'academicSession:id,code,name'])
            ->orderBy('due_date')->get();
        $payments = FeePayment::query()->where('institution_id', $student->institution_id)
            ->where('student_profile_id', $student->id)->orderByDesc('paid_at')->get();
        $refunds = FeeRefund::query()->where('institution_id', $student->institution_id)
            ->where('student_profile_id', $student->id)
            ->with(['payment:id,receipt_number', 'approver:id,name', 'processor:id,name'])
            ->orderByDesc('created_at')->get();
        $chargeableDues = $dues->where('status', '!=', 'waived');
        $totalDue = round((float) $chargeableDues->sum('amount'), 2);
        $paid = round((float) $chargeableDues->sum('paid_amount'), 2);
        $outstandingDues = $chargeableDues
            ->filter(fn (StudentFeeDue $due) => round((float) $due->amount - (float) $due->paid_amount, 2) > 0)
            ->values()
            ->map(function (StudentFeeDue $due) {
                $due->setAttribute('outstanding_balance', number_format(max(0, (float) $due->amount - (float) $due->paid_amount), 2, '.', ''));
                return $due;
            });
        $institution = DB::table('institutions')->where('id', $student->institution_id)->first(['id', 'name', 'code']);
        return response()->json([
            'institution' => $institution,
            'summary' => ['total_due' => $totalDue, 'total_paid' => $paid, 'balance' => max(0, round($totalDue - $paid, 2))],
            'dues' => $dues,
            'outstanding_dues' => $outstandingDues,
            'payments' => $payments, 'refunds' => $refunds,
            'adjustment_requests' => \App\Models\AdmissionFeeAdjustment::query()
                ->where('institution_id', $student->institution_id)
                ->where('student_profile_id', $student->id)
                ->orderByDesc('created_at')->get(),
        ]);
    }

    /** A student may request a full or partial refund only against their own recorded payment. */
    public function storeRefundRequest(Request $request)
    {
        $student = $this->student($request, true);
        $data = $request->validate([
            'fee_payment_id' => ['required', 'integer'],
            'amount' => ['required', 'numeric', 'gt:0'],
            'reason_code' => ['nullable', Rule::in(['excess_payment', 'duplicate_payment', 'admission_withdrawal', 'course_or_fee_change', 'other'])],
            'reason' => ['required', 'string', 'min:5', 'max:1500'],
        ]);
        $reasonLabels = [
            'excess_payment' => 'Excess payment',
            'duplicate_payment' => 'Duplicate payment',
            'admission_withdrawal' => 'Admission withdrawal',
            'course_or_fee_change' => 'Course / fee change',
            'other' => 'Other',
        ];
        $reason = isset($data['reason_code'])
            ? ($reasonLabels[$data['reason_code']] . ': ' . trim($data['reason']))
            : trim($data['reason']);

        $refund = DB::transaction(function () use ($request, $student, $data, $reason) {
            $payment = FeePayment::query()
                ->where('institution_id', $student->institution_id)
                ->where('student_profile_id', $student->id)
                ->lockForUpdate()->findOrFail((int) $data['fee_payment_id']);
            $reserved = FeeRefund::query()
                ->where('institution_id', $student->institution_id)
                ->where('fee_payment_id', $payment->id)
                ->whereIn('status', ['pending_approval', 'approved', 'processed'])
                ->sum('amount');
            $available = round((float) $payment->amount - (float) $reserved, 2);
            $amount = round((float) $data['amount'], 2);
            abort_if($amount <= 0 || $amount > $available, 422,
                'Refund amount exceeds the available refundable balance of ₹'.number_format(max(0, $available), 2).'.');

            $institution = DB::table('institutions')->where('id', $student->institution_id)->lockForUpdate()->first();
            abort_unless($institution, 404, 'Institution not found.');
            $number = strtoupper($institution->code).'-RF-'.now()->format('Ymd').'-'.str_pad(
                (string) (FeeRefund::where('institution_id', $student->institution_id)->count() + 1), 5, '0', STR_PAD_LEFT);
            return FeeRefund::create([
                'institution_id' => $student->institution_id,
                'fee_payment_id' => $payment->id,
                'student_profile_id' => $student->id,
                'refund_number' => $number,
                'amount' => number_format($amount, 2, '.', ''),
                'reason' => $reason,
                'status' => 'pending_approval',
                'requested_by' => $request->user()->id,
            ]);
        });

        app(\App\Services\AuditService::class)->record(
            $request, event: 'finance.refund.requested', module: 'institution', subject: $refund,
            newValues: $refund->toArray(), institutionId: (int) $student->institution_id,
        );

        if ($student->user) {
            $approvers = \App\Models\User::query()->where('institution_id', $student->institution_id)
                ->where('status', 'active')
                ->whereHas('activeRoleAssignments.role', fn ($q) => $q->whereIn('code', ['institution_admin', 'finance_officer']))
                ->get();
            if ($approvers->isNotEmpty()) {
                DomainNotificationRequested::dispatch(
                    templateKey: 'finance.refund_requested', institutionId: (int) $student->institution_id,
                    recipients: $approvers->all(),
                    variables: ['refund_number' => $refund->refund_number,
                        'amount' => 'INR '.number_format((float) $refund->amount, 2), 'reason' => $refund->reason],
                    options: ['action_url' => '/institution/finance/receipts', 'action_label' => 'Review refund request',
                        'dedupe_key' => 'fee_refund_requested_'.$refund->id],
                );
            }
        }
        return response()->json(['message' => 'Your refund request has been submitted to the Finance Office.',
            'refund' => $refund->load(['payment', 'studentProfile.user'])], 201);
    }

    public function feeAdjustmentRequests(Request $request)
    {
        $student = $this->student($request, true);
        $requests = \App\Models\AdmissionFeeAdjustment::query()
            ->where('institution_id', $student->institution_id)
            ->where('student_profile_id', $student->id)
            ->orderByDesc('created_at')
            ->get();
        return response()->json(['data' => $requests]);
    }

    public function storeFeeAdjustmentRequest(Request $request)
    {
        $student = $this->student($request, true);
        $data = $request->validate([
            'revised_payable_amount' => ['required', 'numeric', 'min:0.01', 'max:999999999'],
            'adjustment_type' => ['required', Rule::in(['lump_sum_settlement', 'partial_waiver'])],
            'reason' => ['required', 'string', 'min:10', 'max:1000'],
        ]);

        $adjustment = DB::transaction(function () use ($student, $data, $request) {
            $application = \App\Models\Application::query()
                ->where('institution_id', $student->institution_id)
                ->where('application_number', $student->application_number)
                ->firstOrFail();

            $dues = StudentFeeDue::query()
                ->where('institution_id', $student->institution_id)
                ->where('student_profile_id', $student->id)
                ->where('status', '!=', 'waived')
                ->lockForUpdate()
                ->get();

            $originalAmount = (float) $dues->sum('amount');
            $alreadyPaid = (float) $dues->sum('paid_amount');
            $revisedAmount = (float) $data['revised_payable_amount'];
            abort_if($revisedAmount < $alreadyPaid, 422, 'Requested amount cannot be less than payments already received.');
            abort_if($originalAmount <= 0, 422, 'No assessed fee dues are available for adjustment.');
            if ($data['adjustment_type'] === 'partial_waiver') {
                abort_if($revisedAmount >= $originalAmount, 422, 'A fee concession must reduce the original assessed amount.');
            } else {
                abort_if($revisedAmount > ($originalAmount - $alreadyPaid), 422, 'The proposed lump-sum payment cannot exceed the current outstanding balance.');
            }

            $pending = \App\Models\AdmissionFeeAdjustment::query()
                ->where('institution_id', $student->institution_id)
                ->where('student_profile_id', $student->id)
                ->where('status', 'pending')->lockForUpdate()->exists();
            abort_if($pending, 409, 'You already have a fee adjustment request awaiting review.');

            return \App\Models\AdmissionFeeAdjustment::create([
                'institution_id' => $student->institution_id,
                'application_id' => $application->id,
                'student_profile_id' => $student->id,
                'original_amount' => $originalAmount,
                'adjusted_amount' => abs($originalAmount - $revisedAmount),
                'revised_payable_amount' => $revisedAmount,
                'reason' => $data['reason'],
                'adjustment_type' => $data['adjustment_type'],
                'status' => 'pending',
                'proposed_by' => $request->user()->id,
                'approval_reference' => (new \App\Models\AdmissionFeeAdjustment())->generateApprovalReference(),
            ]);
        });

        return response()->json([
            'message' => 'Fee adjustment request submitted for institutional review.',
            'request' => $adjustment,
        ], 201);
    }

    public function services(Request $request)
    {
        $student = $this->student($request);
        $requests = StudentServiceRequest::query()->where('institution_id', $student->institution_id)
            ->where('student_profile_id', $student->id)->orderByDesc('created_at')->get();
        $notices = AcademicCalendarEvent::query()->where('institution_id', $student->institution_id)
            ->where('status', 'active')->where(function ($q) use ($student) {
                $q->whereNull('academic_session_id')->orWhere('academic_session_id', $student->academic_session_id);
            })->orderByDesc('starts_on')->limit(50)->get();
        return response()->json(['requests' => $requests, 'notices' => $notices]);
    }

    public function storeServiceRequest(Request $request)
    {
        $student = $this->student($request);
        $data = $request->validate([
            'request_type' => ['required', Rule::in(['grievance', 'general', 'bonafide_certificate', 'transcript', 'fee_receipt_copy', 'other_document'])],
            'subject' => ['required', 'string', 'max:180'],
            'description' => ['required', 'string', 'max:5000'],
        ]);
        $record = StudentServiceRequest::create([
            'institution_id' => $student->institution_id,
            'student_profile_id' => $student->id,
            'request_number' => 'SSR-' . strtoupper(substr(sha1(uniqid((string) $student->id, true)), 0, 10)),
            'request_type' => $data['request_type'],
            'subject' => $data['subject'],
            'description' => $data['description'],
            'status' => 'submitted',
        ]);
        return response()->json(['message' => 'Your request has been submitted.', 'request' => $record], 201);
    }
}
