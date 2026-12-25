<?php

use App\Http\Controllers\Api\AcademicCalendarController;
use App\Http\Controllers\Api\AcademicSectionController;
use App\Http\Controllers\Api\AcademicSessionController;
use App\Http\Controllers\Api\AcademicUnitController;
use App\Http\Controllers\Api\AdmissionController;
use App\Http\Controllers\Api\AdmissionFeeAdjustmentController;
use App\Http\Controllers\Api\AdmissionFormBuilderController;
use App\Http\Controllers\Api\AdmissionMeritController;
use App\Http\Controllers\Api\AdmissionOperationsController;
use App\Http\Controllers\Api\ApplicantApplicationFormController;
use App\Http\Controllers\Api\ApplicantAuthController;
use App\Http\Controllers\Api\ApplicantPasswordController;
use App\Http\Controllers\Api\ApplicantPaymentController;
use App\Http\Controllers\Api\ApplicantPortalController;
use App\Http\Controllers\Api\ApplicantRegistrationController;
use App\Http\Controllers\Api\AssessmentSchemeController;
use App\Http\Controllers\Api\AttendanceController;
use App\Http\Controllers\Api\AuditLogController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\UserAccountController;
use App\Http\Controllers\Api\BulkDataController;
use App\Http\Controllers\Api\CredentialController;
use App\Http\Controllers\Api\CurriculumPdfImportController;
use App\Http\Controllers\Api\ElectiveGroupController;
use App\Http\Controllers\Api\ExamDutyController;
use App\Http\Controllers\Api\ExternalExaminerController;
use App\Http\Controllers\Api\VisitingFacultyController;
use App\Http\Controllers\Api\ExternalPersonPortalController;
use App\Http\Controllers\Api\ExternalExaminerWorkflowController;
use App\Http\Controllers\Api\FileController;
use App\Http\Controllers\Api\VisitingFacultyClaimController;
use App\Http\Controllers\Api\VisitingFacultyRateSettingController;
use App\Http\Controllers\Api\VisitingFacultySubjectAllocationController;
use App\Http\Controllers\Api\VisitingFacultyWorkloadController;
use App\Http\Controllers\Api\VisitingFacultyAttendanceController;
use App\Http\Controllers\Api\ExamDutySwapController;
use App\Http\Controllers\Api\ExaminationController;
use App\Http\Controllers\Api\ExamInfrastructureController;
use App\Http\Controllers\Api\ExamSchedulingController;
use App\Http\Controllers\Api\FacultyController;
use App\Http\Controllers\Api\FacultyWorkloadController;
use App\Http\Controllers\Api\FinanceAccountingController;
use App\Http\Controllers\Api\FinanceController;
use App\Http\Controllers\Api\FinanceOperationsController;
use App\Http\Controllers\Api\InstitutionController;
use App\Http\Controllers\Api\LessonPlanController;
use App\Http\Controllers\Api\MfaController;
use App\Http\Controllers\Api\NotificationController;
use App\Http\Controllers\Api\NotificationPreferenceController;
use App\Http\Controllers\Api\NotificationTemplateController;
use App\Http\Controllers\Api\NotificationDeliveryController;
use App\Http\Controllers\Api\OrdinanceController;
use App\Http\Controllers\Api\PermissionController;
use App\Http\Controllers\Api\PlatformAssignmentController;
use App\Http\Controllers\Api\PlatformRoleController;
use App\Http\Controllers\Api\PlatformSettingController;
use App\Http\Controllers\Api\PlatformUserController;
use App\Http\Controllers\Api\PrerequisiteController;
use App\Http\Controllers\Api\ProgrammeController;
use App\Http\Controllers\Api\ProgrammeQualifyingRouteController;
use App\Http\Controllers\Api\ProgrammeSubjectController;
use App\Http\Controllers\Api\PublicAdmissionController;
use App\Http\Controllers\Api\QuestionBankController;
use App\Http\Controllers\Api\QuestionPaperApprovalController;
use App\Http\Controllers\Api\QuestionPaperTemplateController;
use App\Http\Controllers\Api\RazorpayWebhookController;
use App\Http\Controllers\Api\RoleController;
use App\Http\Controllers\Api\SchoolController;
use App\Http\Controllers\Api\SecurityAlertController;
use App\Http\Controllers\Api\SecurityAuditController;
use App\Http\Controllers\Api\StudentController;
use App\Http\Controllers\Api\StudentFeePaymentController;
use App\Http\Controllers\Api\StudentLeaveController;
use App\Http\Controllers\Api\StudentMentoringController;
use App\Http\Controllers\Api\StudentPortalController;
use App\Http\Controllers\Api\StudentRecordArtifactController;
use App\Http\Controllers\Api\SubjectCategoryController;
use App\Http\Controllers\Api\SubjectComponentController;
use App\Http\Controllers\Api\SubjectController;
use App\Http\Controllers\Api\SubjectRegistrationController;
use App\Http\Controllers\Api\SyllabusController;
use App\Http\Controllers\Api\SystemHealthController;
use App\Http\Controllers\Api\UserController;
use App\Http\Controllers\Api\UserRoleAssignmentController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| API Health Check
|--------------------------------------------------------------------------
*/

Route::post('/webhooks/razorpay', [RazorpayWebhookController::class, 'handle'])->middleware('throttle:120,1');

Route::get('/health', function () {
    return response()->json([
        'status' => 'ok',
        'message' => 'OolaEdNerve API is running.',
    ]);
});

/*
|--------------------------------------------------------------------------
| Public Authentication Routes
|--------------------------------------------------------------------------
*/

Route::post('/auth/login', [AuthController::class, 'login'])
    ->middleware('throttle:auth-login');

// MFA: challenge endpoint is public (password step already happened); the rest
// require an authenticated session.
Route::post('/auth/mfa/challenge', [MfaController::class, 'challenge'])
    ->middleware('throttle:auth-login');

Route::post('/public/external-person/accept-invitation', [ExternalPersonPortalController::class, 'acceptInvitation'])
    ->middleware('throttle:auth-login');
Route::post('/public/external-person/verify-email', [ExternalPersonPortalController::class, 'verifyEmailChange'])
    ->middleware('throttle:auth-login');

/*
|--------------------------------------------------------------------------
| Public Applicant Portal (no authentication)
|--------------------------------------------------------------------------
*/

Route::prefix('/public/applicants')->controller(ApplicantRegistrationController::class)->group(function () {
    Route::post('/register', 'register')->middleware('throttle:applicant-register');
    Route::post('/verify-email', 'verifyEmail')->middleware('throttle:applicant-verify');
    Route::post('/resend-verification', 'resendVerification')->middleware('throttle:applicant-resend');
    Route::post('/set-password', 'setPassword')->middleware('throttle:applicant-register');
});

Route::post('/public/applicants/forgot-password', [ApplicantPasswordController::class, 'requestReset'])
    ->middleware('throttle:applicant-password-reset');
Route::post('/public/applicants/reset-password', [ApplicantPasswordController::class, 'reset'])
    ->middleware('throttle:applicant-password-reset');

Route::post('/public/applicants/login', [ApplicantAuthController::class, 'login'])
    ->middleware('throttle:applicant-login');

Route::middleware(['auth:sanctum', 'applicant'])
    ->prefix('/applicants/auth')
    ->controller(ApplicantAuthController::class)
    ->group(function () {
        Route::get('/me', 'me');
        Route::post('/logout', 'logout');
    });

Route::middleware(['auth:sanctum', 'applicant'])
    ->prefix('/applicant')
    ->controller(ApplicantPortalController::class)
    ->group(function () {
        Route::get('/profile', 'profile');
        Route::put('/profile', 'updateProfile');
        Route::get('/admissions/intakes', 'intakes');
        Route::get('/applications', 'applications');
        Route::post('/applications', 'storeApplication');
        Route::get('/applications/{id}', 'showApplication');
        Route::put('/applications/{id}', 'updateApplication');
        Route::get('/applications/{id}/form', [ApplicantApplicationFormController::class, 'show']);
        Route::put('/applications/{id}/answers', [ApplicantApplicationFormController::class, 'saveAnswers']);
        Route::put('/applications/{id}/qualifications', [ApplicantApplicationFormController::class, 'saveQualifications']);
        Route::put('/applications/{id}/entrance-exams', [ApplicantApplicationFormController::class, 'saveEntranceExams']);
        Route::post('/applications/{id}/documents', [ApplicantApplicationFormController::class, 'uploadDocument']);
        Route::post('/applications/{id}/documents/{documentId}/extract', [ApplicantApplicationFormController::class, 'extractDocument'])->whereNumber('id')->whereNumber('documentId')->middleware('throttle:auth-login');
        Route::post('/applications/{id}/submit', [ApplicantApplicationFormController::class, 'submit']);
        Route::get('/applications/{id}/payments', [ApplicantPaymentController::class, 'history'])->whereNumber('id');
        Route::post('/applications/{id}/payment/order', [ApplicantPaymentController::class, 'createOrder'])->whereNumber('id')->middleware('throttle:auth-login');
        Route::post('/applications/{id}/payment/verify', [ApplicantPaymentController::class, 'verify'])->whereNumber('id')->middleware('throttle:auth-login');
        Route::get('/offers', [AdmissionOperationsController::class, 'applicantOffers']);
        Route::post('/offers/{offerId}/respond', [AdmissionOperationsController::class, 'offerResponse'])->whereNumber('offerId');
        Route::get('/applications/{id}/clarifications', 'clarifications');
        Route::post('/applications/{id}/clarifications/{clarificationId}/respond', 'respondToClarification');
    });

