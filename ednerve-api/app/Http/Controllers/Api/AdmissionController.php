<?php

namespace App\Http\Controllers\Api;

use App\Events\DomainNotificationRequested;
use App\Http\Controllers\Concerns\RequiresAccountType;
use App\Http\Controllers\Controller;
use App\Http\Requests\StoreAdmissionIntakeRequest;
use App\Http\Requests\UpdateAdmissionIntakeRequest;
use App\Models\AcademicSession;
use App\Models\AdmissionApplicant;
use App\Models\AdmissionIntake;
use App\Models\Application;
use App\Models\AuditLog;
use App\Models\Institution;
use App\Models\Programme;
use App\Models\Role;
use App\Models\StudentEnrolment;
use App\Models\StudentProfile;
use App\Models\User;
use App\Notifications\AccountActivationNotification;
use App\Notifications\StudentPasswordSetupNotification;
use App\Services\AccountActivationService;
use App\Services\AuditService;
use App\Services\StudentIdentifierService;
use Illuminate\Database\QueryException;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Http\Request;
use Illuminate\Notifications\AnonymousNotifiable;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;

class AdmissionController extends Controller
{
    use RequiresAccountType;

    public function __construct(
        private readonly AuditService $audit,
        private readonly AccountActivationService $activation
    ) {}

    /**
     * Institution-scoped operational summary for the admissions workspace.
     */
    public function dashboard(Request $request)
    {
        $institutionId = $request->user()->institution_id;

        $applications = Application::query()
            ->where('institution_id', $institutionId)
            // Drafts are applicant work in progress and are not reviewable.
            ->where('status', '!=', 'draft');
        $statusCounts = (clone $applications)
            ->select('status', DB::raw('COUNT(*) as aggregate'))
            ->groupBy('status')
            ->pluck('aggregate', 'status');

        $intakes = AdmissionIntake::query()
            ->where('institution_id', $institutionId)
            ->with(['programme:id,code,name', 'academicSession:id,code,name'])
            ->withCount('applications')
            ->withCount(['applications as enrolled_count' => fn ($query) => $query->where('status', 'enrolled')])
            ->orderByDesc('open_date')
            ->limit(6)
            ->get()
            ->map(fn ($intake) => [
                'id' => $intake->id,
                'name' => $intake->name,
                'programme' => $intake->programme ? [
                    'code' => $intake->programme->code,
                    'name' => $intake->programme->name,
                ] : null,
                'session' => $intake->academicSession ? [
                    'code' => $intake->academicSession->code,
                    'name' => $intake->academicSession->name,
                ] : null,
                'open_date' => optional($intake->open_date)->toDateString(),
                'close_date' => optional($intake->close_date)->toDateString(),
                'status' => $intake->status,
                'seat_capacity' => (int) $intake->seat_capacity,
                'applications_count' => (int) $intake->applications_count,
                'enrolled_count' => (int) $intake->enrolled_count,
                'seats_remaining' => max(0, (int) $intake->seat_capacity - (int) $intake->enrolled_count),
            ]);

        $pendingDocuments = DB::table('admission_application_documents')
            ->where('institution_id', $institutionId)
            ->where('verification_status', 'pending')
            ->count();

        $applicationsAwaitingDocumentReview = DB::table('admission_application_documents')
            ->where('institution_id', $institutionId)
            ->where('verification_status', 'pending')
            ->distinct('application_id')
            ->count('application_id');

        $recentApplications = (clone $applications)
            ->with(['intake:id,name,programme_id,academic_session_id', 'intake.programme:id,code,name', 'intake.academicSession:id,code,name'])
            ->orderByDesc('created_at')
            ->limit(8)
            ->get(['id', 'intake_id', 'first_name', 'middle_name', 'last_name', 'application_number', 'status', 'created_at'])
            ->map(fn ($application) => [
                'id' => $application->id,
                'application_number' => $application->application_number,
                'applicant_name' => $application->full_name,
                'status' => $application->status,
                'created_at' => $application->created_at,
                'programme' => $application->intake?->programme?->name,
                'session' => $application->intake?->academicSession?->name,
            ]);

        return response()->json([
            'summary' => [
                'total_applications' => (int) $statusCounts->sum(),
                'new' => (int) ($statusCounts['new'] ?? 0),
                'under_review' => (int) ($statusCounts['under_review'] ?? 0),
                'shortlisted' => (int) ($statusCounts['shortlisted'] ?? 0),
                'waitlisted' => (int) ($statusCounts['waitlisted'] ?? 0),
                'offered' => (int) ($statusCounts['offered'] ?? 0),
                'admitted' => (int) ($statusCounts['admitted'] ?? 0),
                'rejected' => (int) ($statusCounts['rejected'] ?? 0),
                'enrolled' => (int) ($statusCounts['enrolled'] ?? 0),
                'pending_document_files' => (int) $pendingDocuments,
                'applications_with_pending_documents' => (int) $applicationsAwaitingDocumentReview,
                'active_intakes' => AdmissionIntake::where('institution_id', $institutionId)->where('status', 'open')->count(),
            ],
            'intakes' => $intakes,
            'recent_applications' => $recentApplications,
        ]);
    }

    // ========== INCOMES ==========

    /**
     * List intakes for the caller's institution with counts per intake.
     */
    public function intakes(Request $request)
    {
        $institutionId = $request->user()->institution_id;

        $intakes = AdmissionIntake::where('institution_id', $institutionId)
            ->with(['programme:id,code,name', 'academicSession:id,code,name'])
            ->withCount(['applications', 'applications as enrolled_count' => fn ($q) => $q->where('status', 'enrolled')])
            ->orderByDesc('open_date')
            ->get()
            ->map(fn ($intake) => [
                'id' => $intake->id,
                'name' => $intake->name,
                'programme' => $intake->programme ? [
                    'id' => $intake->programme->id,
                    'code' => $intake->programme->code,
                    'name' => $intake->programme->name,
                ] : null,
                'session' => $intake->academicSession ? [
                    'id' => $intake->academicSession->id,
                    'code' => $intake->academicSession->code,
                    'name' => $intake->academicSession->name,
                ] : null,
                'open_date' => optional($intake->open_date)->toDateString(),
                'close_date' => optional($intake->close_date)->toDateString(),
                'seat_capacity' => $intake->seat_capacity,
                'status' => $intake->status,
                'application_fee' => $intake->application_fee,
                'applications_count' => $intake->applications_count,
                'admitted_count' => Application::where('institution_id', $institutionId)
                    ->where('intake_id', $intake->id)
                    ->where('status', 'admitted')
                    ->count(),
                'enrolled_count' => (int) $intake->enrolled_count,
                'seats_remaining' => max(0, $intake->seat_capacity - (int) $intake->enrolled_count),
            ]);

        return response()->json([
            'intakes' => $intakes,
        ]);
    }

    public function storeIntake(StoreAdmissionIntakeRequest $request)
    {
        $this->ensureInstitutionPermission($request, 'admissions.intakes.manage');

        $institutionId = $request->user()->institution_id;
        $validated = $request->validated();

        $programme = Programme::where('institution_id', $institutionId)
            ->findOrFail($validated['programme_id']);
        $session = AcademicSession::where('institution_id', $institutionId)
            ->findOrFail($validated['academic_session_id']);

        $intakeId = DB::transaction(function () use ($validated, $institutionId) {
            $intake = AdmissionIntake::create([
                'institution_id' => $institutionId,
                'name' => $validated['name'],
                'programme_id' => $validated['programme_id'],
                'academic_session_id' => $validated['academic_session_id'],
                'open_date' => $validated['open_date'],
                'close_date' => $validated['close_date'],
                'seat_capacity' => $validated['seat_capacity'],
                'status' => $validated['status'] ?? 'open',
                'application_fee' => $validated['application_fee'] ?? null,
            ]);

            return $intake->id;
        });

        // Re-fetch the exact record created inside the transaction.
        $intake = AdmissionIntake::where('institution_id', $institutionId)
            ->with(['programme:id,code,name', 'academicSession:id,code,name'])
            ->findOrFail($intakeId);

        $this->audit->record(
            $request,
            event: 'admission.intake_created',
            module: 'institution',
            subject: $intake,
            newValues: $intake->toArray(),
            institutionId: $institutionId,
        );

        return response()->json([
            'message' => 'Admission intake created successfully.',
            'intake' => $intake,
        ], 201);
    }

    public function updateIntake(UpdateAdmissionIntakeRequest $request, int $id)
    {
        $this->ensureInstitutionPermission($request, 'admissions.intakes.manage');

        $institutionId = $request->user()->institution_id;

        $intake = AdmissionIntake::where('institution_id', $institutionId)
            ->withCount('applications')
            ->findOrFail($id);

        $before = $intake->toArray();

        // Programme/session changes are not allowed once applications exist.
        if (
            $intake->applications_count > 0 &&
            (
                $request->has('programme_id') ||
                $request->has('academic_session_id')
            )
        ) {
            abort(422, 'Programme and session cannot be changed after applications have been received.');
        }

        $intake->update($request->validated());

        $this->audit->record(
            $request,
            event: 'admission.intake_updated',
            module: 'institution',
            subject: $intake,
            oldValues: $before,
            newValues: $intake->fresh()?->toArray(),
            institutionId: $institutionId,
        );

        return response()->json([
            'message' => 'Admission intake updated successfully.',
            'intake' => $intake->fresh(['programme', 'academicSession']),
        ]);
    }

    public function destroyIntake(Request $request, int $id)
    {
        $this->ensureInstitutionPermission($request, 'admissions.intakes.manage');

        $institutionId = $request->user()->institution_id;

        $intake = AdmissionIntake::where('institution_id', $institutionId)
            ->withCount('applications')
            ->findOrFail($id);

        abort_if(
            $intake->applications_count > 0,
            422,
            'This intake cannot be deleted because applications have been received.'
        );

        $before = $intake->toArray();
        $intake->delete();

        $this->audit->record(
            $request,
            event: 'admission.intake_deleted',
            module: 'institution',
            subject: $intake,
            oldValues: $before,
            institutionId: $institutionId,
        );

        return response()->json([
            'message' => 'Admission intake deleted successfully.',
        ]);
    }

    // ========== APPLICATIONS ==========