Route::get('/public/admissions/{institutionCode}', [PublicAdmissionController::class, 'institution']);
Route::post('/public/applications', [PublicAdmissionController::class, 'submit'])
    ->middleware('throttle:public-apply');
Route::post('/public/admissions/{institutionCode}/application-status', [PublicAdmissionController::class, 'status'])
    ->middleware('throttle:public-status');

// Digital Academic Credentials Ã¢â‚¬â€ public verification surface
Route::get('/.well-known/verification-keys.json', [CredentialController::class, 'verificationKeys']);
Route::get('/verify/credentials/{credentialNumber}', [CredentialController::class, 'verify'])
    ->where('credentialNumber', '[A-Za-z0-9\-]+')
    ->middleware('throttle:public-apply');

Route::post('/auth/password/setup', [AuthController::class, 'setupPassword'])
    ->middleware('throttle:auth-login');

/*
|--------------------------------------------------------------------------
| Authenticated Routes
|--------------------------------------------------------------------------
*/

// Personal account endpoints are available to all authenticated User accounts,
 // including external examiners and visiting faculty.
 Route::middleware('auth:sanctum')->group(function () {
     Route::patch('/auth/password', [UserAccountController::class, 'changePassword']);
     Route::post('/auth/profile-photo', [UserAccountController::class, 'uploadProfilePhoto']);
     Route::delete('/auth/profile-photo', [UserAccountController::class, 'removeProfilePhoto']);

     // Shared file storage (authenticated, tenant-scoped in controller).
     Route::get('/files', [FileController::class, 'index'])->name('files.index');
     Route::post('/files/upload', [FileController::class, 'upload'])->name('files.upload');
     Route::get('/files/{id}', [FileController::class, 'show'])->whereNumber('id')->name('files.show');
     Route::get('/files/{id}/preview', [FileController::class, 'preview'])->whereNumber('id')->name('files.preview');
     Route::get('/files/{id}/download', [FileController::class, 'download'])->whereNumber('id')->name('files.download');
     Route::put('/files/{id}', [FileController::class, 'replace'])->whereNumber('id')->name('files.replace');
     Route::delete('/files/{id}', [FileController::class, 'destroy'])->whereNumber('id')->name('files.destroy');
 });