    /**
     * List applications for the caller's institution.
     * Filters: ?intake_id=, ?status=, ?q=search, ?page=, ?per_page=
     */
    public function applications(Request $request)
    {
        $validated = $request->validate([
            'intake_id' => ['sometimes', 'integer', 'min:1'],
            'status' => ['sometimes', 'string', 'in:new,under_review,shortlisted,waitlisted,offered,rejected,admitted,enrolled'],
            'document_status' => ['sometimes', 'string', 'in:pending,returned,verified,complete'],
            'q' => ['sometimes', 'nullable', 'string', 'max:120'],
            'per_page' => ['sometimes', 'integer', 'min:1', 'max:100'],
            'page' => ['sometimes', 'integer', 'min:1'],
        ]);

        $institutionId = $request->user()->institution_id;

        $query = Application::where('institution_id', $institutionId)
            // Drafts are applicant work in progress and are not reviewable.
            ->where('status', '!=', 'draft')
            ->with([
                'intake' => fn ($intakeQuery) => $intakeQuery
                    ->select('id', 'institution_id', 'programme_id', 'academic_session_id', 'name', 'seat_capacity')
                    ->withCount([
                        'applications as enrolled_count' => fn ($applicationsQuery) => $applicationsQuery
                            ->where('institution_id', $institutionId)
                            ->where('status', 'enrolled'),
                    ]),
                'intake.programme:id,code,name',
                'intake.academicSession:id,code,name',
                'enrolledUser:id,name,email,status',
                'enrolledUser.studentProfile:id,institution_id,user_id,registration_number',
            ])
            ->addSelect([
                'pending_documents_count' => DB::table('admission_application_documents')
                    ->selectRaw('COUNT(*)')
                    ->whereColumn('admission_application_documents.application_id', 'applications.id')
                    ->whereColumn('admission_application_documents.institution_id', 'applications.institution_id')
                    ->where('verification_status', 'pending'),
                'returned_documents_count' => DB::table('admission_application_documents')
                    ->selectRaw('COUNT(*)')
                    ->whereColumn('admission_application_documents.application_id', 'applications.id')
                    ->whereColumn('admission_application_documents.institution_id', 'applications.institution_id')
                    ->where('verification_status', 'returned'),
                'verified_documents_count' => DB::table('admission_application_documents')
                    ->selectRaw('COUNT(*)')
                    ->whereColumn('admission_application_documents.application_id', 'applications.id')
                    ->whereColumn('admission_application_documents.institution_id', 'applications.institution_id')
                    ->where('verification_status', 'verified'),
                'total_documents_count' => DB::table('admission_application_documents')
                    ->selectRaw('COUNT(*)')
                    ->whereColumn('admission_application_documents.application_id', 'applications.id')
                    ->whereColumn('admission_application_documents.institution_id', 'applications.institution_id'),
            ])
            ->orderByDesc('created_at');

        if ($intakeId = $validated['intake_id'] ?? null) {
            $query->where('intake_id', (int) $intakeId);
        }

        if ($status = $validated['status'] ?? null) {
            $query->where('status', $status);
        }

        if ($documentStatus = $validated['document_status'] ?? null) {
            $documentQuery = DB::table('admission_application_documents')
                ->whereColumn('admission_application_documents.application_id', 'applications.id')
                ->whereColumn('admission_application_documents.institution_id', 'applications.institution_id');

            if ($documentStatus === 'complete') {
                $query->whereExists((clone $documentQuery))
                    ->whereNotExists((clone $documentQuery)->where('verification_status', '!=', 'verified'));
            } else {
                $query->whereExists((clone $documentQuery)->where('verification_status', $documentStatus));
            }
        }

        if ($q = trim((string) ($validated['q'] ?? ''))) {
            $query->where(fn ($where) => $where
                ->where('application_number', 'like', "%{$q}%")
                ->orWhere('first_name', 'like', "%{$q}%")
                ->orWhere('last_name', 'like', "%{$q}%")
                ->orWhere('email', 'like', "%{$q}%")
                ->orWhere('phone', 'like', "%{$q}%"));
        }

        $applications = $query->paginate((int) ($validated['per_page'] ?? 20));

        // Expose available seats alongside the authoritative intake capacity.
        // Availability is based on enrolled applications, not total applications.
        $applications->getCollection()->each(function ($application) {
            if ($application->intake) {
                $intake = $application->intake;
                $intake->setAttribute(
                    'seats_remaining',
                    max(0, (int) $intake->seat_capacity - (int) $intake->enrolled_count)
                );
            }
        });

        return response()->json($applications);
    }

    public function show(Request $request, int $id)
    {
        $application = Application::where('institution_id', $request->user()->institution_id)
            ->with([
                'intake.programme:id,code,name',
                'intake.academicSession:id,code,name',
                'reviewer:id,name,email',
                'enrolledUser:id,name,email,status',
                'enrolledUser.studentProfile:id,institution_id,user_id,registration_number',
                'applicant:id,full_name,email,mobile_country_code,mobile',
            ])
            ->findOrFail($id);

        $canViewDocuments = $this->userCanViewAdmissionDocuments($request);
        $canScrutinize = $this->userHasAdmissionPermission($request, 'admissions.applications.scrutinize');
        $canVerifyDocuments = $this->userHasAdmissionPermission($request, 'admissions.documents.verify');

        $preUserId = $application->pre_enrolment_user_id ?: $application->enrolled_user_id;
        $preUser = $preUserId
            ? User::where('institution_id', $application->institution_id)->whereKey($preUserId)->first()
            : null;
        $preProfile = $preUser
            ? StudentProfile::where('institution_id', $application->institution_id)->where('user_id', $preUser->id)->first()
            : null;
        $feeDues = $preProfile ? DB::table('student_fee_dues')->where('institution_id', $application->institution_id)->where('student_profile_id', $preProfile->id)->get() : collect();
        $feePaid = $feeDues->isNotEmpty() && $feeDues->every(fn ($due) => $due->status === 'paid');
        $latestActivation = $preUser
            ? DB::table('user_activation_tokens')->where('user_id', $preUser->id)->orderByDesc('id')->first()
            : null;
        $activationStatus = ! $preUser
            ? 'not_created'
            : ($preUser->status === 'active'
                ? 'activated'
                : (($latestActivation && ! $latestActivation->used_at && \Illuminate\Support\Carbon::parse($latestActivation->expires_at)->isPast())
                    ? 'activation_expired'
                    : 'activation_pending'));

        return response()->json([
            'application' => $application,
            'fee_payment' => [
                'student_account_prepared' => (bool) $preProfile,
                'account_status' => $preUser?->status,
                'activation_status' => $activationStatus,
                'student_email' => $preUser?->email,
                'total' => (float) $feeDues->sum('amount'),
                'paid' => (float) $feeDues->sum('paid_amount'),
                'is_fully_paid' => $feePaid,
                'due_count' => $feeDues->count(),
            ],
            'review' => $this->buildApplicationReviewData($application, $canViewDocuments, $canScrutinize, $canVerifyDocuments),
        ]);
    }

    /** Download one applicant document through an authenticated, institution-scoped route. */
    public function downloadApplicationDocument(Request $request, int $id, int $documentId)
    {
        abort_unless(
            $this->userCanViewAdmissionDocuments($request),
            403,
            'You do not have permission to view applicant documents.'
        );

        $application = Application::query()
            ->where('institution_id', $request->user()->institution_id)
            ->findOrFail($id);

        $document = DB::table('admission_application_documents')
            ->where('institution_id', $application->institution_id)
            ->where('application_id', $application->id)
            ->where('id', $documentId)
            ->first();

        abort_if(! $document, 404, 'Application document not found.');

        abort_unless(in_array($document->storage_disk, ['local', 's3'], true), 404, 'Application document storage is unavailable.');

        try {
            $disk = Storage::disk($document->storage_disk);
            abort_unless($disk->exists($document->storage_key), 404, 'Application document file not found.');

            // Stream through Laravel's response factory instead of calling
            // FilesystemAdapter::download(), which is not available on every
            // configured filesystem adapter/version.
            $stream = $disk->readStream($document->storage_key);
            abort_unless(is_resource($stream), 404, 'Application document file could not be opened.');

            return response()->streamDownload(
                function () use ($stream): void {
                    try {
                        fpassthru($stream);
                    } finally {
                        if (is_resource($stream)) {
                            fclose($stream);
                        }
                    }
                },
                $document->original_filename ?: 'application-document',
                [
                    'Content-Type' => $document->mime_type ?: 'application/octet-stream',
                    'Cache-Control' => 'private, no-store, max-age=0',
                ]
            );
        } catch (\InvalidArgumentException $exception) {
            abort(404, 'Application document storage is unavailable.');
        }
    }

    private function userCanViewAdmissionDocuments(Request $request): bool
    {
        $user = $request->user();
        if (! $user || ! $user->isInstitutionUser()) {
            return false;
        }

        // Institution administrators receive this permission in the canonical
        // AdmissionWorkflowPermissionSeeder; retain their established admin access.
        if ($user->isInstitutionAdmin()) {
            return true;
        }

        return DB::table('user_role_assignments as ura')
            ->join('roles as r', 'r.id', '=', 'ura.role_id')
            ->join('role_permission as rp', 'rp.role_id', '=', 'r.id')
            ->join('permissions as p', 'p.id', '=', 'rp.permission_id')
            ->where('ura.user_id', $user->id)
            ->where('ura.institution_id', $user->institution_id)
            ->where('ura.status', 'active')
            ->where('r.status', 'active')
            ->where('p.status', 'active')
            ->where('p.code', 'admissions.documents.view')
            ->where(fn ($query) => $query->whereNull('ura.starts_at')->orWhere('ura.starts_at', '<=', now()))
            ->where(fn ($query) => $query->whereNull('ura.ends_at')->orWhere('ura.ends_at', '>=', now()))
            ->exists();
    }

    private function buildApplicationReviewData(Application $application, bool $canViewDocuments, bool $canScrutinize, bool $canVerifyDocuments): array
    {
        $sections = [];
        if ($application->form_version_id) {
            $answers = DB::table('admission_application_answers')
                ->where('institution_id', $application->institution_id)
                ->where('application_id', $application->id)
                ->where('form_version_id', $application->form_version_id)
                ->pluck('answer_value', 'field_key');

            $sectionRows = DB::table('admission_form_sections')
                ->where('institution_id', $application->institution_id)
                ->where('form_version_id', $application->form_version_id)
                ->where('is_visible', true)
                ->orderBy('sort_order')
                ->get();

            foreach ($sectionRows as $section) {
                $fields = DB::table('admission_form_fields')
                    ->where('institution_id', $application->institution_id)
                    ->where('section_id', $section->id)
                    ->where('is_visible', true)
                    ->orderBy('sort_order')
                    ->get();

                $sections[] = [
                    'id' => $section->id,
                    'key' => $section->section_key,
                    'title' => $section->title,
                    'description' => $section->description,
                    'fields' => $fields->map(function ($field) use ($answers) {
                        $raw = $answers->get($field->field_key);
                        $value = $raw === null ? null : json_decode($raw, true);
                        $options = DB::table('admission_form_field_options')
                            ->where('field_id', $field->id)
                            ->where('institution_id', $field->institution_id)
                            ->where('is_active', true)
                            ->orderBy('sort_order')
                            ->get(['option_value as value', 'option_label as label']);

                        return [
                            'key' => $field->field_key,
                            'label' => $field->label,
                            'type' => $field->field_type,
                            'answer' => $value,
                            'options' => $options,
                        ];
                    })->values(),
                ];
            }
        }

        $qualifications = DB::table('admission_application_qualifications')
            ->where('institution_id', $application->institution_id)
            ->where('application_id', $application->id)
            ->orderBy('sort_order')
            ->orderBy('id')
            ->get();

        $documents = $canViewDocuments
            ? DB::table('admission_application_documents')
                ->where('institution_id', $application->institution_id)
                ->where('application_id', $application->id)
                ->orderBy('document_type')
                ->orderByDesc('created_at')
                ->get(['id', 'document_type', 'original_filename', 'mime_type', 'file_size', 'verification_status', 'review_notes', 'reviewed_at', 'created_at'])
                ->map(fn ($document) => [
                    'id' => $document->id,
                    'document_type' => $document->document_type,
                    'original_filename' => $document->original_filename,
                    'mime_type' => $document->mime_type,
                    'file_size' => $document->file_size,
                    'verification_status' => $document->verification_status,
                    'review_notes' => $document->review_notes,
                    'reviewed_at' => $document->reviewed_at,
                    'uploaded_at' => $document->created_at,
                    'download_url' => "/api/admissions/applications/{$application->id}/documents/{$document->id}",
                ])->values()
            : collect();

        $clarifications = DB::table('admission_clarification_requests')
            ->where('institution_id', $application->institution_id)
            ->where('application_id', $application->id)
            ->orderByDesc('created_at')
            ->get()
            ->map(fn ($row) => $this->clarificationPayload($row))
            ->values();

        $events = DB::table('admission_application_events')
            ->where('institution_id', $application->institution_id)
            ->where('application_id', $application->id)
            ->orderBy('occurred_at')
            ->orderBy('id')
            ->get(['id', 'event_type', 'from_status', 'to_status', 'remarks', 'actor_type', 'actor_id', 'metadata', 'occurred_at'])
            ->map(function ($event) {
                $event->metadata = $event->metadata ? json_decode($event->metadata, true) : null;

                return $event;
            });

        return [
            'form_sections' => $sections,
            'qualifications' => $qualifications,
            'documents' => $documents,
            'can_view_documents' => $canViewDocuments,
            'clarifications' => $clarifications,
            'can_scrutinize' => $canScrutinize,
            'can_verify_documents' => $canVerifyDocuments,
            'events' => $events,
        ];
    }

    /** Create an applicant clarification request for a submitted application. */
    public function createClarification(Request $request, int $id)
    {
        abort_unless($this->userHasAdmissionPermission($request, 'admissions.applications.scrutinize'), 403);

        $institutionId = $request->user()->institution_id;
        $application = Application::query()
            ->where('institution_id', $institutionId)
            ->whereIn('status', ['new', 'under_review', 'shortlisted', 'waitlisted'])
            ->findOrFail($id);

        $validated = $request->validate([
            'request_text' => ['required', 'string', 'min:5', 'max:5000'],
            'requested_fields' => ['sometimes', 'nullable', 'array', 'max:50'],
            'requested_fields.*' => ['string', 'max:120'],
            'due_at' => ['sometimes', 'nullable', 'date', 'after:now'],
        ]);

        $clarification = DB::transaction(function () use ($request, $application, $validated, $institutionId) {
            $clarification = DB::table('admission_clarification_requests')->insertGetId([
                'institution_id' => $institutionId,
                'application_id' => $application->id,
                'request_text' => trim($validated['request_text']),
                'requested_fields' => isset($validated['requested_fields'])
                    ? json_encode(array_values(array_unique($validated['requested_fields'])), JSON_THROW_ON_ERROR)
                    : null,
                'status' => 'open',
                'due_at' => $validated['due_at'] ?? null,
                'requested_by' => $request->user()->id,
                'created_at' => now(),
                'updated_at' => now(),
            ]);

            DB::table('admission_application_events')->insert([
                'institution_id' => $institutionId,
                'application_id' => $application->id,
                'event_type' => 'clarification_requested',
                'from_status' => null,
                'to_status' => 'open',
                'remarks' => trim($validated['request_text']),
                'actor_type' => 'institution_user',
                'actor_id' => $request->user()->id,
                'metadata' => json_encode(['clarification_id' => $clarification], JSON_THROW_ON_ERROR),
                'occurred_at' => now(),
                'created_at' => now(),
                'updated_at' => now(),
            ]);

            return $clarification;
        });

        $application = Application::where('institution_id', $institutionId)->with('intake.programme')->findOrFail($id);
        DomainNotificationRequested::dispatch(
            templateKey: 'admissions.clarification_requested',
            institutionId: (int) $institutionId,
            email: $application->email,
            recipientName: $application->full_name ?: 'Applicant',
            variables: [
                'application_number' => $application->application_number,
                'request_summary' => Str::limit(trim($validated['request_text']), 220),
            ],
            options: [
                'dedupe_key' => "clarification_req_{$clarification}",
            ],
        );

        return response()->json([
            'message' => 'Clarification request sent to the applicant.',
            'clarification' => $this->clarificationPayload(
                DB::table('admission_clarification_requests')->where('id', $clarification)->first()
            ),
        ], 201);
    }

    /** Resolve a clarification after the institution has reviewed the applicant response. */
    public function resolveClarification(Request $request, int $id, int $clarificationId)
    {
        abort_unless($this->userHasAdmissionPermission($request, 'admissions.applications.scrutinize'), 403);

        $institutionId = $request->user()->institution_id;
        $validated = $request->validate([
            'resolution_notes' => ['nullable', 'string', 'max:2000'],
        ]);

        $result = DB::transaction(function () use ($request, $id, $clarificationId, $institutionId, $validated) {
            $application = Application::query()
                ->where('institution_id', $institutionId)
                ->findOrFail($id);

            $clarification = DB::table('admission_clarification_requests')
                ->where('institution_id', $institutionId)
                ->where('application_id', $application->id)
                ->where('id', $clarificationId)
                ->lockForUpdate()
                ->first();

            abort_if(! $clarification, 404, 'Clarification request not found.');
            abort_if($clarification->status === 'resolved', 409, 'This clarification is already resolved.');
            abort_if($clarification->status !== 'responded', 422, 'The applicant must respond before this clarification can be resolved.');

            DB::table('admission_clarification_requests')
                ->where('id', $clarificationId)
                ->update(['status' => 'resolved', 'updated_at' => now()]);

            DB::table('admission_application_events')->insert([
                'institution_id' => $institutionId,
                'application_id' => $application->id,
                'event_type' => 'clarification_resolved',
                'from_status' => 'responded',
                'to_status' => 'resolved',
                'remarks' => $validated['resolution_notes'] ?? null,
                'actor_type' => 'institution_user',
                'actor_id' => $request->user()->id,
                'metadata' => json_encode(['clarification_id' => $clarificationId], JSON_THROW_ON_ERROR),
                'occurred_at' => now(),
                'created_at' => now(),
                'updated_at' => now(),
            ]);

            return DB::table('admission_clarification_requests')->where('id', $clarificationId)->first();
        });

        return response()->json([
            'message' => 'Clarification marked as resolved.',
            'clarification' => $this->clarificationPayload($result),
        ]);
    }

    /** Verify or return an uploaded applicant document. */
    public function verifyApplicationDocument(Request $request, int $id, int $documentId)
    {
        abort_unless($this->userHasAdmissionPermission($request, 'admissions.documents.verify'), 403);

        $institutionId = $request->user()->institution_id;
        $validated = $request->validate([
            'verification_status' => ['required', 'in:verified,returned'],
            'review_notes' => ['required_if:verification_status,returned', 'nullable', 'string', 'max:2000'],
        ]);

        $document = DB::transaction(function () use ($request, $id, $documentId, $institutionId, $validated) {
            $application = Application::query()
                ->where('institution_id', $institutionId)
                ->findOrFail($id);

            $document = DB::table('admission_application_documents')
                ->where('institution_id', $institutionId)
                ->where('application_id', $application->id)
                ->where('id', $documentId)
                ->lockForUpdate()
                ->first();

            abort_if(! $document, 404, 'Application document not found.');
            abort_if($document->verification_status === 'verified' && $validated['verification_status'] === 'verified', 409, 'This document is already verified.');

            DB::table('admission_application_documents')
                ->where('id', $documentId)
                ->update([
                    'verification_status' => $validated['verification_status'],
                    'reviewed_by' => $request->user()->id,
                    'reviewed_at' => now(),
                    'review_notes' => $validated['review_notes'] ?? null,
                    'updated_at' => now(),
                ]);

            DB::table('admission_application_events')->insert([
                'institution_id' => $institutionId,
                'application_id' => $application->id,
                'event_type' => $validated['verification_status'] === 'verified'
                    ? 'document_verified' : 'document_returned',
                'from_status' => $document->verification_status,
                'to_status' => $validated['verification_status'],
                'remarks' => $validated['review_notes'] ?? null,
                'actor_type' => 'institution_user',
                'actor_id' => $request->user()->id,
                'metadata' => json_encode(['document_id' => $documentId, 'document_type' => $document->document_type], JSON_THROW_ON_ERROR),
                'occurred_at' => now(),
                'created_at' => now(),
                'updated_at' => now(),
            ]);

            return DB::table('admission_application_documents')->where('id', $documentId)->first();
        });

        $application = Application::where('institution_id', $institutionId)->findOrFail($id);
        DomainNotificationRequested::dispatch(
            templateKey: 'admissions.document_reviewed',
            institutionId: (int) $institutionId,
            email: $application->email,
            recipientName: $application->full_name ?: 'Applicant',
            variables: [
                'application_number' => $application->application_number,
                'document_type' => $document->document_type,
                'verification_status' => $document->verification_status,
            ],
            options: [
                'dedupe_key' => "doc_review_{$documentId}_{$document->verification_status}",
            ],
        );

        return response()->json([
            'message' => $validated['verification_status'] === 'verified'
                ? 'Document verified successfully.' : 'Document returned to the applicant.',
            'document' => [
                'id' => $document->id,
                'verification_status' => $document->verification_status,
                'review_notes' => $document->review_notes,
                'reviewed_at' => $document->reviewed_at,
            ],
        ]);
    }

    /** List institution-scoped intakes and their eligibility setup. */
    public function eligibilityIntakes(Request $request)
    {
        abort_unless($this->userHasAdmissionPermission($request, 'admissions.eligibility.manage'), 403);
        $institutionId = $request->user()->institution_id;

        $intakes = AdmissionIntake::query()
            ->where('institution_id', $institutionId)
            ->with(['programme:id,code,name,level', 'academicSession:id,code,name'])
            ->withCount('applications')
            ->orderByDesc('open_date')
            ->get()
            ->map(function ($intake) use ($institutionId) {
                $criteria = DB::table('admission_eligibility_criteria')
                    ->where('institution_id', $institutionId)->where('intake_id', $intake->id)->first();
                $assessmentCounts = DB::table('admission_eligibility_assessments')
                    ->where('institution_id', $institutionId)->where('intake_id', $intake->id)
                    ->selectRaw('status, COUNT(*) as aggregate')->groupBy('status')->pluck('aggregate', 'status');

                return [
                    'id' => $intake->id,
                    'name' => $intake->name,
                    'programme' => $intake->programme ? ['id' => $intake->programme->id, 'code' => $intake->programme->code, 'name' => $intake->programme->name, 'level' => $intake->programme->level] : null,
                    'session' => $intake->academicSession ? ['id' => $intake->academicSession->id, 'code' => $intake->academicSession->code, 'name' => $intake->academicSession->name] : null,
                    'applications_count' => (int) $intake->applications_count,
                    'criteria_configured' => (bool) $criteria,
                    'assessments' => [
                        'eligible' => (int) ($assessmentCounts['eligible'] ?? 0),
                        'not_eligible' => (int) ($assessmentCounts['not_eligible'] ?? 0),
                        'manual_verification' => (int) ($assessmentCounts['manual_verification'] ?? 0),
                        'pending_verification' => (int) ($assessmentCounts['pending_verification'] ?? 0),
                    ],
                ];
            });

        return response()->json(['intakes' => $intakes]);
    }

    /** Read criteria and applicants for one institution-owned intake. */
    public function eligibilityIntake(Request $request, int $intakeId)
    {
        abort_unless($this->userHasAdmissionPermission($request, 'admissions.eligibility.manage'), 403);
        $institutionId = $request->user()->institution_id;
        $intake = AdmissionIntake::where('institution_id', $institutionId)
            ->with(['programme:id,code,name,level', 'academicSession:id,code,name'])->findOrFail($intakeId);

        $criteriaRow = DB::table('admission_eligibility_criteria')->where('institution_id', $institutionId)
            ->where('intake_id', $intakeId)->first();
        $applications = Application::query()->where('institution_id', $institutionId)->where('intake_id', $intakeId)
            ->with(['applicant:id,full_name,email'])
            ->orderByDesc('created_at')->get()->map(function ($application) use ($institutionId) {
                $qualifications = DB::table('admission_application_qualifications')->where('institution_id', $institutionId)
                    ->where('application_id', $application->id)->orderBy('sort_order')->get();
                foreach ($qualifications as $qualification) {
                    $qualification->subjects = DB::table('admission_application_qualification_subjects')
                        ->where('institution_id', $institutionId)->where('qualification_id', $qualification->id)
                        ->orderBy('sort_order')->get();
                }
                $entranceExams = DB::table('admission_application_entrance_exams')->where('institution_id', $institutionId)
                    ->where('application_id', $application->id)->get();
                $assessment = DB::table('admission_eligibility_assessments')->where('institution_id', $institutionId)
                    ->where('application_id', $application->id)->first();

                return [
                    'id' => $application->id,
                    'application_number' => $application->application_number,
                    'applicant_name' => $application->full_name,
                    'status' => $application->status,
                    'qualifications' => $qualifications,
                    'entrance_exams' => $entranceExams,
                    'assessment' => $assessment ? [
                        'id' => (int) $assessment->id,
                        'status' => $assessment->status,
                        'checks' => $assessment->checks ? json_decode($assessment->checks, true) : [],
                        'remarks' => $assessment->remarks,
                        'assessed_at' => $assessment->assessed_at,
                    ] : null,
                ];
            });

        $qualifyingRoutes = DB::table('programme_qualifying_routes')
            ->where('institution_id', $institutionId)
            ->where('programme_id', $intake->programme_id)
            ->where('is_active', true)->orderBy('sort_order')->orderBy('id')->get();
        foreach ($qualifyingRoutes as $route) {
            $route->subjects = DB::table('programme_qualifying_route_subjects as rs')
                ->join('subjects as s', function ($join) {
                    $join->on('s.id', '=', 'rs.subject_id')->on('s.institution_id', '=', 'rs.institution_id');
                })
                ->where('rs.institution_id', $institutionId)->where('rs.route_id', $route->id)
                ->orderBy('rs.sort_order')
                ->get(['s.id as subject_id', 's.code as subject_code', 's.name as subject_name',
                    'rs.requirement_type', 'rs.minimum_percentage']);
        }

        return response()->json([
            'qualifying_routes' => $qualifyingRoutes,
            'intake' => [
                'id' => $intake->id,
                'name' => $intake->name,
                'programme' => $intake->programme ? ['id' => $intake->programme->id, 'code' => $intake->programme->code, 'name' => $intake->programme->name, 'level' => $intake->programme->level] : null,
                'session' => $intake->academicSession ? ['id' => $intake->academicSession->id, 'code' => $intake->academicSession->code, 'name' => $intake->academicSession->name] : null,
            ],
            'criteria' => $criteriaRow ? json_decode($criteriaRow->criteria, true) : null,
            'administrator_notes' => $criteriaRow->administrator_notes ?? null,
            'applications' => $applications,
        ]);
    }