Route::middleware(['auth:sanctum', 'institution.account'])->group(function () {

    // Authentication
    Route::get('/auth/me', [AuthController::class, 'me']);
    Route::post('/auth/logout', [AuthController::class, 'logout']);
    Route::get('/auth/tokens', [MfaController::class, 'tokens']);
    Route::delete('/auth/tokens/{id}', [MfaController::class, 'revokeToken'])->whereNumber('id');
    Route::delete('/auth/tokens', [MfaController::class, 'revokeAllTokens']);
    Route::post('/auth/mfa/enrol', [MfaController::class, 'enrol']);
    Route::post('/auth/mfa/confirm', [MfaController::class, 'confirm']);
    Route::post('/auth/mfa/status', [MfaController::class, 'status']);
    Route::post('/auth/mfa/disable', [MfaController::class, 'disable']);
    Route::post('/auth/mfa/regenerate-recovery-codes', [MfaController::class, 'regenerateRecoveryCodes']);

    // Invitation-only external person portal foundation.
    Route::get('/external-portal/me', [ExternalPersonPortalController::class, 'me']);
    Route::put('/external-portal/profile', [ExternalPersonPortalController::class, 'updateProfile']);
    Route::patch('/external-people/{id}/verify-profile', [ExternalPersonPortalController::class, 'verifyProfile'])->whereNumber('id');

    // Notifications (personal)
    Route::get('/notifications', [NotificationController::class, 'index']);
    Route::get('/notifications/unread-count', [NotificationController::class, 'unreadCount']);
    Route::post('/notifications/read-all', [NotificationController::class, 'markAllRead']);
    Route::patch('/notifications/{id}/read', [NotificationController::class, 'markRead'])->whereUuid('id');

    Route::get('/notifications/preferences', [NotificationPreferenceController::class, 'index']);
    Route::put('/notifications/preferences', [NotificationPreferenceController::class, 'update']);

    /*
    |--------------------------------------------------------------------------
    | Platform Admin Routes
    |--------------------------------------------------------------------------
    */

    Route::middleware('platform')->prefix('platform')->group(function () {

        Route::get('dashboard', [InstitutionController::class, 'dashboard']);

        Route::apiResource('institutions', InstitutionController::class)
            ->only(['index', 'show', 'store', 'update']);

        Route::patch('institutions/{id}/status', [InstitutionController::class, 'updateStatus']);

        // Platform-wide user administration
        Route::get('users', [PlatformUserController::class, 'index']);
        Route::get('users/{id}', [PlatformUserController::class, 'show'])
            ->whereNumber('id');
        Route::patch('users/{id}/status', [PlatformUserController::class, 'updateStatus'])
            ->whereNumber('id');
        Route::post('platform-users', [PlatformUserController::class, 'store']);

        // Roles and permission mappings (platform authority)
        Route::get('roles', [PlatformRoleController::class, 'index']);
        Route::post('roles', [PlatformRoleController::class, 'store']);
        Route::get('roles/{role}', [PlatformRoleController::class, 'show']);
        Route::patch('roles/{role}', [PlatformRoleController::class, 'update']);
        Route::delete('roles/{role}', [PlatformRoleController::class, 'destroy']);
        Route::put('roles/{role}/permissions', [PlatformRoleController::class, 'syncPermissions']);
        Route::post('roles/{role}/copy-permissions/{sourceRole}', [PlatformRoleController::class, 'copyPermissions']);
        Route::get('permissions', [PermissionController::class, 'index']);
        Route::post('permissions', [PermissionController::class, 'store']);
        Route::patch('permissions/{permission}', [PermissionController::class, 'update']);

        // User detail: effective access (read-only lens)
        Route::get('users/{id}/effective-permissions', [PlatformUserController::class, 'effectivePermissions'])
            ->whereNumber('id');

        // Global platform configuration
        Route::get('settings', [PlatformSettingController::class, 'index']);
        Route::put('settings', [PlatformSettingController::class, 'update']);

        // Audit trail and system administration
        Route::get('audit-logs', [AuditLogController::class, 'index']);
        Route::get('system-health', [SystemHealthController::class, 'show']);

        // Platform-wide role assignments (read + activate/deactivate)
        Route::get('role-assignments', [PlatformAssignmentController::class, 'index']);
        Route::patch('role-assignments/{id}/status', [PlatformAssignmentController::class, 'updateStatus'])
            ->whereNumber('id');

        // Audit integrity verification (platform admin)
        Route::get('security/audit/verify', [SecurityAuditController::class, 'verify']);
    });

    /*
    |--------------------------------------------------------------------------
    | Institution User Routes
    |--------------------------------------------------------------------------
    */

    // Student self-service endpoints deliberately sit outside the staff-only
    // `institution` middleware. The controller enforces an active Student role
    // and resolves every record from the authenticated user's own profile.
    Route::prefix('student-portal')->controller(StudentPortalController::class)->group(function () {
        Route::get('/profile', 'profile');
        Route::patch('/profile', 'updateProfile');
        Route::get('/academic', 'academic');
        Route::get('/calendar', 'calendar');
        Route::get('/timetable', 'timetable');
        Route::get('/attendance', 'attendance');
        Route::get('/examinations', 'examinations');
        Route::get('/examinations/{examId}/hall-ticket', 'hallTicket')->whereNumber('examId');
        Route::get('/finance', 'finance');
        Route::get('/finance/fee-adjustment-requests', 'feeAdjustmentRequests');
        Route::post('/finance/fee-adjustment-requests', 'storeFeeAdjustmentRequest')->middleware('throttle:auth-login');
        Route::post('/finance/refund-requests', 'storeRefundRequest')->middleware('throttle:auth-login');
        Route::get('/services', 'services');
        Route::post('/services/requests', 'storeServiceRequest')->middleware('throttle:auth-login');
        Route::get('/leave-applications', [StudentLeaveController::class, 'index']);
        Route::post('/leave-applications', [StudentLeaveController::class, 'store'])->middleware('throttle:auth-login');
        Route::post('/finance/payment-orders', [StudentFeePaymentController::class, 'createOrder'])->middleware('throttle:auth-login');
        Route::post('/finance/payment-orders/verify', [StudentFeePaymentController::class, 'verify'])->middleware('throttle:auth-login');
    });

    Route::middleware('institution')->prefix('bulk-data')->controller(BulkDataController::class)->group(function () {
        Route::get('/resources', 'resources');
        Route::get('/{resource}/template', 'template')->where('resource', '[a-z][a-z0-9_-]+');
        Route::get('/{resource}/export', 'export')->where('resource', '[a-z][a-z0-9_-]+');
        Route::post('/{resource}/preview', 'preview')->where('resource', '[a-z][a-z0-9_-]+');
        Route::put('/imports/{importId}/preview', 'updatePreview')->whereNumber('importId');
        Route::post('/imports/{importId}/confirm', 'commit')->whereNumber('importId');
        Route::get('/imports', 'history');
        Route::get('/imports/{importId}', 'showImport')->whereNumber('importId');
    });

    Route::middleware('institution')->group(function () {
        Route::post('curriculum-pdf/match', [CurriculumPdfImportController::class, 'match']);
        Route::post('curriculum-pdf/preview', [CurriculumPdfImportController::class, 'preview']);
        Route::post('curriculum-pdf/commit', [CurriculumPdfImportController::class, 'commit']);

        // Current institution
        Route::get('/institution', [InstitutionController::class, 'show']);
        Route::patch('/institution', [InstitutionController::class, 'updateProfile']);
        Route::post('/institution/logo', [InstitutionController::class, 'uploadLogo']);
        Route::delete('/institution/logo', [InstitutionController::class, 'removeLogo']);

        // Universal role catalogue
        Route::get('/roles', [RoleController::class, 'index']);
        Route::get('/roles/{role}', [RoleController::class, 'show']);

        // User Management
        Route::apiResource('users', UserController::class);

        // Academic Management
        Route::apiResource(
            'faculties',
            FacultyController::class
        )->only(['index', 'store', 'update', 'destroy']);

        Route::apiResource(
            'schools',
            SchoolController::class
        )->only(['index', 'store', 'update', 'destroy']);

        Route::apiResource(
            'academic-units',
            AcademicUnitController::class
        )->only(['index', 'store', 'update', 'destroy']);

        // User Role Assignments
        Route::apiResource(
            'role-assignments',
            UserRoleAssignmentController::class
        );

        // Academic Core
        Route::apiResource(
            'academic-sessions',
            AcademicSessionController::class
        )->only(['index', 'store', 'update', 'destroy']);

        Route::patch(
            'academic-sessions/{id}/activate',
            [AcademicSessionController::class, 'activate']
        );

        Route::apiResource(
            'academic-calendar',
            AcademicCalendarController::class
        )->only(['index', 'store', 'show', 'update', 'destroy']);

        Route::apiResource(
            'faculty-workload',
            FacultyWorkloadController::class
        )->only(['index', 'store', 'update', 'destroy']);

        Route::apiResource(
            'lesson-plans',
            LessonPlanController::class
        )->only(['index', 'store', 'update', 'destroy']);

        Route::post('academic-sections/generate', [AcademicSectionController::class, 'generate']);
        Route::post('academic-sections/allocate-students', [AcademicSectionController::class, 'allocateStudents']);
        Route::post('academic-sections/assign-student', [AcademicSectionController::class, 'assignStudent']);

        Route::apiResource(
            'academic-sections',
            AcademicSectionController::class
        )->only(['index', 'store', 'update', 'destroy']);

        Route::post('subject-registrations/auto-populate', [SubjectRegistrationController::class, 'autoPopulate']);

        Route::apiResource(
            'subject-registrations',
            SubjectRegistrationController::class
        )->only(['index', 'store', 'update', 'destroy']);

        Route::get('subject-categories', [SubjectCategoryController::class, 'index']);
        Route::post('subject-categories', [SubjectCategoryController::class, 'store']);
        Route::match(['put', 'patch'], 'subject-categories/{id}', [SubjectCategoryController::class, 'update'])->whereNumber('id');
        Route::delete('subject-categories/{id}', [SubjectCategoryController::class, 'destroy'])->whereNumber('id');

        Route::apiResource(
            'subjects',
            SubjectController::class
        )->only(['index', 'store', 'update', 'destroy']);

        Route::apiResource(
            'programmes',
            ProgrammeController::class
        )->only(['index', 'store', 'update', 'destroy']);

        Route::get(
            'programmes/{id}/subjects',
            [ProgrammeController::class, 'subjects']
        );

        Route::apiResource(
            'programme-subjects',
            ProgrammeSubjectController::class
        )->only(['store', 'update', 'destroy']);

        // Syllabus (Phase A Ã¢â‚¬â€ versioned, SoD-controlled publish lifecycle)
        Route::get('syllabi', [SyllabusController::class, 'index']);
        Route::post('syllabi', [SyllabusController::class, 'store']);
        Route::get('syllabi/{id}', [SyllabusController::class, 'show'])->whereNumber('id');
        Route::put('syllabi/{id}', [SyllabusController::class, 'update'])->whereNumber('id');
        Route::post('syllabi/{id}/submit', [SyllabusController::class, 'submit'])->whereNumber('id');
        Route::post('syllabi/{id}/approve', [SyllabusController::class, 'approve'])->whereNumber('id');
        Route::post('syllabi/{id}/publish', [SyllabusController::class, 'publish'])->whereNumber('id');
        Route::post('syllabi/{id}/request-changes', [SyllabusController::class, 'requestChanges'])->whereNumber('id');
        Route::post('syllabi/{id}/clone', [SyllabusController::class, 'clone'])->whereNumber('id');
        Route::delete('syllabi/{id}', [SyllabusController::class, 'destroy'])->whereNumber('id');

        // Course structure extensions (Phase A)
        Route::get('subjects/{id}/prerequisites', [PrerequisiteController::class, 'index'])->whereNumber('id');
        Route::post('subjects/{id}/prerequisites', [PrerequisiteController::class, 'store'])->whereNumber('id');
        Route::delete('subjects/{id}/prerequisites/{prerequisiteId}', [PrerequisiteController::class, 'destroy'])->whereNumber('id')->whereNumber('prerequisiteId');
        Route::get('subjects/{id}/components', [SubjectComponentController::class, 'index'])->whereNumber('id');
        Route::post('subjects/{id}/components', [SubjectComponentController::class, 'upsert'])->whereNumber('id');
        Route::delete('subjects/{id}/components/{kind}', [SubjectComponentController::class, 'destroy'])->whereNumber('id');
        Route::get('elective-groups', [ElectiveGroupController::class, 'index']);
        Route::post('elective-groups', [ElectiveGroupController::class, 'store']);
        Route::patch('elective-groups/{id}', [ElectiveGroupController::class, 'update'])->whereNumber('id');
        Route::delete('elective-groups/{id}', [ElectiveGroupController::class, 'destroy'])->whereNumber('id');
        Route::post('elective-groups/{id}/subjects', [ElectiveGroupController::class, 'attachSubject'])->whereNumber('id');
        Route::delete('elective-groups/{id}/subjects/{programmeSubjectId}', [ElectiveGroupController::class, 'detachSubject'])->whereNumber('id')->whereNumber('programmeSubjectId');

        // Admission form builder (institution scoped; permissions enforced by controller)
        Route::get('/admissions/forms', [AdmissionFormBuilderController::class, 'index']);
        Route::post('/admissions/forms', [AdmissionFormBuilderController::class, 'store']);
        Route::get('/admissions/forms/{templateId}', [AdmissionFormBuilderController::class, 'show'])->whereNumber('templateId');
        Route::put('/admissions/forms/{templateId}', [AdmissionFormBuilderController::class, 'update'])->whereNumber('templateId');
        Route::post('/admissions/forms/{templateId}/versions', [AdmissionFormBuilderController::class, 'createVersion'])->whereNumber('templateId');
        Route::post('/admissions/forms/{templateId}/versions/{versionId}/publish', [AdmissionFormBuilderController::class, 'publish'])->whereNumber(['templateId', 'versionId']);

        // Admission operations: configurable policy, counselling, offers and CSV import.
        Route::get('/admissions/intakes/{intakeId}/policy', [AdmissionOperationsController::class, 'policy'])->whereNumber('intakeId');
        Route::put('/admissions/intakes/{intakeId}/policy', [AdmissionOperationsController::class, 'savePolicy'])->whereNumber('intakeId');
        Route::get('/admissions/intakes/{intakeId}/counselling-rounds', [AdmissionOperationsController::class, 'rounds'])->whereNumber('intakeId');
        Route::post('/admissions/intakes/{intakeId}/counselling-rounds', [AdmissionOperationsController::class, 'createRound'])->whereNumber('intakeId');
        Route::post('/admissions/counselling-rounds/{roundId}/allocate', [AdmissionOperationsController::class, 'allocate'])->whereNumber('roundId')->middleware('mfa.privileged');
        Route::get('/admissions/applications/import-template', [AdmissionOperationsController::class, 'csvTemplate']);
        Route::post('/admissions/intakes/{intakeId}/applications/import-csv', [AdmissionOperationsController::class, 'importCsv'])->whereNumber('intakeId');
        // Admissions
        Route::get('/admissions/dashboard', [AdmissionController::class, 'dashboard']);
        Route::get('/admissions/merit/intakes', [AdmissionMeritController::class, 'intakes']);
        Route::put('/admissions/merit/intakes/{intakeId}/criteria', [AdmissionMeritController::class, 'saveCriteria'])->whereNumber('intakeId');
        Route::post('/admissions/merit/intakes/{intakeId}/generate', [AdmissionMeritController::class, 'generate'])->whereNumber('intakeId');
        Route::get('/admissions/merit/lists/{listId}', [AdmissionMeritController::class, 'show'])->whereNumber('listId');
        Route::get('/admissions/merit/lists/{listId}/export-csv', [AdmissionMeritController::class, 'exportCsv'])->whereNumber('listId');
        Route::post('/admissions/merit/intakes/{intakeId}/reconcile-csv', [AdmissionMeritController::class, 'reconcileCsv'])->whereNumber('intakeId');
        Route::post('/admissions/merit/intakes/{intakeId}/import-csv', [AdmissionMeritController::class, 'importCsv'])->whereNumber('intakeId');
        Route::post('/admissions/merit/lists/{listId}/approve', [AdmissionMeritController::class, 'approve'])->whereNumber('listId')->middleware('mfa.privileged');
        Route::post('/admissions/merit/lists/{listId}/publish', [AdmissionMeritController::class, 'publish'])->whereNumber('listId')->middleware('mfa.privileged');
        Route::post('/admissions/merit/lists/{listId}/finalize', [AdmissionMeritController::class, 'finalizeSelection'])->whereNumber('listId')->middleware('mfa.privileged');

        Route::get('/admissions/programmes/{programmeId}/qualifying-routes', [ProgrammeQualifyingRouteController::class, 'index'])->whereNumber('programmeId');
        Route::put('/admissions/programmes/{programmeId}/qualifying-routes', [ProgrammeQualifyingRouteController::class, 'save'])->whereNumber('programmeId');

        Route::get('/admissions/eligibility/intakes', [AdmissionController::class, 'eligibilityIntakes']);
        Route::get('/admissions/eligibility/intakes/{intakeId}', [AdmissionController::class, 'eligibilityIntake'])->whereNumber('intakeId');
        Route::put('/admissions/eligibility/intakes/{intakeId}/criteria', [AdmissionController::class, 'saveEligibilityCriteria'])->whereNumber('intakeId');
        Route::post('/admissions/eligibility/applications/{applicationId}/assess', [AdmissionController::class, 'assessEligibility'])->whereNumber('applicationId');
        Route::get('/admissions/intakes', [AdmissionController::class, 'intakes']);
        Route::post('/admissions/intakes', [AdmissionController::class, 'storeIntake']);
        Route::patch('/admissions/intakes/{id}', [AdmissionController::class, 'updateIntake']);
        Route::delete('/admissions/intakes/{id}', [AdmissionController::class, 'destroyIntake']);
        Route::get('/admissions/applications', [AdmissionController::class, 'applications']);
        Route::get('/admissions/applications/{id}', [AdmissionController::class, 'show']);
        Route::get('/admissions/applications/{id}/documents/{documentId}', [AdmissionController::class, 'downloadApplicationDocument'])->whereNumber(['id', 'documentId']);
        Route::post('/admissions/applications/{id}/clarifications', [AdmissionController::class, 'createClarification'])->whereNumber('id');
        Route::patch('/admissions/applications/{id}/clarifications/{clarificationId}/resolve', [AdmissionController::class, 'resolveClarification'])->whereNumber(['id', 'clarificationId']);
        Route::patch('/admissions/applications/{id}/documents/{documentId}/verification', [AdmissionController::class, 'verifyApplicationDocument'])->whereNumber(['id', 'documentId']);
        Route::patch('/admissions/applications/{id}/decision', [AdmissionController::class, 'decide']);
        Route::post('/admissions/applications/{id}/prepare-student-fee-payment', [AdmissionController::class, 'prepareStudentFeePayment'])->whereNumber('id');
        Route::get('/admissions/prn-mappings', [AdmissionController::class, 'prnMappings']);
        Route::put('/admissions/student-identifier-configuration', [AdmissionController::class, 'saveStudentIdentifierConfiguration']);
        Route::put('/admissions/prn-mappings', [AdmissionController::class, 'savePrnMappings']);
        Route::post('/admissions/prn-mappings/preview', [AdmissionController::class, 'previewPrn']);
        Route::post('/admissions/applications/{id}/enroll', [AdmissionController::class, 'enroll']);
        Route::post('/admissions/applications/{id}/resend-student-activation', [AdmissionController::class, 'resendStudentActivation'])->middleware('throttle:auth-login');

        // Admission fee adjustments (lump-sum settlement, waiver, surcharge)
        Route::get('/admissions/fee-adjustments', [AdmissionFeeAdjustmentController::class, 'index']);
        Route::get('/admissions/fee-adjustments/{id}/audit', [AdmissionFeeAdjustmentController::class, 'auditTrail'])->whereNumber('id');
        Route::post('/admissions/fee-adjustments', [AdmissionFeeAdjustmentController::class, 'store']);
        Route::post('/admissions/fee-adjustments/{id}/approve', [AdmissionFeeAdjustmentController::class, 'approve'])->whereNumber('id')->middleware('mfa.privileged');
        Route::post('/admissions/fee-adjustments/{id}/reject', [AdmissionFeeAdjustmentController::class, 'reject'])->whereNumber('id');
        Route::post('/admissions/fee-adjustments/{id}/reverse', [AdmissionFeeAdjustmentController::class, 'reverse'])->whereNumber('id')->middleware('mfa.privileged');

        // Students
        Route::apiResource('students', StudentController::class)->only(['index', 'show', 'update']);
        Route::get('/students/{id}/academic-records', [StudentController::class, 'academicRecords'])->whereNumber('id');
        Route::patch('/students/{id}/status', [StudentController::class, 'updateStatus']);
        Route::get('/mentoring/assignments', [StudentMentoringController::class, 'index']);
        Route::get('/mentoring/options', [StudentMentoringController::class, 'options']);
        Route::post('/mentoring/assignments', [StudentMentoringController::class, 'assign']);
        Route::get('/mentoring/reports', [StudentMentoringController::class, 'report']);
        Route::get('/mentoring/interventions', [StudentMentoringController::class, 'interventions']);
        Route::post('/mentoring/interventions', [StudentMentoringController::class, 'saveIntervention']);
        Route::patch('/mentoring/interventions/{id}', [StudentMentoringController::class, 'updateIntervention'])->whereNumber('id');
        Route::get('/students/{studentId}/guardians', [StudentMentoringController::class, 'guardians'])->whereNumber('studentId');
        Route::post('/students/{studentId}/guardians', [StudentMentoringController::class, 'saveGuardian'])->whereNumber('studentId');
        Route::get('/students/{studentId}/mentoring-records', [StudentMentoringController::class, 'records'])->whereNumber('studentId');
        Route::post('/students/{studentId}/mentoring-records', [StudentMentoringController::class, 'saveRecord'])->whereNumber('studentId');
        Route::get('/students/{studentId}/documents', [StudentRecordArtifactController::class, 'documents'])->whereNumber('studentId');
        Route::post('/students/{studentId}/documents', [StudentRecordArtifactController::class, 'uploadDocument'])->whereNumber('studentId');
        Route::patch('/students/{studentId}/documents/{documentId}/verification', [StudentRecordArtifactController::class, 'verifyDocument'])->whereNumber(['studentId', 'documentId']);
        Route::delete('/students/{studentId}/documents/{documentId}', [StudentRecordArtifactController::class, 'deleteDocument'])->whereNumber(['studentId', 'documentId']);
        Route::get('/students/{studentId}/documents/{documentId}/download', [StudentRecordArtifactController::class, 'downloadDocument'])->whereNumber(['studentId', 'documentId']);
        Route::get('/students/{studentId}/certificates', [StudentRecordArtifactController::class, 'certificates'])->whereNumber('studentId');
        Route::post('/students/{studentId}/certificates', [StudentRecordArtifactController::class, 'issueCertificate'])->whereNumber('studentId');
        Route::patch('/students/{studentId}/certificates/{certificateId}/revoke', [StudentRecordArtifactController::class, 'revokeCertificate'])->whereNumber(['studentId', 'certificateId']);
        Route::get('/students/{studentId}/certificates/{certificateId}/download', [StudentRecordArtifactController::class, 'downloadCertificate'])->whereNumber(['studentId', 'certificateId']);
        Route::get('/students/{studentId}/audit-trail', [StudentRecordArtifactController::class, 'auditTrail'])->whereNumber('studentId');

        // Finance
        Route::get('/finance/fee-heads', [FinanceController::class, 'heads']);
        Route::get('/finance/structures', [FinanceController::class, 'structures']);
        Route::post('/finance/structures', [FinanceController::class, 'storeStructure']);
        Route::patch('/finance/structures/{id}', [FinanceController::class, 'updateStructure'])->whereNumber('id');
        Route::delete('/finance/structures/{id}', [FinanceController::class, 'destroyStructure'])->whereNumber('id');
        Route::get('/students/{id}/ledger', [FinanceController::class, 'ledger']);
        Route::post('/students/{id}/payments', [FinanceController::class, 'recordPayment'])->middleware('mfa.privileged');
        Route::post('/students/{id}/payments/batch', [FinanceController::class, 'recordBatchPayment'])->middleware('mfa.privileged');
        Route::get('/receipts', [FinanceController::class, 'receipts']);
        Route::get('/finance/refunds', [FinanceController::class, 'refunds']);
        Route::post('/finance/refunds/{refundId}/approve', [FinanceController::class, 'approveRefund'])->whereNumber('refundId')->middleware('mfa.privileged');
        Route::post('/finance/refunds/{refundId}/reject', [FinanceController::class, 'rejectRefund'])->whereNumber('refundId');
        Route::post('/finance/refunds/{refundId}/process', [FinanceController::class, 'processRefund'])->whereNumber('refundId')->middleware('mfa.privileged');

        // Finance: Accounting & General Ledger
        Route::get('/finance/accounts', [FinanceAccountingController::class, 'accounts']);
        Route::post('/finance/accounts', [FinanceAccountingController::class, 'storeAccount']);
        Route::patch('/finance/accounts/{id}', [FinanceAccountingController::class, 'updateAccount'])->whereNumber('id');
        Route::get('/finance/periods', [FinanceAccountingController::class, 'periods']);
        Route::post('/finance/periods', [FinanceAccountingController::class, 'storePeriod']);
        Route::post('/finance/periods/{id}/close', [FinanceAccountingController::class, 'closePeriod'])->whereNumber('id')->middleware('mfa.privileged');
        Route::post('/finance/periods/{id}/reopen', [FinanceAccountingController::class, 'reopenPeriod'])->whereNumber('id')->middleware('mfa.privileged');
        Route::get('/finance/journals', [FinanceAccountingController::class, 'journals']);
        Route::post('/finance/journals', [FinanceAccountingController::class, 'storeJournal']);
        Route::post('/finance/journals/{id}/post', [FinanceAccountingController::class, 'postJournal'])->whereNumber('id')->middleware('mfa.privileged');
        Route::post('/finance/journals/{id}/reverse', [FinanceAccountingController::class, 'reverseJournal'])->whereNumber('id')->middleware('mfa.privileged');
        Route::get('/finance/trial-balance', [FinanceAccountingController::class, 'trialBalance']);
        Route::get('/finance/financial-statements', [FinanceAccountingController::class, 'financialStatements']);
        Route::get('/finance/reconciliation', [FinanceAccountingController::class, 'reconciliation']);

        // Finance: Procurement, Inventory and GST operations
        Route::prefix('/finance')->controller(FinanceOperationsController::class)->group(function () {
            Route::get('/procurement/suppliers', 'suppliers');
            Route::post('/procurement/suppliers', 'storeSupplier');
            Route::get('/procurement/requisitions', 'requisitions');
            Route::post('/procurement/requisitions', 'storeRequisition');
            Route::post('/procurement/requisitions/{id}/approve', 'approveRequisition')->whereNumber('id')->middleware('mfa.privileged');
            Route::get('/procurement/purchase-orders', 'purchaseOrders');
            Route::post('/procurement/purchase-orders', 'storePurchaseOrder');
            Route::post('/procurement/purchase-orders/{id}/approve', 'approvePurchaseOrder')->whereNumber('id')->middleware('mfa.privileged');
            Route::post('/procurement/purchase-orders/{id}/receive', 'receiveGoods')->whereNumber('id')->middleware('mfa.privileged');

            Route::get('/inventory/items', 'items');
            Route::post('/inventory/items', 'storeItem');
            Route::get('/inventory/warehouses', 'warehouses');
            Route::post('/inventory/warehouses', 'storeWarehouse');
            Route::get('/inventory/stock', 'stock');
            Route::post('/inventory/stock/adjustments', 'stockAdjustment')->middleware('mfa.privileged');
            Route::post('/inventory/stock/issue', 'stockIssue')->middleware('mfa.privileged');
            Route::post('/inventory/stock/return', 'stockReturn')->middleware('mfa.privileged');
            Route::post('/inventory/stock/transfer', 'stockTransfer')->middleware('mfa.privileged');
            Route::get('/inventory/reorder-alerts', 'reorderAlerts');

            Route::get('/gst/documents', 'gstDocuments');
            Route::post('/gst/documents', 'storeGstDocument');
            Route::get('/gst/summary', 'gstSummary');
            Route::get('/gst/returns', 'gstReturns');
        });

        // Finance: Budget Management
        Route::get('/finance/budgets', [FinanceAccountingController::class, 'budgets']);
        Route::post('/finance/budgets', [FinanceAccountingController::class, 'storeBudget']);
        Route::post('/finance/budgets/{id}/submit', [FinanceAccountingController::class, 'submitBudget'])->whereNumber('id');
        Route::post('/finance/budgets/{id}/approve', [FinanceAccountingController::class, 'approveBudget'])->whereNumber('id')->middleware('mfa.privileged');
        Route::post('/finance/budgets/{id}/reject', [FinanceAccountingController::class, 'rejectBudget'])->whereNumber('id')->middleware('mfa.privileged');
        Route::post('/finance/budgets/{id}/revise', [FinanceAccountingController::class, 'reviseBudget'])->whereNumber('id');
        Route::get('/finance/budgets/variance', [FinanceAccountingController::class, 'budgetVariance']);

        // Attendance & Timetable
        Route::get('/timetable/programmes', [AttendanceController::class, 'programmeOptions']);
        Route::get('/timetable', [AttendanceController::class, 'index']);
        Route::get('/timetable/mine', [AttendanceController::class, 'mine']);
        Route::post('/timetable/entries', [AttendanceController::class, 'store']);
        Route::patch('/timetable/entries/{id}', [AttendanceController::class, 'update']);
        Route::delete('/timetable/entries/{id}', [AttendanceController::class, 'destroy']);
        Route::post('/attendance/sheets/open', [AttendanceController::class, 'openSheet']);
        Route::get('/attendance/sheets/{sheet}', [AttendanceController::class, 'showSheet']);
        Route::put('/attendance/sheets/{sheet}/records', [AttendanceController::class, 'saveSheet']);
        Route::delete('/attendance/sheets/{sheet}', [AttendanceController::class, 'destroySheet'])->whereNumber('sheet');
        Route::get('/attendance/summary', [AttendanceController::class, 'summary']);
        Route::get('/attendance/leave-applications', [StudentLeaveController::class, 'staffIndex']);
        Route::get('/attendance/leave-applications/{id}/document', [StudentLeaveController::class, 'downloadDocument'])->whereNumber('id');
        Route::patch('/attendance/leave-applications/{id}/decision', [StudentLeaveController::class, 'decide'])->whereNumber('id');

        // External Examiner Management
        Route::post('/external-people/invitations', [ExternalPersonPortalController::class, 'invite']);
        Route::get('/visiting-faculty', [VisitingFacultyController::class, 'index']);
        Route::post('/visiting-faculty', [VisitingFacultyController::class, 'store']);
        Route::patch('/visiting-faculty/{id}', [VisitingFacultyController::class, 'update'])->whereNumber('id');
        Route::delete('/visiting-faculty/{id}', [VisitingFacultyController::class, 'deactivate'])->whereNumber('id');

        // Visiting Faculty Categories
        Route::get('/visiting-faculty/categories', [VisitingFacultyController::class, 'categories']);
        Route::post('/visiting-faculty/categories', [VisitingFacultyController::class, 'storeCategory']);
        Route::patch('/visiting-faculty/categories/{id}', [VisitingFacultyController::class, 'updateCategory'])->whereNumber('id');
        Route::delete('/visiting-faculty/categories/{id}', [VisitingFacultyController::class, 'deleteCategory'])->whereNumber('id');

        // Visiting Faculty Appointments
        Route::get('/visiting-faculty/appointments', [VisitingFacultyController::class, 'appointments']);
        Route::post('/visiting-faculty/appointments', [VisitingFacultyController::class, 'storeAppointment']);
        Route::patch('/visiting-faculty/appointments/{id}', [VisitingFacultyController::class, 'updateAppointment'])->whereNumber('id');
        Route::post('/visiting-faculty/appointments/{id}/approve', [VisitingFacultyController::class, 'approveAppointment'])->whereNumber('id');
        Route::delete('/visiting-faculty/appointments/{id}', [VisitingFacultyController::class, 'deactivateAppointment'])->whereNumber('id');

        // Visiting Faculty Qualifications
        Route::get('/visiting-faculty/{personId}/qualifications', [VisitingFacultyController::class, 'qualifications'])->whereNumber('personId');
        Route::post('/visiting-faculty/{personId}/qualifications', [VisitingFacultyController::class, 'storeQualification'])->whereNumber('personId');
        Route::patch('/visiting-faculty/{personId}/qualifications/{qualificationId}', [VisitingFacultyController::class, 'updateQualification'])->whereNumber('personId')->whereNumber('qualificationId');
        Route::delete('/visiting-faculty/{personId}/qualifications/{qualificationId}', [VisitingFacultyController::class, 'deleteQualification'])->whereNumber('personId')->whereNumber('qualificationId');

        // Visiting Faculty Documents
        Route::get('/visiting-faculty/{personId}/documents', [VisitingFacultyController::class, 'documents'])->whereNumber('personId');
        Route::post('/visiting-faculty/documents', [VisitingFacultyController::class, 'uploadDocument']);
        Route::patch('/visiting-faculty/documents/{id}/verify', [VisitingFacultyController::class, 'verifyDocument'])->whereNumber('id');
        Route::get('/visiting-faculty/documents/{id}/download', [VisitingFacultyController::class, 'downloadDocument'])->whereNumber('id');

        // Visiting Faculty Subject Allocations
        Route::get('/visiting-faculty/appointments/{appointmentId}/subject-allocations', [VisitingFacultySubjectAllocationController::class, 'list'])->whereNumber('appointmentId');
        Route::post('/visiting-faculty/appointments/{appointmentId}/subject-allocations', [VisitingFacultySubjectAllocationController::class, 'store'])->whereNumber('appointmentId');
        Route::patch('/visiting-faculty/appointments/{appointmentId}/subject-allocations/{allocationId}', [VisitingFacultySubjectAllocationController::class, 'update'])->whereNumber('appointmentId')->whereNumber('allocationId');
        Route::delete('/visiting-faculty/appointments/{appointmentId}/subject-allocations/{allocationId}', [VisitingFacultySubjectAllocationController::class, 'destroy'])->whereNumber('appointmentId')->whereNumber('allocationId');

        // Visiting Faculty Workload
        Route::get('/visiting-faculty/appointments/{appointmentId}/workload', [VisitingFacultyWorkloadController::class, 'list'])->whereNumber('appointmentId');
        Route::post('/visiting-faculty/appointments/{appointmentId}/workload', [VisitingFacultyWorkloadController::class, 'store'])->whereNumber('appointmentId');
        Route::patch('/visiting-faculty/appointments/{appointmentId}/workload/{workloadId}', [VisitingFacultyWorkloadController::class, 'update'])->whereNumber('appointmentId')->whereNumber('workloadId');
        Route::delete('/visiting-faculty/appointments/{appointmentId}/workload/{workloadId}', [VisitingFacultyWorkloadController::class, 'destroy'])->whereNumber('appointmentId')->whereNumber('workloadId');

        // Visiting Faculty Attendance
        Route::get('/visiting-faculty/appointments/{appointmentId}/attendance', [VisitingFacultyAttendanceController::class, 'list'])->whereNumber('appointmentId');
        Route::post('/visiting-faculty/appointments/{appointmentId}/attendance', [VisitingFacultyAttendanceController::class, 'store'])->whereNumber('appointmentId');
        Route::patch('/visiting-faculty/appointments/{appointmentId}/attendance/{attendanceId}', [VisitingFacultyAttendanceController::class, 'update'])->whereNumber('appointmentId')->whereNumber('attendanceId');
        Route::delete('/visiting-faculty/appointments/{appointmentId}/attendance/{attendanceId}', [VisitingFacultyAttendanceController::class, 'destroy'])->whereNumber('appointmentId')->whereNumber('attendanceId');

        // Visiting Faculty Claims
        Route::get('/visiting-faculty/claims', [VisitingFacultyClaimController::class, 'index']);
        Route::post('/visiting-faculty/claims', [VisitingFacultyClaimController::class, 'store']);
        Route::get('/visiting-faculty/claims/{id}', [VisitingFacultyClaimController::class, 'show'])->whereNumber('id');
        Route::post('/visiting-faculty/claims/{id}/submit', [VisitingFacultyClaimController::class, 'submit'])->whereNumber('id');
        Route::post('/visiting-faculty/claims/{id}/verify', [VisitingFacultyClaimController::class, 'verify'])->whereNumber('id');
        Route::post('/visiting-faculty/claims/{id}/approve', [VisitingFacultyClaimController::class, 'approve'])->whereNumber('id');
        Route::post('/visiting-faculty/claims/{id}/lines', [VisitingFacultyClaimController::class, 'storeLine'])->whereNumber('id');

        // Visiting Faculty Rate Settings
        Route::get('/visiting-faculty/rate-settings', [VisitingFacultyRateSettingController::class, 'index']);
        Route::post('/visiting-faculty/rate-settings', [VisitingFacultyRateSettingController::class, 'store']);
        Route::patch('/visiting-faculty/rate-settings/{id}', [VisitingFacultyRateSettingController::class, 'update'])->whereNumber('id');
        Route::delete('/visiting-faculty/rate-settings/{id}', [VisitingFacultyRateSettingController::class, 'destroy'])->whereNumber('id');
        Route::get('/external-examiners', [ExternalExaminerController::class, 'index']);
        Route::post('/external-examiners', [ExternalExaminerController::class, 'storeExaminer']);
        Route::patch('/external-examiners/{id}', [ExternalExaminerController::class, 'updateExaminer'])->whereNumber('id');
        Route::delete('/external-examiners/{id}', [ExternalExaminerController::class, 'deactivateExaminer'])->whereNumber('id');
        Route::post('/external-examiner-assignments', [ExternalExaminerController::class, 'storeAssignment']);
        Route::patch('/external-examiner-assignments/{id}', [ExternalExaminerController::class, 'updateAssignment'])->whereNumber('id');
        Route::post('/external-examiner-assignments/{id}/respond', [ExternalExaminerController::class, 'respond'])->whereNumber('id');
        Route::post('/external-examiner-assignments/{id}/{action}', [ExternalExaminerController::class, 'transition'])->whereNumber('id')->whereIn('action', ['invite','approve','complete','cancel','submit-claim']);
        Route::patch('/external-examiner-assignments/{id}/claim', [ExternalExaminerController::class, 'updateClaim'])->whereNumber('id');
        Route::get('/external-examiner-form-templates', [ExternalExaminerWorkflowController::class, 'templates']);
        Route::get('/external-examiner-form-submissions', [ExternalExaminerWorkflowController::class, 'allSubmissions']);
        Route::post('/external-examiner-form-templates', [ExternalExaminerWorkflowController::class, 'saveTemplate']);
        Route::get('/external-examiner-assignments/{id}/documents', [ExternalExaminerWorkflowController::class, 'documents'])->whereNumber('id');
        Route::patch('/external-examiner-documents/{id}/review', [ExternalExaminerWorkflowController::class, 'reviewDocument'])->whereNumber('id');
        Route::get('/external-examiner-assignments/{id}/submissions', [ExternalExaminerWorkflowController::class, 'submissions'])->whereNumber('id');
        Route::patch('/external-examiner-form-submissions/{id}/review', [ExternalExaminerWorkflowController::class, 'reviewSubmission'])->whereNumber('id');
        Route::post('/external-examiner-form-submissions/{id}/finance-handoff', [ExternalExaminerWorkflowController::class, 'handoffClaimToFinance'])->whereNumber('id');
        Route::get('/finance/external-examiner-handoffs', [ExternalExaminerWorkflowController::class, 'financeHandoffs']);
        Route::patch('/finance/external-examiner-handoffs/{id}', [ExternalExaminerWorkflowController::class, 'updateFinanceHandoff'])->whereNumber('id');
        Route::get('/external-examiner-operations-report', [ExternalExaminerWorkflowController::class, 'operationsReport']);
        Route::get('/external-examiner-assignments/{id}/audit-trail', [ExternalExaminerWorkflowController::class, 'auditTrail'])->whereNumber('id');
        Route::post('/external-examiner-assignments/{id}/signoff', [ExternalExaminerWorkflowController::class, 'signoff'])->whereNumber('id');
        Route::get('/external-examiner-submissions/{id}/print-record', [ExternalExaminerWorkflowController::class, 'printableRecord'])->whereNumber('id');
        Route::get('/external-examiner-rate-settings', [ExternalExaminerWorkflowController::class, 'rateSettings']);
        Route::post('/external-examiner-rate-settings', [ExternalExaminerWorkflowController::class, 'saveRateSetting']);
        Route::post('/external-examiner-assignments/{id}/joint-confirmation', [ExternalExaminerWorkflowController::class, 'staffConfirmJointVerification'])->whereNumber('id');
        Route::get('/external-examiner-workspace', [ExternalExaminerWorkflowController::class, 'assignmentWorkspace']);
        Route::post('/external-examiner-workspace/assignments/{id}/respond', [ExternalExaminerWorkflowController::class, 'respond'])->whereNumber('id');
        Route::post('/external-examiner-workspace/assignments/{id}/forms', [ExternalExaminerWorkflowController::class, 'submitForm'])->whereNumber('id');
        Route::post('/external-examiner-workspace/assignments/{id}/documents', [ExternalExaminerWorkflowController::class, 'uploadDocument'])->whereNumber('id');
        Route::post('/external-examiner-workspace/assignments/{id}/confirm', [ExternalExaminerWorkflowController::class, 'confirmJointVerification'])->whereNumber('id');

        // Examinations
        Route::get('/examinations/reference-data', [ExaminationController::class, 'referenceData']);
        Route::get('/examinations', [ExaminationController::class, 'index']);
        Route::post('/examinations', [ExaminationController::class, 'store']);
        Route::get('/examinations/{id}', [ExaminationController::class, 'show'])->whereNumber('id');
        Route::patch('/examinations/{id}', [ExaminationController::class, 'update'])->whereNumber('id');
        Route::delete('/examinations/{id}', [ExaminationController::class, 'destroy'])->whereNumber('id');
        Route::post('/examinations/{id}/subjects', [ExaminationController::class, 'storeSubject'])->whereNumber('id');
        Route::patch('/examinations/{id}/subjects/{subjectEntryId}', [ExaminationController::class, 'updateSubject'])->whereNumber('id');
        Route::delete('/examinations/{id}/subjects/{subjectEntryId}', [ExaminationController::class, 'destroySubject'])->whereNumber('id');
        Route::get('/examinations/{id}/marks', [ExaminationController::class, 'marksGrid'])->whereNumber('id');
        Route::put('/examinations/{id}/marks', [ExaminationController::class, 'saveMarks'])->whereNumber('id')->middleware('mfa.privileged');
        Route::get('/examinations/{id}/results', [ExaminationController::class, 'results'])->whereNumber('id');
        Route::post('/examinations/{id}/publish', [ExaminationController::class, 'publish'])->whereNumber('id')->middleware('mfa.privileged');
        Route::post('/examinations/{id}/subjects/{subjectEntryId}/invigilations', [ExaminationController::class, 'assignInvigilator'])->whereNumber('id');
        Route::delete('/examinations/{id}/invigilations/{invigilationId}', [ExaminationController::class, 'removeInvigilator'])->whereNumber('id');
        Route::get('/examinations/invigilation/mine', [ExaminationController::class, 'myInvigilations']);
        // Revaluation management
        Route::get('/examinations/revaluations', [ExaminationController::class, 'listRevaluations']);
        Route::post('/examinations/revaluations', [ExaminationController::class, 'storeRevaluation']);
        Route::patch('/examinations/revaluations/{id}/status', [ExaminationController::class, 'updateRevaluationStatus'])
            ->whereNumber('id');

        // Hall ticket
        Route::get('/examinations/{examId}/hall-ticket', [ExaminationController::class, 'hallTicket'])
            ->whereNumber('examId');

        // Examination duty management (F5)
        Route::get('/examinations/duty-roles', [ExamDutyController::class, 'roles']);
        Route::post('/examinations/duty-roles', [ExamDutyController::class, 'storeRole']);
        Route::patch('/examinations/duty-roles/{id}', [ExamDutyController::class, 'updateRole'])->whereNumber('id');

        Route::get('/examinations/duties/mine', [ExamDutyController::class, 'myDuties']);
        Route::get('/examinations/{examId}/duty-roster', [ExamDutyController::class, 'roster'])->whereNumber('examId');
        Route::post('/examinations/{examId}/duty-roster/submit', [ExamDutyController::class, 'submitRoster'])->whereNumber('examId');
        Route::post('/examinations/{examId}/duty-roster/approve', [ExamDutyController::class, 'approveRoster'])->whereNumber('examId');
        Route::post('/examinations/{examId}/duty-roster/reject', [ExamDutyController::class, 'rejectRoster'])->whereNumber('examId');
        Route::post('/examinations/{examId}/duty-roster/publish', [ExamDutyController::class, 'publishRoster'])->whereNumber('examId');
        Route::post('/examinations/{examId}/duty-roster/new-version', [ExamDutyController::class, 'createRosterVersion'])->whereNumber('examId');
        Route::get('/examinations/{examId}/duty-roster/history', [ExamDutyController::class, 'rosterHistory'])->whereNumber('examId');
        Route::get('/examinations/{examId}/duty-roster/print', [ExamDutyController::class, 'printPayload'])->whereNumber('examId');
        Route::post('/examinations/{examId}/duty-roster/auto-assign', [ExamDutyController::class, 'autoAssign'])->whereNumber('examId');

        Route::get('/examinations/{examId}/duty-availability', [ExamDutyController::class, 'listAvailability'])->whereNumber('examId');
        Route::post('/examinations/{examId}/duty-availability', [ExamDutyController::class, 'storeAvailability'])->whereNumber('examId');

        Route::post('/examinations/{examId}/duty-assignments', [ExamDutyController::class, 'storeAssignment'])->whereNumber('examId');
        Route::patch('/examinations/{examId}/duty-assignments/{id}', [ExamDutyController::class, 'updateAssignment'])->whereNumber('examId')->whereNumber('id');
        Route::post('/examinations/{examId}/duty-assignments/{id}/respond', [ExamDutyController::class, 'respondToAssignment'])->whereNumber('examId')->whereNumber('id');
        Route::delete('/examinations/{examId}/duty-assignments/{id}', [ExamDutyController::class, 'destroyAssignment'])->whereNumber('examId')->whereNumber('id');

        // F5.3-F: Examination duty swaps
        Route::post(
            '/examinations/{examId}/duty-swaps',
            [ExamDutySwapController::class, 'initiate']
        )->whereNumber('examId');

        Route::get(
            '/examinations/{examId}/duty-swaps',
            [ExamDutySwapController::class, 'index']
        )->whereNumber('examId');

        Route::get(
            '/examinations/{examId}/duty-swaps/{swapId}',
            [ExamDutySwapController::class, 'show']
        )->whereNumber('examId')->whereNumber('swapId');

        Route::post(
            '/examinations/{examId}/duty-swaps/{swapId}/respond',
            [ExamDutySwapController::class, 'respond']
        )->whereNumber('examId')->whereNumber('swapId');

        Route::post(
            '/examinations/{examId}/duty-swaps/{swapId}/approve',
            [ExamDutySwapController::class, 'approve']
        )->whereNumber('examId')->whereNumber('swapId')
            ->middleware('mfa.privileged');

        Route::post(
            '/examinations/{examId}/duty-swaps/{swapId}/reject',
            [ExamDutySwapController::class, 'reject']
        )->whereNumber('examId')->whereNumber('swapId')
            ->middleware('mfa.privileged');

        Route::post(
            '/examinations/{examId}/duty-swaps/{swapId}/withdraw',
            [ExamDutySwapController::class, 'withdraw']
        )->whereNumber('examId')->whereNumber('swapId');

        // Examination infrastructure & ordinances (F4)
        Route::get('/examinations/ordinances', [OrdinanceController::class, 'index']);
        Route::post('/examinations/ordinances', [OrdinanceController::class, 'store']);
        Route::patch('/examinations/ordinances/{id}', [OrdinanceController::class, 'update'])->whereNumber('id');
        Route::post('/examinations/ordinances/{id}/set-default', [OrdinanceController::class, 'setDefault'])->whereNumber('id');
        Route::delete('/examinations/ordinances/{id}', [OrdinanceController::class, 'archive'])->whereNumber('id');

        Route::get('/examinations/schemes', [AssessmentSchemeController::class, 'index']);
        Route::post('/examinations/schemes', [AssessmentSchemeController::class, 'store']);
        Route::patch('/examinations/schemes/{id}', [AssessmentSchemeController::class, 'update'])->whereNumber('id');
        Route::delete('/examinations/schemes/{id}', [AssessmentSchemeController::class, 'destroy'])->whereNumber('id');

        Route::get('/examinations/exam-sessions', [ExamInfrastructureController::class, 'listSessions']);
        Route::post('/examinations/exam-sessions', [ExamInfrastructureController::class, 'storeSession']);
        Route::patch('/examinations/exam-sessions/{id}', [ExamInfrastructureController::class, 'updateSession'])->whereNumber('id');
        Route::get('/examinations/centres', [ExamInfrastructureController::class, 'listCentres']);
        Route::post('/examinations/centres', [ExamInfrastructureController::class, 'storeCentre']);
        Route::patch('/examinations/centres/{id}', [ExamInfrastructureController::class, 'updateCentre'])->whereNumber('id');
        Route::get('/examinations/centres/{id}/rooms', [ExamInfrastructureController::class, 'listRooms'])->whereNumber('id');
        Route::post('/examinations/rooms', [ExamInfrastructureController::class, 'storeRoom']);
        Route::patch('/examinations/rooms/{id}', [ExamInfrastructureController::class, 'updateRoom'])->whereNumber('id');
        Route::get('/examinations/exam-kinds', [ExamInfrastructureController::class, 'listKinds']);
        Route::post('/examinations/exam-kinds', [ExamInfrastructureController::class, 'storeKind']);
        Route::patch('/examinations/exam-kinds/{id}', [ExamInfrastructureController::class, 'updateKind'])->whereNumber('id');

        Route::patch('/examinations/{id}/subjects/{entryId}/schedule', [ExamSchedulingController::class, 'assignSchedule'])
            ->whereNumber('id')->whereNumber('entryId');
        Route::post('/examinations/{id}/conflicts/check', [ExamSchedulingController::class, 'conflicts'])->whereNumber('id');
        Route::post('/examinations/{id}/eligibility/compute', [ExamSchedulingController::class, 'computeEligibility'])->whereNumber('id');
        Route::get('/examinations/{id}/eligibility', [ExamSchedulingController::class, 'eligibilityReport'])->whereNumber('id');
        Route::post('/examinations/eligibility/override', [ExamSchedulingController::class, 'overrideEligibility'])
            ->middleware('mfa.privileged');

        // Security & audit integrity
        Route::get('/security/audit/verify', [SecurityAuditController::class, 'verify']);
        Route::get('/security/alerts', [SecurityAlertController::class, 'index']);
        Route::patch('/security/alerts/{id}/ack', [SecurityAlertController::class, 'acknowledge'])->whereNumber('id');

        // Credentials (institution-authenticated)
        Route::get('/credentials', [CredentialController::class, 'index']);
        Route::post('/examinations/{id}/credentials/issue', [CredentialController::class, 'issueMarksheets'])->whereNumber('id');
        Route::patch('/credentials/{id}/revoke', [CredentialController::class, 'revoke'])->whereNumber('id');

        // Question bank & paper setting
        Route::get('/question-bank', [QuestionBankController::class, 'index']);
        Route::post('/question-bank', [QuestionBankController::class, 'store']);
        Route::get('/question-bank/{id}', [QuestionBankController::class, 'show'])->whereNumber('id');
        Route::patch('/question-bank/{id}', [QuestionBankController::class, 'update'])->whereNumber('id');
        Route::delete('/question-bank/{id}', [QuestionBankController::class, 'destroy'])->whereNumber('id');
        Route::get('/question-bank/papers', [QuestionBankController::class, 'papers']);
        Route::post('/question-bank/papers', [QuestionBankController::class, 'storePaper']);
        Route::post('/question-bank/papers/generate', [QuestionBankController::class, 'generatePaper']);
        Route::get('/question-bank/papers/{id}', [QuestionBankController::class, 'showPaper'])->whereNumber('id');
        Route::patch('/question-bank/papers/{id}', [QuestionBankController::class, 'updatePaper'])->whereNumber('id');
        Route::delete('/question-bank/papers/{id}', [QuestionBankController::class, 'destroyPaper'])->whereNumber('id');
        Route::post('/question-bank/papers/{id}/sections', [QuestionBankController::class, 'addPaperSection'])->whereNumber('id');
        Route::delete('/question-bank/papers/{id}/sections/{sectionId}', [QuestionBankController::class, 'removePaperSection'])->whereNumber('id');
        Route::post('/question-bank/papers/{id}/items', [QuestionBankController::class, 'addPaperItem'])->whereNumber('id');
        Route::delete('/question-bank/papers/{id}/items/{itemId}', [QuestionBankController::class, 'removePaperItem'])->whereNumber('id');
        Route::get('/question-bank/papers/{id}/print', [QuestionBankController::class, 'printPaper'])->whereNumber('id');

        // Question paper templates & approval workflow (Phase B)
        Route::get('/question-paper-templates', [QuestionPaperTemplateController::class, 'index']);
        Route::post('/question-paper-templates', [QuestionPaperTemplateController::class, 'store']);
        Route::patch('/question-paper-templates/{id}', [QuestionPaperTemplateController::class, 'update'])->whereNumber('id');
        Route::delete('/question-paper-templates/{id}', [QuestionPaperTemplateController::class, 'destroy'])->whereNumber('id');
        Route::post('/question-bank/papers/{id}/submit', [QuestionPaperApprovalController::class, 'submit'])->whereNumber('id');
        Route::post('/question-bank/papers/{id}/check', [QuestionPaperApprovalController::class, 'check'])->whereNumber('id');
        Route::post('/question-bank/papers/{id}/approve', [QuestionPaperApprovalController::class, 'approve'])->whereNumber('id');
        Route::post('/question-bank/papers/{id}/ratify', [QuestionPaperApprovalController::class, 'ratify'])->whereNumber('id')->middleware('mfa.privileged');
        Route::post('/question-bank/papers/{id}/reject', [QuestionPaperApprovalController::class, 'reject'])->whereNumber('id');

        // Notification templates & delivery monitoring (admin, institution-scoped)
        Route::get('/notifications/templates', [NotificationTemplateController::class, 'index']);
        Route::post('/notifications/templates', [NotificationTemplateController::class, 'store']);
        Route::match(['put', 'patch'], '/notifications/templates/{id}', [NotificationTemplateController::class, 'update'])->whereNumber('id');
        Route::delete('/notifications/templates/{id}', [NotificationTemplateController::class, 'destroy']);

        Route::get('/notifications/deliveries', [NotificationDeliveryController::class, 'index']);
        Route::post('/notifications/deliveries/{id}/retry', [NotificationDeliveryController::class, 'retry'])->whereNumber('id');
    });
});