    /** Save intake-specific, institution-approved eligibility criteria. */
    public function saveEligibilityCriteria(Request $request, int $intakeId)
    {
        abort_unless($this->userHasAdmissionPermission($request, 'admissions.eligibility.manage'), 403);
        $institutionId = $request->user()->institution_id;
        AdmissionIntake::where('institution_id', $institutionId)->findOrFail($intakeId);
        $validated = $request->validate([
            'criteria.minimum_qualification_level' => ['nullable', 'string', 'max:60'],
            'criteria.minimum_percentage' => ['nullable', 'numeric', 'min:0', 'max:100'],
            'criteria.required_subjects' => ['nullable', 'array', 'max:20'],
            'criteria.required_subjects.*' => ['string', 'max:100'],
            'criteria.entrance_exam_name' => ['nullable', 'string', 'max:150'],
            'criteria.minimum_percentile' => ['nullable', 'numeric', 'min:0', 'max:100'],
            'criteria.require_verified_documents' => ['sometimes', 'boolean'],
            'administrator_notes' => ['nullable', 'string', 'max:2000'],
        ]);
        $criteria = $validated['criteria'] ?? [];
        $criteria = array_filter($criteria, fn ($value) => $value !== null && $value !== '' && $value !== []);
        $criteria['require_verified_documents'] = (bool) ($validated['criteria']['require_verified_documents'] ?? false);

        DB::table('admission_eligibility_criteria')->updateOrInsert(
            ['institution_id' => $institutionId, 'intake_id' => $intakeId],
            [
                'criteria' => json_encode($criteria, JSON_THROW_ON_ERROR),
                'administrator_notes' => $validated['administrator_notes'] ?? null,
                'updated_by' => $request->user()->id,
                'created_at' => now(),
                'updated_at' => now(),
            ]
        );
        $this->audit->record(
            $request,
            event: 'admission.eligibility_criteria_updated',
            module: 'institution',
            subject: AdmissionIntake::findOrFail($intakeId),
            newValues: ['criteria' => $criteria],
            institutionId: $institutionId
        );

        return response()->json(['message' => 'Eligibility criteria saved.', 'criteria' => $criteria]);
    }

    /** Record an administrator's eligibility assessment, with evidence checks. */
    public function assessEligibility(Request $request, int $applicationId)
    {
        abort_unless($this->userHasAdmissionPermission($request, 'admissions.eligibility.manage'), 403);
        $institutionId = $request->user()->institution_id;
        $application = Application::where('institution_id', $institutionId)->findOrFail($applicationId);
        abort_if($application->status === 'draft', 409, 'A draft application cannot be assessed until the applicant submits it.');
        $criteriaRow = DB::table('admission_eligibility_criteria')->where('institution_id', $institutionId)
            ->where('intake_id', $application->intake_id)->first();
        abort_unless($criteriaRow, 422, 'Configure eligibility criteria for this intake before assessing applicants.');
        $validated = $request->validate(['remarks' => ['nullable', 'string', 'max:2000']]);
        $criteria = json_decode($criteriaRow->criteria, true) ?: [];
        $qualifications = DB::table('admission_application_qualifications')->where('institution_id', $institutionId)
            ->where('application_id', $applicationId)->get();
        $exams = DB::table('admission_application_entrance_exams')->where('institution_id', $institutionId)
            ->where('application_id', $applicationId)->get();
        $checks = [];
        $failed = false;
        $manual = false;
        $addCheck = function (string $name, string $result, string $detail) use (&$checks, &$failed, &$manual) {
            $checks[] = ['criterion' => $name, 'result' => $result, 'detail' => $detail];
            if ($result === 'not_met') {
                $failed = true;
            }
            if ($result === 'manual') {
                $manual = true;
            }
        };

        $programmeId = DB::table('admission_intakes')->where('institution_id', $institutionId)
            ->where('id', $application->intake_id)->value('programme_id');
        $selectedRouteIds = $qualifications->pluck('qualifying_route_id')->filter()->unique()->values();
        $routesQuery = DB::table('programme_qualifying_routes')->where('institution_id', $institutionId)
            ->where('programme_id', $programmeId);
        if ($selectedRouteIds->isNotEmpty()) {
            // Preserve the route selected by the applicant even if it is later deactivated.
            $routesQuery->whereIn('id', $selectedRouteIds->all());
        } else {
            $routesQuery->where('is_active', true);
        }
        $routes = $routesQuery->orderBy('sort_order')->get();

        if ($routes->isEmpty() && ! empty($criteria['minimum_qualification_level'])) {
            $match = $qualifications->first(fn ($q) => strcasecmp((string) $q->qualification_level, (string) $criteria['minimum_qualification_level']) === 0);
            $addCheck('Minimum qualification', $match ? 'met' : 'manual', $match ? 'Required qualification is present; verify supporting evidence.' : 'Required qualification was not found in the submitted records.');
        }
        if ($routes->isEmpty() && isset($criteria['minimum_percentage'])) {
            $eligibleQualification = $qualifications->first(function ($q) use ($criteria) {
                if (! empty($criteria['minimum_qualification_level']) && strcasecmp((string) $q->qualification_level, (string) $criteria['minimum_qualification_level']) !== 0) {
                    return false;
                }
                $percentage = $q->percentage;
                if ($percentage === null && $q->maximum_marks && $q->marks_obtained !== null && (float) $q->maximum_marks > 0) {
                    $percentage = ((float) $q->marks_obtained / (float) $q->maximum_marks) * 100;
                }

                return $percentage !== null && (float) $percentage >= (float) $criteria['minimum_percentage'] && $q->result_status === 'passed';
            });
            $relevantQualifications = ! empty($criteria['minimum_qualification_level'])
                ? $qualifications->filter(fn ($q) => strcasecmp((string) $q->qualification_level, (string) $criteria['minimum_qualification_level']) === 0)
                : $qualifications;
            $missing = $relevantQualifications->isEmpty() || $relevantQualifications->every(fn ($q) => $q->percentage === null && (! $q->maximum_marks || $q->marks_obtained === null));
            $addCheck('Minimum percentage', $eligibleQualification ? 'met' : ($missing ? 'manual' : 'not_met'), $eligibleQualification ? 'At least one passed qualification meets the configured percentage.' : ($missing ? 'Marks are incomplete; manual verification is required.' : 'No passed qualification meets the configured percentage.'));
        }
        if ($routes->isNotEmpty()) {
            $routeResults = [];
            foreach ($routes as $route) {
                $qualification = $qualifications->first(fn ($q) => $q->qualification_level === $route->qualification_level);
                if (!$qualification) {
                    $routeResults[] = ['status' => 'manual', 'detail' => $route->route_name.': matching qualification was not submitted.'];
                    continue;
                }
                if ($qualification->result_status !== 'passed') {
                    $routeResults[] = ['status' => 'not_met', 'detail' => $route->route_name.': qualification result is not passed.'];
                    continue;
                }
                $percentage = $qualification->percentage;
                if ($percentage === null && (float) $qualification->maximum_marks > 0 && $qualification->marks_obtained !== null) {
                    $percentage = ((float) $qualification->marks_obtained / (float) $qualification->maximum_marks) * 100;
                }
                if ($route->minimum_percentage !== null && ($percentage === null || (float) $percentage < (float) $route->minimum_percentage)) {
                    $routeResults[] = ['status' => $percentage === null ? 'manual' : 'not_met', 'detail' => $route->route_name.': minimum qualification percentage is not met or cannot be verified.'];
                    continue;
                }
                if ($route->stream_or_discipline) {
                    $submittedStream = trim((string) $qualification->stream_or_subjects);
                    if ($submittedStream === '') {
                        $routeResults[] = ['status' => 'manual', 'detail' => $route->route_name.': stream/discipline was not provided.'];
                        continue;
                    }
                    if (stripos($submittedStream, (string) $route->stream_or_discipline) === false) {
                        $routeResults[] = ['status' => 'not_met', 'detail' => $route->route_name.': submitted stream/discipline does not match the configured requirement.'];
                        continue;
                    }
                }
                $requiredSubjects = DB::table('programme_qualifying_route_subjects as rs')
                    ->join('subjects as s', function ($join) {
                        $join->on('s.id', '=', 'rs.subject_id')->on('s.institution_id', '=', 'rs.institution_id');
                    })
                    ->where('rs.institution_id', $institutionId)->where('rs.route_id', $route->id)
                    ->where('rs.requirement_type', 'required')->get(['s.id as subject_id', 's.name', 'rs.minimum_percentage']);
                $submittedSubjects = DB::table('admission_application_qualification_subjects')
                    ->where('institution_id', $institutionId)->where('qualification_id', $qualification->id)->get();
                $routeStatus = 'met';
                $missingNames = [];
                $routeHasFailure = false;
                $routeHasMissingEvidence = false;
                foreach ($requiredSubjects as $requiredSubject) {
                    $submitted = $submittedSubjects->first(fn ($subject) =>
                        ((int) ($subject->subject_master_id ?? 0) > 0 && (int) $subject->subject_master_id === (int) $requiredSubject->subject_id)
                        || preg_replace('/[^a-z0-9]/', '', mb_strtolower((string) $subject->subject_name)) === preg_replace('/[^a-z0-9]/', '', mb_strtolower((string) $requiredSubject->name))
                    );
                    if (!$submitted || $submitted->marks_obtained === null || $submitted->maximum_marks === null || (float) $submitted->maximum_marks <= 0) {
                        $routeHasMissingEvidence = true;
                        $missingNames[] = $requiredSubject->name;
                        continue;
                    }
                    $marksObtained = (float) $submitted->marks_obtained;
                    $maximumMarks = (float) $submitted->maximum_marks;
                    if ($marksObtained < 0 || $maximumMarks <= 0 || $marksObtained > $maximumMarks) {
                        $routeHasMissingEvidence = true;
                        $missingNames[] = $requiredSubject->name . ' has invalid marks; manual verification required';
                        continue;
                    }
                    $subjectPercentage = ($marksObtained / $maximumMarks) * 100;
                    if ($requiredSubject->minimum_percentage !== null && $subjectPercentage < (float) $requiredSubject->minimum_percentage) {
                        $routeHasFailure = true;
                        $missingNames[] = $requiredSubject->name.' below minimum';
                    }
                }
                $routeStatus = $routeHasFailure ? 'not_met' : ($routeHasMissingEvidence ? 'manual' : 'met');
                $routeResults[] = [
                    'status' => $routeStatus,
                    'detail' => $route->route_name.($missingNames ? ': '.implode(', ', $missingNames).'.' : ': qualifying subjects checked.'),
                ];
            }
            $routeMet = collect($routeResults)->contains(fn ($result) => $result['status'] === 'met');
            $routeManual = collect($routeResults)->contains(fn ($result) => $result['status'] === 'manual');
            $addCheck('Programme qualifying route', $routeMet ? 'met' : ($routeManual ? 'manual' : 'not_met'),
                $routeMet ? 'At least one configured qualifying route is satisfied.' : implode(' | ', array_column($routeResults, 'detail')));
        } else {
            foreach (($criteria['required_subjects'] ?? []) as $subject) {
                $found = $qualifications->contains(fn ($q) => stripos((string) $q->stream_or_subjects, (string) $subject) !== false);
                $addCheck('Required subject: '.$subject, $found ? 'met' : 'manual', $found ? 'Subject appears in submitted subject details; verify the transcript.' : 'Subject was not confirmed in the submitted qualification details.');
            }
        }
        if (! empty($criteria['entrance_exam_name'])) {
            $exam = $exams->first(fn ($row) => stripos((string) $row->exam_name, (string) $criteria['entrance_exam_name']) !== false);
            if (! $exam) {
                $addCheck('Entrance examination', 'manual', 'Required examination record was not found.');
            } elseif (isset($criteria['minimum_percentile']) && $exam->percentile === null) {
                $addCheck('Entrance examination percentile', 'manual', 'Percentile is not available for verification.');
            } elseif (isset($criteria['minimum_percentile'])) {
                $addCheck('Entrance examination percentile', (float) $exam->percentile >= (float) $criteria['minimum_percentile'] ? 'met' : 'not_met', 'Submitted percentile: '.$exam->percentile);
            } else {
                $addCheck('Entrance examination', 'met', 'Matching examination record is present; verify scorecard.');
            }
        }
        if (! empty($criteria['require_verified_documents'])) {
            $documents = DB::table('admission_application_documents')->where('institution_id', $institutionId)->where('application_id', $applicationId)->get();
            $pending = $documents->contains(fn ($doc) => $doc->verification_status !== 'verified');
            $addCheck('Supporting documents', (! $documents->isEmpty() && ! $pending) ? 'met' : 'manual', $documents->isEmpty() ? 'No documents submitted.' : ($pending ? 'One or more documents remain unverified.' : 'All submitted documents are verified.'));
        }
        if (! $checks) {
            $addCheck('Configured criteria', 'manual', 'No measurable criteria configured; administrator must review the application manually.');
        }
        $status = $failed ? 'not_eligible' : ($manual ? 'manual_verification' : 'eligible');
        $now = now();
        DB::table('admission_eligibility_assessments')->updateOrInsert(
            ['institution_id' => $institutionId, 'application_id' => $applicationId],
            [
                'intake_id' => $application->intake_id,
                'status' => $status,
                'checks' => json_encode($checks, JSON_THROW_ON_ERROR),
                'remarks' => $validated['remarks'] ?? null,
                'assessed_by' => $request->user()->id,
                'assessed_at' => $now,
                'created_at' => $now,
                'updated_at' => $now,
            ]
        );
        $this->audit->record(
            $request,
            event: 'admission.eligibility_assessed',
            module: 'institution',
            subject: $application,
            newValues: ['eligibility_status' => $status, 'checks' => $checks, 'remarks' => $validated['remarks'] ?? null],
            institutionId: $institutionId
        );

        return response()->json(['message' => 'Eligibility assessment recorded.', 'assessment' => ['status' => $status, 'checks' => $checks, 'remarks' => $validated['remarks'] ?? null, 'assessed_at' => $now]]);
    }

    private function userHasAdmissionPermission(Request $request, string $permissionCode): bool
    {
        $user = $request->user();
        if (! $user || ! $user->isInstitutionUser() || ! $user->institution_id) {
            return false;
        }

        if ($user->isInstitutionAdmin()) {
            return true;
        }

        return DB::table('user_role_assignments as ura')
            ->join('roles as r', 'r.id', '=', 'ura.role_id')
            ->join('role_permission as rp', 'rp.role_id', '=', 'r.id')
            ->join('permissions as p', 'p.id', '=', 'rp.permission_id')
            ->where('ura.user_id', $user->id)
            ->where('ura.institution_id', $user->institution_id)
            ->where('ura.status', 'active')
            ->where('r.status', 'active')
            ->where('p.status', 'active')
            ->where('p.code', $permissionCode)
            ->where(fn ($query) => $query->whereNull('ura.starts_at')->orWhere('ura.starts_at', '<=', now()))
            ->where(fn ($query) => $query->whereNull('ura.ends_at')->orWhere('ura.ends_at', '>=', now()))
            ->exists();
    }

    private function clarificationPayload(object $row): array
    {
        return [
            'id' => (int) $row->id,
            'request_text' => $row->request_text,
            'requested_fields' => $row->requested_fields ? json_decode($row->requested_fields, true) : [],
            'status' => $row->status,
            'due_at' => $row->due_at,
            'applicant_response' => $row->applicant_response,
            'responded_at' => $row->responded_at,
            'requested_by' => $row->requested_by,
            'created_at' => $row->created_at,
        ];
    }

    /**
     * Update any submitted application to a valid non-enrolled workflow status.
     * Enrolled applications are terminal; draft applications must first be submitted.
     */
    public function decide(Request $request, int $id)
    {
        $this->ensureInstitutionPermission($request, 'admissions.applications.review');

        $institutionId = (int) $request->user()->institution_id;
        $validated = $request->validate([
            'status' => ['required', 'string', 'in:new,under_review,shortlisted,waitlisted,offered,rejected,admitted'],
            'notes' => ['nullable', 'string', 'max:2000'],
        ]);

        // Serialize concurrent decisions so the event's from_status always
        // reflects the immediately preceding committed application state.
        [$application, $before] = DB::transaction(function () use ($id, $validated, $request, $institutionId) {
            $application = Application::where('institution_id', $institutionId)
                ->whereKey($id)
                ->lockForUpdate()
                ->firstOrFail();

            abort_if($application->status === 'enrolled', 409, 'An enrolled application cannot receive another admission decision.');
            abort_if($application->status === 'draft', 409, 'A draft application cannot be reviewed until the applicant submits it.');

            $before = $application->toArray();
            $application->update([
                'status' => $validated['status'],
                'review_notes' => $validated['notes'] ?? $application->review_notes,
                'reviewed_by' => $request->user()->id,
                'reviewed_at' => now(),
            ]);

            DB::table('admission_application_events')->insert([
                'institution_id' => $institutionId,
                'application_id' => $application->id,
                'event_type' => 'admission_decision_recorded',
                'from_status' => $before['status'],
                'to_status' => $validated['status'],
                'remarks' => $validated['notes'] ?? null,
                'actor_type' => 'institution_user',
                'actor_id' => $request->user()->id,
                'metadata' => json_encode(['reviewed_by' => $request->user()->id], JSON_THROW_ON_ERROR),
                'occurred_at' => now(),
                'created_at' => now(),
                'updated_at' => now(),
            ]);

            return [$application->fresh(), $before];
        });

        $this->audit->record(
            $request,
            event: 'admission.application_reviewed',
            module: 'institution',
            subject: $application,
            oldValues: ['status' => $before['status']],
            newValues: [
                'status' => $validated['status'],
                'notes' => $validated['notes'] ?? null,
            ],
            institutionId: $institutionId,
        );

        // Admission also prepares the provisional student login and first-year fee
        // assessment. This keeps the student payment workflow from requiring a
        // second manual action. If configuration or validation prevents preparation,
        // admission remains recorded and the UI can expose a recovery action.
        $feePreparation = null;
        if ($validated['status'] === 'admitted' && $before['status'] !== 'admitted') {
            try {
                $preparationResponse = $this->prepareStudentFeePayment($request, $id);
                $feePreparation = $preparationResponse->getData(true);
            } catch (HttpResponseException $exception) {
                $feePreparation = [
                    'prepared' => false,
                    'message' => json_decode($exception->getResponse()->getContent(), true)['message']
                        ?? 'Admission was recorded, but student fee login preparation needs attention.',
                ];
            } catch (HttpExceptionInterface $exception) {
                // Laravel abort()/abort_unless() throws Symfony HttpException, not
                // Illuminate HttpResponseException. Treat expected setup/validation
                // failures as recoverable so the admission decision remains recorded.
                $feePreparation = [
                    'prepared' => false,
                    'message' => $exception->getMessage()
                        ?: 'Admission was recorded, but student fee login preparation needs attention.',
                ];
            }
        }

        $freshApp = $application->fresh(['intake.programme']);
        $preEnrolmentUser = $freshApp?->pre_enrolment_user_id
            ? User::where('institution_id', $institutionId)->find($freshApp->pre_enrolment_user_id)
            : null;
        $statusLabel = str_replace('_', ' ', ucfirst($validated['status']));
        $programmeName = $freshApp?->intake?->programme?->name ?? 'selected programme';

        DomainNotificationRequested::dispatch(
            templateKey: 'admissions.decision_recorded',
            institutionId: $institutionId,
            recipients: $preEnrolmentUser ? [$preEnrolmentUser] : [],
            email: $preEnrolmentUser ? null : $application->email,
            recipientName: $application->full_name ?: 'Applicant',
            variables: [
                'application_number' => $application->application_number,
                'programme_name' => $programmeName,
                'status_label' => $statusLabel,
            ],
            options: [
                'dedupe_key' => "decision_{$application->id}_{$validated['status']}",
            ],
        );

        return response()->json([
            'message' => 'Decision recorded.',
            'application' => $application->fresh(['intake.programme']),
            'fee_preparation' => $feePreparation,
        ]);
    }

    /** Provision an activated-login workflow before enrolment so the student can pay first-year dues. */
    public function prepareStudentFeePayment(Request $request, int $id)
    {
        $this->ensureInstitutionPermission($request, 'admissions.enrollment.approve');
        $institutionId = (int) $request->user()->institution_id;
        $result = DB::transaction(function () use ($id, $institutionId) {
            $application = Application::where('institution_id', $institutionId)->whereKey($id)->lockForUpdate()->firstOrFail();
            abort_unless($application->status === 'admitted', 422, 'Only admitted applications can be prepared for first-year fee payment.');
            abort_if($application->status === 'enrolled', 409, 'This application is already enrolled.');
            $hasUnverified = DB::table('admission_application_documents')->where('institution_id', $institutionId)
                ->where('application_id', $application->id)->where('verification_status', '!=', 'verified')->exists();
            abort_if($hasUnverified, 422, 'Verify all submitted documents before enabling student fee payment.');

            $intake = AdmissionIntake::where('institution_id', $institutionId)->whereKey($application->intake_id)->firstOrFail();
            $structures = DB::table('fee_structures')->where('institution_id', $institutionId)
                ->where('programme_id', $intake->programme_id)->where('academic_session_id', $intake->academic_session_id)
                ->where('status', 'active')->whereIn('frequency', ['annual', 'one_time'])->get();
            abort_if($structures->isEmpty(), 422, 'No active first-year fee structure is configured for this programme and academic session. Configure fee heads and fee amounts first.');

            $applicant = $application->applicant_id
                ? AdmissionApplicant::where('institution_id', $institutionId)->whereKey($application->applicant_id)->lockForUpdate()->first()
                : null;
            $email = strtolower(trim((string) ($applicant?->normalized_email ?: $application->email)));
            abort_if(! $email, 422, 'Applicant email is required to provision the student login.');
            if ($applicant) {
                abort_unless($applicant->email_verified_at && $applicant->status === 'active', 422, 'Applicant must activate and verify the applicant account first.');
            }

            // Prefer the applicant's explicit ERP identity link. This is the
            // canonical link once an applicant has already been provisioned.
            $user = null;
            if ($applicant?->erp_user_id) {
                $user = User::where('institution_id', $institutionId)
                    ->whereKey($applicant->erp_user_id)
                    ->lockForUpdate()
                    ->firstOrFail();
                abort_unless(
                    strtolower(trim((string) $user->email)) === $email,
                    409,
                    'The applicant is linked to an ERP account with a different email address. Resolve the identity link before continuing.'
                );
            }

            $user ??= $application->pre_enrolment_user_id
                ? User::where('institution_id', $institutionId)->whereKey($application->pre_enrolment_user_id)->lockForUpdate()->firstOrFail()
                : User::where('institution_id', $institutionId)->where('email', $email)->lockForUpdate()->first();
            if (! $user) {
                // User emails are globally unique across institution and platform accounts.
                // Detect an existing owner before attempting the insert so this is a
                // controlled conflict rather than a database unique-key exception (HTTP 500).
                $existingEmailOwner = User::query()->where('email', $email)->first();

                abort_if(
                    $existingEmailOwner,
                    409,
                    'This email address is already associated with another account. Use a different email address or contact the institution administrator.'
                );

                try {
                    $user = User::create([
                        'account_type' => 'institution',
                        'institution_id' => $institutionId,
                        'name' => $applicant?->full_name ?: $application->full_name,
                        'email' => $email,
                        'phone' => $applicant?->mobile ?: $application->phone,
                        'password' => Str::password(48),
                        'status' => 'pending_activation',
                    ]);
                } catch (QueryException $exception) {
                    // Close the small race window between the pre-check and insert.
                    // Only translate the error when the email has in fact been claimed.
                    if (User::query()->where('email', $email)->exists()) {
                        abort(
                            409,
                            'This email address is already associated with another account. Use a different email address or contact the institution administrator.'
                        );
                    }

                    throw $exception;
                }
            }
            abort_unless($user->account_type === 'institution' && (int) $user->institution_id === $institutionId, 409, 'The email is linked to an incompatible account.');
            $profile = StudentProfile::where('institution_id', $institutionId)->where('user_id', $user->id)->lockForUpdate()->first();

            // Never convert an existing staff/administrator login into a student login
            // merely because an applicant entered the same email address.
            if (! $user->wasRecentlyCreated) {
                $hasNonStudentRole = DB::table('user_role_assignments')
                    ->join('roles', 'roles.id', '=', 'user_role_assignments.role_id')
                    ->where('user_role_assignments.institution_id', $institutionId)
                    ->where('user_role_assignments.user_id', $user->id)
                    ->where('user_role_assignments.status', 'active')
                    ->where('roles.code', '!=', 'student')
                    ->exists();

                abort_if(
                    $hasNonStudentRole,
                    409,
                    'This email already belongs to an institutional staff account. Use the applicant’s own email address; staff accounts cannot be reused as student accounts.'
                );
            }
            if (! $profile) {
                $profile = StudentProfile::create([
                    'institution_id' => $institutionId,
                    'user_id' => $user->id,
                    'application_number' => $application->application_number,
                    'programme_id' => $intake->programme_id,
                    'academic_session_id' => $intake->academic_session_id,
                    'enrollment_status' => 'withheld',
                    'father_name' => $application->father_name,
                    'mother_name' => $application->mother_name,
                    'dob' => $application->dob,
                    'gender' => $application->gender,
                    'nationality' => $application->nationality,
                    'category' => $application->category,
                    'guardian_name' => $application->father_name,
                    'guardian_relation' => $application->father_name ? 'Father' : null,
                    'guardian_phone' => $application->phone,
                    'address_line' => $application->address_line,
                    'city' => $application->city,
                    'state' => $application->state,
                    'pin_code' => $application->pin_code,
                ]);
            }
            abort_if(
                ! $this->studentProfileMatchesApplication($profile, $application, $applicant),
                409,
                'This account is already linked to another applicant. Verify the applicant identity or resolve the existing student record.'
            );

            // Persist the verified applicant -> ERP user association. Without
            // this link, later admission actions may try to rediscover identity
            // from legacy application numbers and reject the same person.
            if ($applicant && (int) $applicant->erp_user_id !== (int) $user->id) {
                $applicant->erp_user_id = $user->id;
                $applicant->save();
            }

            $studentRoleId = Role::where('code', 'student')->where('status', 'active')->value('id');
            abort_unless($studentRoleId, 500, 'Student role is not seeded.');
            DB::table('user_role_assignments')->updateOrInsert(
                ['institution_id' => $institutionId, 'user_id' => $user->id, 'role_id' => $studentRoleId],
                ['academic_unit_id' => null, 'is_primary' => ! DB::table('user_role_assignments')->where('institution_id', $institutionId)->where('user_id', $user->id)->where('status', 'active')->where('is_primary', true)->exists(), 'status' => 'active', 'created_at' => now(), 'updated_at' => now()]
            );

            // Snapshot the configured fee rows into student dues. Later fee-structure edits do not rewrite this assessment.
            $existingDues = DB::table('student_fee_dues')->where('institution_id', $institutionId)->where('student_profile_id', $profile->id)->count();
            if ($existingDues === 0) {
                foreach ($structures as $fee) {
                    DB::table('student_fee_dues')->insert([
                        'institution_id' => $institutionId,
                        'student_profile_id' => $profile->id,
                        'programme_id' => $intake->programme_id,
                        'academic_session_id' => $intake->academic_session_id,
                        'fee_head_id' => $fee->fee_head_id,
                        'amount' => $fee->amount,
                        'paid_amount' => 0,
                        'due_date' => now()->toDateString(),
                        'status' => 'pending',
                        'created_at' => now(),
                        'updated_at' => now(),
                    ]);
                }
            }
            $total = (float) DB::table('student_fee_dues')->where('institution_id', $institutionId)->where('student_profile_id', $profile->id)->sum('amount');
            $application->update([
                'pre_enrolment_user_id' => $user->id,
                'first_year_fee_assessed_at' => now(),
                'first_year_fee_assessed_by' => request()->user()->id,
                'first_year_fee_total' => $total,
            ]);
            $token = $user->status === 'pending_activation' ? $this->activation->issue($user) : null;

            return compact('application', 'user', 'profile', 'token', 'total');
        });

        $emailSent = null;
        if ($result['token']) {
            try {
                (new AnonymousNotifiable)->route('mail', $result['user']->email)->notify(new AccountActivationNotification($result['user'], $result['token']));
                $emailSent = true;
            } catch (\Throwable $e) {
                report($e);
                $emailSent = false;
            }
        }

        if ((float) $result['total'] > 0) {
            DomainNotificationRequested::dispatch(
                templateKey: 'finance.fee_dues_assessed',
                institutionId: $institutionId,
                recipients: [$result['user']],
                variables: [
                    'amount' => 'INR ' . number_format((float) $result['total'], 2),
                ],
                options: [
                    'action_url' => '/institution/student/fees',
                    'action_label' => 'View fee dues',
                    'dedupe_key' => "first_year_dues_{$result['application']->id}",
                ],
            );
        }

        return response()->json([
            'prepared' => true,
            'message' => 'Student login prepared. The student can activate the account and pay the first-year fee before enrolment.',
            'activation_required' => $result['user']->status === 'pending_activation',
            'activation_email_sent' => $emailSent,
            'student' => [
                'id' => $result['profile']->id,
                'user_id' => $result['user']->id,
                'name' => $result['user']->name,
                'email' => $result['user']->email,
                'account_status' => $result['user']->status,
                'enrollment_status' => $result['profile']->enrollment_status,
            ],
            'first_year_fee' => ['amount' => $result['total'], 'currency' => 'INR'],
        ], 201);
    }

    /** Institution-scoped dynamic student identifier configuration and academic master mappings. */
    public function prnMappings(Request $request)
    {
        $this->ensureInstitutionPermission($request, 'admissions.enrollment.approve');
        $institutionId = (int) $request->user()->institution_id;
        $institution = Institution::query()->findOrFail($institutionId);
        $identifierService = app(StudentIdentifierService::class);
        $configuration = $identifierService->configuration($institution);

        $mappings = DB::table('prn_code_mappings')->where('institution_id', $institutionId)
            ->orderByRaw("FIELD(mapping_type, 'level', 'faculty', 'school', 'department', 'programme')")
            ->orderBy('source_code')->get();

        // Each academic master is queried independently. Do not derive candidates from programmes,
        // applicants, applications, enrolments, or existing mappings.
        $faculties = DB::table('faculties')->where('institution_id', $institutionId)
            ->orderBy('name')->get(['id', 'code', 'name']);
        $schools = DB::table('schools')->where('institution_id', $institutionId)
            ->orderBy('name')->get(['id', 'faculty_id', 'code', 'name']);
        $departments = DB::table('academic_units')->where('institution_id', $institutionId)
            ->where('unit_type', 'department')->orderBy('name')
            ->get(['id', 'faculty_id', 'school_id', 'code', 'name']);
        $programmes = Programme::query()->where('institution_id', $institutionId)
            ->with(['academicUnit.school', 'academicUnit.faculty'])
            ->orderBy('name')->get()->map(fn ($p) => [
                'id' => $p->id,
                'code' => (string) $p->code,
                'name' => $p->name,
                'level' => strtoupper((string) $p->level),
                'faculty_code' => (string) ($p->academicUnit?->faculty?->code ?? $p->academicUnit?->school?->faculty?->code ?? ''),
                'faculty_name' => $p->academicUnit?->faculty?->name ?? $p->academicUnit?->school?->faculty?->name,
                'school_code' => (string) ($p->academicUnit?->school?->code ?? ''),
                'school_name' => $p->academicUnit?->school?->name,
                'department_code' => (string) ($p->academicUnit?->code ?? ''),
                'department_name' => $p->academicUnit?->name,
            ])->values();
        $levels = $programmes->pluck('level')->filter()->unique()->sort()->values()
            ->map(fn ($level) => ['code' => $level, 'name' => $level]);
        $sessions = AcademicSession::query()->where('institution_id', $institutionId)
            ->where('status', 'active')->orderByDesc('start_date')->get(['id', 'code', 'name', 'start_date']);

        $requiredTypes = collect($configuration['components'] ?? [])
            ->filter(fn ($component) => in_array($component['type'] ?? '', ['level', 'faculty', 'school', 'department', 'programme'], true)
                && (bool) ($component['use_mapping'] ?? false))
            ->pluck('type')->unique()->values();
        $sourceSets = [
            'level' => $levels->pluck('code'),
            'faculty' => $faculties->pluck('code'),
            'school' => $schools->pluck('code'),
            'department' => $departments->pluck('code'),
            'programme' => $programmes->pluck('code'),
        ];
        $activeKeys = $mappings->where('is_active', true)->map(fn ($m) => $m->mapping_type.':'.strtoupper($m->source_code))->all();
        $missing = [];
        foreach ($requiredTypes as $type) {
            $missing[$type] = $sourceSets[$type]->filter(fn ($code) => ! in_array($type.':'.strtoupper((string) $code), $activeKeys, true))->values();
        }
        $complete = collect($missing)->every(fn ($items) => $items->isEmpty());

        $audit = AuditLog::query()->leftJoin('users', 'users.id', '=', 'audit_logs.actor_user_id')
            ->where('audit_logs.institution_id', $institutionId)->where('audit_logs.module', 'admissions')
            ->whereIn('audit_logs.event', ['prn.mapping.created', 'prn.mapping.updated', 'prn.configuration.updated'])
            ->latest('audit_logs.id')->limit(100)->get(['audit_logs.*', 'users.name as actor_name']);

        return response()->json([
            'configuration' => $configuration,
            'mappings' => $mappings,
            'programme_options' => $programmes,
            'session_options' => $sessions,
            'component_types' => StudentIdentifierService::COMPONENT_TYPES,
            'academic_master_options' => [
                'levels' => $levels,
                'faculties' => $faculties,
                'schools' => $schools,
                'departments' => $departments,
                'programmes' => $programmes,
            ],
            'completeness' => ['complete' => $complete, 'missing' => $missing],
            'audit_history' => $audit,
        ]);
    }

    public function saveStudentIdentifierConfiguration(Request $request)
    {
        $this->ensureInstitutionPermission($request, 'admissions.enrollment.approve');
        $data = $request->validate(['configuration' => ['required', 'array']]);
        $institution = Institution::query()->findOrFail((int) $request->user()->institution_id);
        $service = app(StudentIdentifierService::class);
        $configuration = $service->validateConfiguration($data['configuration']);
        $old = $institution->student_identifier_configuration;
        $institution->forceFill(['student_identifier_configuration' => $configuration])->save();
        $this->audit->record(
            $request,
            'prn.configuration.updated',
            'admissions',
            $institution,
            ['configuration' => $old],
            ['configuration' => $configuration],
            'Student identifier configuration updated',
            (int) $institution->id
        );

        return response()->json(['message' => 'Student identifier configuration saved.', 'configuration' => $configuration]);
    }

    public function savePrnMappings(Request $request)
    {
        $this->ensureInstitutionPermission($request, 'admissions.enrollment.approve');
        $data = $request->validate([
            'mappings' => ['required', 'array', 'min:1'],
            'mappings.*.mapping_type' => ['required', 'in:level,faculty,school,department,programme'],
            'mappings.*.source_code' => ['required', 'string', 'max:80'],
            'mappings.*.prn_code' => ['required', 'string', 'max:18', 'regex:/^[A-Za-z0-9]+$/'],
            'mappings.*.label' => ['nullable', 'string', 'max:160'],
            'mappings.*.is_active' => ['sometimes', 'boolean'],
        ]);
        $institutionId = (int) $request->user()->institution_id;
        $seen = [];
        foreach ($data['mappings'] as $row) {
            $key = $row['mapping_type'].':'.strtoupper(trim($row['source_code']));
            abort_if(isset($seen[$key]), 422, 'Duplicate source mapping in this request.');
            $seen[$key] = true;
        }
        DB::transaction(function () use ($data, $institutionId, $request) {
            foreach ($data['mappings'] as $row) {
                $source = trim($row['source_code']);
                $existing = DB::table('prn_code_mappings')->where('institution_id', $institutionId)
                    ->where('mapping_type', $row['mapping_type'])->where('source_code', $source)->first();
                $values = [
                    'prn_code' => strtoupper($row['prn_code']),
                    'label' => $row['label'] ?? null,
                    'is_active' => $row['is_active'] ?? true,
                    'updated_at' => now(),
                ];
                if ($existing) {
                    DB::table('prn_code_mappings')->where('id', $existing->id)->update($values);
                } else {
                    DB::table('prn_code_mappings')->insert($values + [
                        'institution_id' => $institutionId,
                        'mapping_type' => $row['mapping_type'],
                        'source_code' => $source,
                        'created_at' => now(),
                    ]);
                }
                $this->audit->record(
                    $request,
                    $existing ? 'prn.mapping.updated' : 'prn.mapping.created',
                    'admissions',
                    null,
                    $existing ? (array) $existing : null,
                    $values + ['mapping_type' => $row['mapping_type'], 'source_code' => $source],
                    'PRN academic master mapping saved',
                    $institutionId
                );
            }
        });

        return response()->json(['message' => 'PRN mappings saved.', 'mappings' => DB::table('prn_code_mappings')
            ->where('institution_id', $institutionId)->orderBy('mapping_type')->orderBy('source_code')->get()]);
    }

    public function previewPrn(Request $request)
    {
        $this->ensureInstitutionPermission($request, 'admissions.enrollment.approve');
        $data = $request->validate([
            'programme_id' => ['required', 'integer'],
            'academic_session_id' => ['required', 'integer'],
            'admission_year' => ['required', 'integer', 'between:2000,2099'],
        ]);
        $institution = Institution::query()->findOrFail((int) $request->user()->institution_id);
        $programme = Programme::query()->where('institution_id', $institution->id)->findOrFail($data['programme_id']);
        $session = AcademicSession::query()->where('institution_id', $institution->id)->findOrFail($data['academic_session_id']);
        $result = app(StudentIdentifierService::class)->preview(
            $institution,
            $programme,
            $session,
            (int) $data['admission_year']
        );

        return response()->json($result + ['complete' => true]);
    }

    /**
     * Convert an admitted application into an enrolled student and provision
     * an institution ERP account with secure, time-limited password activation.
     */
    public function enroll(Request $request, int $id)
    {
        $this->ensureInstitutionPermission($request, 'admissions.enrollment.approve');

        $institutionId = (int) $request->user()->institution_id;

        $result = DB::transaction(function () use ($id, $institutionId, $request) {
            // Serialize enrolments for this institution and intake capacity.
            $institution = Institution::whereKey($institutionId)
                ->lockForUpdate()
                ->firstOrFail();

            $application = Application::where('institution_id', $institutionId)
                ->whereKey($id)
                ->lockForUpdate()
                ->firstOrFail();

            // Make repeated requests safe: return the already-created enrolment.
            if ($application->status === 'enrolled' && $application->enrolled_user_id) {
                $user = User::where('institution_id', $institutionId)
                    ->whereKey($application->enrolled_user_id)
                    ->firstOrFail();
                $profile = StudentProfile::where('institution_id', $institutionId)
                    ->where('user_id', $user->id)
                    ->firstOrFail();

                return [
                    'application' => $application->fresh(),
                    'user' => $user,
                    'student_profile' => $profile,
                    'is_new_enrolment' => false,
                    'is_new_account' => false,
                    'activation_token' => null,
                ];
            }

            abort_unless(
                $application->status === 'admitted',
                422,
                'Only admitted applications can be enrolled.'
            );

            $preProfile = $application->pre_enrolment_user_id ? StudentProfile::where('institution_id', $institutionId)->where('user_id', $application->pre_enrolment_user_id)->first() : null;
            abort_unless($preProfile, 422, 'Prepare the student login and first-year fee assessment before enrolment.');
            $firstYearDues = DB::table('student_fee_dues')->where('institution_id', $institutionId)->where('student_profile_id', $preProfile->id)->get();
            abort_if($firstYearDues->isEmpty() || $firstYearDues->contains(fn ($due) => $due->status !== 'paid'), 422, 'The complete first-year fee must be paid and verified before enrolment.');
            abort_unless($preProfile->user && $preProfile->user->status === 'active', 422, 'The student must activate their login credentials before enrolment.');

            $hasUnverifiedDocuments = DB::table('admission_application_documents')
                ->where('institution_id', $institutionId)
                ->where('application_id', $application->id)
                ->where('verification_status', '!=', 'verified')
                ->exists();
            abort_if($hasUnverifiedDocuments, 422, 'All submitted application documents must be verified before enrolment.');

            abort_if($application->enrolled_user_id !== null, 409, 'The application already has an enrolled account linked.');

            $intake = AdmissionIntake::where('institution_id', $institutionId)
                ->whereKey($application->intake_id)
                ->lockForUpdate()
                ->firstOrFail();

            $enrolledCount = Application::where('institution_id', $institutionId)
                ->where('intake_id', $intake->id)
                ->where('status', 'enrolled')
                ->count();

            abort_if(
                $enrolledCount >= (int) $intake->seat_capacity,
                422,
                'Intake is full: all '.$intake->seat_capacity
                    .' seats for this intake are enrolled. Increase seat capacity before enrolling more applicants.'
            );

            $studentRoleId = Role::where('code', 'student')
                ->where('status', 'active')
                ->value('id');
            abort_if(! $studentRoleId, 500, 'Student role is not seeded. Run RoleSeeder.');

            // Applicant accounts are separate from ERP users. Preserve the identity link.
            $applicant = null;
            if ($application->applicant_id) {
                $applicant = AdmissionApplicant::where('institution_id', $institutionId)
                    ->whereKey($application->applicant_id)
                    ->lockForUpdate()
                    ->firstOrFail();

                abort_unless(
                    $applicant->email_verified_at && $applicant->status === 'active',
                    422,
                    'The applicant must complete email verification and account activation before enrolment.'
                );
            }

            $email = strtolower(trim((string) ($applicant?->normalized_email ?: $application->email)));
            abort_if($email === '' || strlen($email) > 150, 422, 'A valid applicant email address of 150 characters or fewer is required for the student account.');

            $linkedUser = null;
            if ($applicant?->erp_user_id) {
                $linkedUser = User::where('institution_id', $institutionId)
                    ->whereKey($applicant->erp_user_id)
                    ->lockForUpdate()
                    ->firstOrFail();
                abort_unless(strtolower($linkedUser->email) === $email, 409, 'The linked ERP account email does not match the verified applicant email.');
            }

            $preEnrolmentUser = $application->pre_enrolment_user_id ? User::where('institution_id', $institutionId)->whereKey($application->pre_enrolment_user_id)->lockForUpdate()->first() : null;
            $existing = $linkedUser ?: $preEnrolmentUser ?: User::where('email', $email)
                ->where('institution_id', $institutionId)
                ->lockForUpdate()
                ->first();

            $foreignOwner = User::where('email', $email)
                ->where(function ($query) use ($institutionId) {
                    $query->whereNull('institution_id')
                        ->orWhere('institution_id', '!=', $institutionId)
                        ->orWhere('account_type', 'platform');
                })
                ->lockForUpdate()
                ->first();

            abort_if(
                ! $existing && $foreignOwner,
                422,
                'This email address already belongs to another account. Resolve the conflict before enrolling.'
            );

            $isNewAccount = $existing === null;
            $activationToken = null;

            if ($existing) {
                abort_unless(
                    $existing->account_type === 'institution'
                        && (int) $existing->institution_id === $institutionId,
                    422,
                    'The existing account cannot be linked to this institution.'
                );
                abort_unless(
                    in_array($existing->status, ['active', 'pending_activation'], true),
                    422,
                    'The existing ERP account is not eligible for student enrolment. Contact the institution administrator.'
                );
                $user = $existing;
            } else {
                $user = User::create([
                    'account_type' => 'institution',
                    'institution_id' => $institutionId,
                    'name' => $applicant?->full_name ?: $application->full_name,
                    'email' => $email,
                    'phone' => $applicant?->mobile ?: $application->phone,
                    'password' => Str::password(48),
                    'status' => 'pending_activation',
                ]);
            }

            // Do not overwrite another student's profile or re-purpose an existing record.
            $studentProfile = StudentProfile::where('institution_id', $institutionId)
                ->where('user_id', $user->id)
                ->lockForUpdate()
                ->first();

            abort_if(
                $studentProfile && ! $this->studentProfileMatchesApplication($studentProfile, $application, $applicant),
                409,
                'This ERP account is already linked to another applicant. Verify the applicant identity or resolve the existing student record.'
            );

            // Preserve existing profile data; populate only fields supplied by this application.
            if (! $studentProfile) {
                $studentProfile = StudentProfile::create([
                    'institution_id' => $institutionId,
                    'user_id' => $user->id,
                    'application_number' => $application->application_number,
                    'programme_id' => $intake->programme_id,
                    'academic_session_id' => $intake->academic_session_id,
                    'enrollment_status' => 'current',
                    'admitted_on' => now()->toDateString(),
                    'father_name' => $application->father_name,
                    'mother_name' => $application->mother_name,
                    'dob' => $application->dob,
                    'gender' => $application->gender,
                    'nationality' => $application->nationality,
                    'category' => $application->category,
                    'guardian_name' => $application->father_name,
                    'guardian_relation' => $application->father_name ? 'Father' : null,
                    'guardian_phone' => $application->phone,
                    'address_line' => $application->address_line,
                    'city' => $application->city,
                    'state' => $application->state,
                    'pin_code' => $application->pin_code,
                ]);
            }

            $programme = Programme::where('institution_id', $institutionId)
                ->with(['academicUnit.school.faculty', 'academicUnit.faculty'])
                ->findOrFail($intake->programme_id);
            $academicSession = AcademicSession::where('institution_id', $institutionId)
                ->findOrFail($intake->academic_session_id);
            $unit = $programme->academicUnit;
            $school = $unit?->school;
            $faculty = $unit?->faculty ?: $school?->faculty;

            // Create the programme-specific history before identifier issuance;
            // StudentIdentifierService persists the immutable rule/component snapshot here.
            $studentEnrolment = StudentEnrolment::where('institution_id', $institutionId)
                ->where('application_id', $application->id)
                ->lockForUpdate()
                ->first();
            if (! $studentEnrolment) {
                $studentEnrolment = StudentEnrolment::create([
                    'institution_id' => $institutionId,
                    'student_profile_id' => $studentProfile->id,
                    'admission_applicant_id' => $applicant?->id,
                    'application_id' => $application->id,
                    'programme_id' => $programme->id,
                    'academic_session_id' => $academicSession->id,
                    'academic_section_id' => $studentProfile->academic_section_id,
                    'faculty_id' => $faculty?->id,
                    'school_id' => $school?->id,
                    'academic_unit_id' => $unit?->id,
                    'status' => 'active',
                    'admitted_on' => $studentProfile->admitted_on ?? now()->toDateString(),
                    'enrolled_at' => now(),
                    'programme_code_snapshot' => $programme->code,
                    'faculty_code_snapshot' => $faculty?->code,
                    'school_code_snapshot' => $school?->code,
                    'department_code_snapshot' => $unit?->code,
                ]);
            }

            try {
                $prn = app(StudentIdentifierService::class)->issue(
                    $institution,
                    $programme,
                    $academicSession,
                    $studentEnrolment,
                );
            } catch (\RuntimeException $exception) {
                // Missing institution-approved mappings/configuration is a
                // correctable enrolment validation issue, not an HTTP 500.
                abort(422, $exception->getMessage());
            }

            abort_if(strlen($prn) > 60, 422, 'The generated identifier exceeds the supported 60-character enrolment limit.');
            $studentEnrolment->refresh();
            if (! $studentEnrolment->enrolment_number) {
                $studentEnrolment->enrolment_number = $prn;
                $studentEnrolment->save();
            }
            if (! $studentProfile->registration_number && strlen($prn) <= 40) {
                $studentProfile->registration_number = $prn;
            }
            $studentProfile->enrollment_status = 'current';
            $studentProfile->save();

            // The Student role is additive, allowing explicitly authorised multi-role users.
            $hasPrimaryRole = DB::table('user_role_assignments')
                ->where('institution_id', $institutionId)
                ->where('user_id', $user->id)
                ->where('status', 'active')
                ->where('is_primary', true)
                ->exists();

            DB::table('user_role_assignments')->updateOrInsert(
                [
                    'institution_id' => $institutionId,
                    'user_id' => $user->id,
                    'role_id' => $studentRoleId,
                ],
                [
                    'academic_unit_id' => null,
                    'is_primary' => ! $hasPrimaryRole,
                    'status' => 'active',
                    'updated_at' => now(),
                    'created_at' => now(),
                ]
            );

            if ($applicant && (int) $applicant->erp_user_id !== (int) $user->id) {
                $applicant->erp_user_id = $user->id;
                $applicant->save();
            }

            // Existing pending accounts also receive a fresh activation link.
            if ($user->status === 'pending_activation') {
                $activationToken = $this->activation->issue($user);
            }

            $application->update([
                'status' => 'enrolled',
                'enrolled_user_id' => $user->id,
            ]);

            DB::table('admission_application_events')->insert([
                'institution_id' => $institutionId,
                'application_id' => $application->id,
                'event_type' => 'applicant_enrolled',
                'from_status' => 'admitted',
                'to_status' => 'enrolled',
                'remarks' => null,
                'actor_type' => 'institution_user',
                'actor_id' => $request->user()->id,
                'metadata' => json_encode([
                    'user_id' => $user->id,
                    'student_profile_id' => $studentProfile->id,
                    'registration_number' => $studentProfile->registration_number,
                    'activation_required' => $user->status === 'pending_activation',
                ], JSON_THROW_ON_ERROR),
                'occurred_at' => now(),
                'created_at' => now(),
                'updated_at' => now(),
            ]);

            return [
                'application' => $application->fresh(),
                'user' => $user,
                'student_profile' => $studentProfile,
                'is_new_enrolment' => true,
                'is_new_account' => $isNewAccount,
                'activation_token' => $activationToken,
            ];
        });

        $application = $result['application'];
        $user = $result['user'];
        $studentProfile = $result['student_profile'];
        $activationEmailSent = null;

        if ($result['activation_token']) {
            try {
                (new AnonymousNotifiable)
                    ->route('mail', $user->email)
                    ->notify(new AccountActivationNotification($user, $result['activation_token']));
                $activationEmailSent = true;
            } catch (\Throwable $exception) {
                report($exception);
                $activationEmailSent = false;
            }
        }

        if ($result['is_new_enrolment']) {
            $enrolledProgramme = Programme::find($studentProfile->programme_id);
            DomainNotificationRequested::dispatch(
                templateKey: 'admissions.student_enrolled',
                institutionId: (int) $institutionId,
                recipients: [$user],
                variables: [
                    'programme_name' => $enrolledProgramme?->name ?? 'your programme',
                    'registration_number' => $studentProfile->registration_number ?? $application->application_number,
                ],
                options: [
                    'action_url' => '/institution/student/dashboard',
                    'action_label' => 'Open Student Portal',
                    'dedupe_key' => "enrolled_{$application->id}",
                ],
            );

            $this->audit->record(
                $request,
                event: 'admission.application_enrolled',
                module: 'institution',
                subject: $application,
                newValues: [
                    'application_number' => $application->application_number,
                    'user_id' => $user->id,
                    'student_profile_id' => $studentProfile->id,
                    'registration_number' => $studentProfile->registration_number,
                    'activation_email_sent' => $activationEmailSent,
                ],
                institutionId: $institutionId,
            );
        }

        $message = $result['is_new_enrolment']
            ? ($activationEmailSent === true
                ? 'Admission confirmed. Student enrolled and account activation email sent.'
                : ($activationEmailSent === false
                    ? 'Student enrolled, but the activation email could not be delivered. Use Resend activation email.'
                    : 'Student enrolled and linked to the existing active ERP account.'))
            : 'This application is already enrolled.';

        return response()->json([
            'message' => $message,
            'already_enrolled' => ! $result['is_new_enrolment'],
            'activation_required' => $user->status === 'pending_activation',
            'activation_email_sent' => $activationEmailSent,
            'student' => [
                'id' => $studentProfile->id,
                'registration_number' => $studentProfile->registration_number,
                'name' => $user->name,
                'email' => $user->email,
                'account_status' => $user->status,
                'enrollment_status' => $studentProfile->enrollment_status,
                'programme_id' => $studentProfile->programme_id,
                'academic_session_id' => $studentProfile->academic_session_id,
            ],
            'application' => $application->fresh([
                'intake.programme',
                'enrolledUser:id,name,email,status',
                'enrolledUser.studentProfile:id,institution_id,user_id,registration_number',
            ]),
        ], $result['is_new_enrolment'] ? 201 : 200);
    }

    /**
     * Send the appropriate secure credential email for an admitted/enrolled student:
     * activation for pending accounts, password setup/reset for active accounts.
     */
    public function resendStudentActivation(Request $request, int $id)
    {
        $this->ensureInstitutionPermission($request, 'admissions.enrollment.approve');
        $institutionId = (int) $request->user()->institution_id;

        $application = Application::where('institution_id', $institutionId)
            ->whereIn('status', ['admitted', 'enrolled'])
            ->findOrFail($id);

        $userId = $application->enrolled_user_id ?: $application->pre_enrolment_user_id;
        abort_unless($userId, 422, 'No student account is linked to this application. Prepare the student account first.');

        $user = User::where('institution_id', $institutionId)
            ->whereKey($userId)
            ->firstOrFail();

        abort_unless(
            $user->account_type === 'institution',
            422,
            'The linked account is not an institution student account.'
        );

        $hasNonStudentRole = DB::table('user_role_assignments')
            ->join('roles', 'roles.id', '=', 'user_role_assignments.role_id')
            ->where('user_role_assignments.institution_id', $institutionId)
            ->where('user_role_assignments.user_id', $user->id)
            ->where('user_role_assignments.status', 'active')
            ->where('roles.code', '!=', 'student')
            ->exists();
        abort_if(
            $hasNonStudentRole,
            409,
            'This account also has an institutional staff role. Credential recovery must be handled through the account owner’s normal sign-in recovery process.'
        );

        $studentProfile = StudentProfile::where('institution_id', $institutionId)
            ->where('user_id', $user->id)
            ->first();
        abort_unless(
            $studentProfile && $this->studentProfileMatchesApplication($studentProfile, $application, $application->applicant_id
                ? AdmissionApplicant::where('institution_id', $institutionId)->whereKey($application->applicant_id)->first()
                : null),
            409,
            'The linked ERP account is not verified as the student account for this applicant. Resolve the account link before sending credentials.'
        );

        $isActivation = $user->status === 'pending_activation';
        $isPasswordReset = $user->status === 'active';

        abort_unless(
            $isActivation || $isPasswordReset,
            422,
            'This account status does not support activation or password recovery. Contact the institution administrator.'
        );

        $token = $isActivation
            ? $this->activation->issue($user)
            : $this->activation->issuePasswordReset($user);

        try {
            $notifiable = (new AnonymousNotifiable)->route('mail', $user->email);
            $notifiable->notify(
                $isActivation
                    ? new AccountActivationNotification($user, $token)
                    : new StudentPasswordSetupNotification($user, $token)
            );
        } catch (\Throwable $exception) {
            report($exception);

            $this->audit->record(
                $request,
                event: $isActivation
                    ? 'admission.student_activation_delivery_failed'
                    : 'admission.student_password_setup_delivery_failed',
                module: 'institution',
                subject: $application,
                newValues: ['user_id' => $user->id, 'email' => $user->email],
                institutionId: $institutionId,
            );

            return response()->json([
                'message' => 'The credential email could not be delivered. No account status or password was changed; check mail configuration and retry.',
                'credential_email_sent' => false,
                'activation_email_sent' => false,
            ], 503);
        }

        $event = $isActivation
            ? 'admission.student_activation_resent'
            : 'admission.student_password_setup_sent';

        $this->audit->record(
            $request,
            event: $event,
            module: 'institution',
            subject: $application,
            newValues: [
                'user_id' => $user->id,
                'email' => $user->email,
                'credential_type' => $isActivation ? 'activation' : 'password_reset',
            ],
            institutionId: $institutionId,
        );

        return response()->json([
            'message' => $isActivation
                ? 'Student account activation email sent successfully.'
                : 'Student password setup/reset email sent successfully. The existing password remains valid until the student uses the link.',
            'credential_email_sent' => true,
            'activation_email_sent' => $isActivation,
            'password_reset_email_sent' => $isPasswordReset,
        ]);
    }
    /**
     * A student profile is the institution-level person record; programme-specific
     * applications are tracked separately by student_enrolments. Permit reuse only
     * when the existing profile can be tied to the same verified applicant identity.
     */
    private function studentProfileMatchesApplication(
        StudentProfile $profile,
        Application $application,
        ?AdmissionApplicant $applicant,
    ): bool {
        // The profile created for this exact application is already an explicit
        // application-to-student link. Do not require a separate applicant portal
        // identity for legacy/public applications that have no applicant_id.
        if ($profile->application_number === $application->application_number) {
            return true;
        }

        // Reusing a profile created by a different application requires stronger
        // identity evidence: a verified applicant and a matching ERP identity.
        if (! $applicant || ! $applicant->email_verified_at || (int) $profile->user_id <= 0) {
            return false;
        }

        $currentEmail = strtolower(trim((string) ($applicant->normalized_email ?: $applicant->email)));
        if ($currentEmail === '') {
            return false;
        }

        // A verified applicant may only reuse a student profile whose linked ERP
        // account has the same institution-scoped, verified email identity.
        // This also supports legacy profiles without an application_number.
        $profileUser = User::query()
            ->where('institution_id', $application->institution_id)
            ->whereKey($profile->user_id)
            ->first();

        if (! $profileUser
            || strtolower(trim((string) $profileUser->email)) !== $currentEmail) {
            return false;
        }

        if ($profile->application_number === $application->application_number) {
            return true;
        }

        // Explicit applicant -> ERP user linkage is authoritative after checking
        // the verified email above.
        if ((int) $applicant->erp_user_id === (int) $profile->user_id) {
            return true;
        }

        if (! $profile->application_number) {
            return true;
        }

        $originalApplication = Application::query()
            ->where('institution_id', $application->institution_id)
            ->where('application_number', $profile->application_number)
            ->first(['applicant_id', 'email']);

        // Legacy student profiles can outlive the source application. The exact
        // verified email match above is the remaining identity proof in that case.
        if (! $originalApplication) {
            return true;
        }

        if ($originalApplication->applicant_id !== null
            && (int) $originalApplication->applicant_id === (int) $applicant->id) {
            return true;
        }

        $originalApplicant = $originalApplication->applicant_id
            ? AdmissionApplicant::query()
                ->where('institution_id', $application->institution_id)
                ->whereKey($originalApplication->applicant_id)
                ->first(['normalized_email', 'email', 'email_verified_at'])
            : null;

        $originalEmail = strtolower(trim((string) (
            $originalApplicant?->normalized_email
            ?: $originalApplicant?->email
            ?: $originalApplication->email
        )));

        // Different verified email identities must never share a student profile.
        return $originalEmail === '' || hash_equals($currentEmail, $originalEmail);
    }

}
