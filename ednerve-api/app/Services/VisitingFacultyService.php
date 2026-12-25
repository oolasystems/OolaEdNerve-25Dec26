<?php

namespace App\Services;

use App\Models\VisitingFacultyCategory;
use App\Models\VisitingFacultyAppointment;
use App\Models\VisitingFacultyQualification;
use App\Models\VisitingFacultyDocument;
use App\Models\VisitingFacultySubjectAllocation;
use App\Models\VisitingFacultyWorkload;
use App\Models\VisitingFacultyAttendance;
use App\Models\VisitingFacultyClaim;
use App\Models\VisitingFacultyClaimLine;
use App\Models\VisitingFacultyRateSetting;
use App\Models\ExternalPersonProfile;
use App\Models\User;
use App\Models\File;
use App\Services\FileStorageService;
use App\Services\AuditService;
use App\Services\NotificationService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;
use Illuminate\Validation\Rule;

class VisitingFacultyService
{
    public function __construct(
        protected FileStorageService $fileStorage,
        protected AuditService $audit,
        protected NotificationService $notification,
    ) {}

    /* =========================================================
       CATEGORIES
       ========================================================= */

    public function listCategories(Request $request): array
    {
        $iid = (int) $request->user()->institution_id;
        return VisitingFacultyCategory::where('institution_id', $iid)
            ->orderBy('category_code')->get()->all();
    }

    public function createCategory(Request $request): VisitingFacultyCategory
    {
        $iid = (int) $request->user()->institution_id;
        $data = $request->validate([
            'category_code' => ['required', 'string', 'max:40', Rule::unique('visiting_faculty_categories', 'category_code')->where('institution_id', $iid)],
            'name' => 'required|string|max:100',
            'description' => 'nullable|string',
            'base_honorarium_rate' => 'sometimes|numeric|min:0',
            'ta_rate' => 'sometimes|numeric|min:0',
            'da_rate' => 'sometimes|numeric|min:0',
            'other_expense_rate' => 'sometimes|numeric|min:0',
            'max_hours_per_week' => 'sometimes|integer|min:1|max:60',
            'max_hours_per_semester' => 'sometimes|integer|min:1|max:1000',
            'is_active' => 'sometimes|boolean',
        ]);
        $category = VisitingFacultyCategory::create(array_merge($data, ['institution_id' => $iid]));
        app(AuditService::class)->record($request, 'visiting_faculty.category.created', 'visiting_faculty_categories', $category, null, ['category_code' => $category->category_code, 'name' => $category->name], 'Visiting faculty category created.', $iid);
        return $category;
    }

    public function updateCategory(Request $request, int $id): VisitingFacultyCategory
    {
        $iid = (int) $request->user()->institution_id;
        $category = VisitingFacultyCategory::where('institution_id', $iid)->findOrFail($id);
        $data = $request->validate([
            'name' => 'sometimes|string|max:100',
            'description' => 'sometimes|nullable|string',
            'base_honorarium_rate' => 'sometimes|numeric|min:0',
            'ta_rate' => 'sometimes|numeric|min:0',
            'da_rate' => 'sometimes|numeric|min:0',
            'other_expense_rate' => 'sometimes|numeric|min:0',
            'max_hours_per_week' => 'sometimes|integer|min:1|max:60',
            'max_hours_per_semester' => 'sometimes|integer|min:1|max:1000',
            'is_active' => 'sometimes|boolean',
        ]);
        $old = $category->only(['base_honorarium_rate', 'ta_rate', 'da_rate', 'other_expense_rate', 'max_hours_per_week', 'max_hours_per_semester', 'is_active']);
        $category->update($data);
        app(AuditService::class)->record($request, 'visiting_faculty.category.updated', 'visiting_faculty_categories', $category, $old, $data, 'Visiting faculty category updated.', $iid);
        return $category;
    }

    public function deleteCategory(Request $request, int $id): void
    {
        $iid = (int) $request->user()->institution_id;
        $category = VisitingFacultyCategory::where('institution_id', $iid)->findOrFail($id);
        $old = $category->only(['category_code', 'name']);
        $category->delete();
        app(AuditService::class)->record($request, 'visiting_faculty.category.deleted', 'visiting_faculty_categories', null, $old, null, 'Visiting faculty category deleted.', $iid);
    }

    /* =========================================================
       APPOINTMENTS
       ========================================================= */

    public function listAppointments(Request $request): array
    {
        $iid = (int) $request->user()->institution_id;
        $query = VisitingFacultyAppointment::where('institution_id', $iid)
            ->with(['externalPerson', 'category', 'academicUnit', 'nominator', 'approver']);
        if ($request->filled('status')) {
            $query->where('status', $request->status);
        }
        if ($request->filled('category_id')) {
            $query->where('visiting_faculty_category_id', $request->category_id);
        }
        return $query->orderBy('created_at', 'desc')->get()->all();
    }

    public function createAppointment(Request $request): VisitingFacultyAppointment
    {
        $iid = (int) $request->user()->institution_id;
        $data = $request->validate([
            'external_person_id' => 'required|exists:external_person_profiles,id',
            'visiting_faculty_category_id' => 'required|exists:visiting_faculty_categories,id',
            'academic_unit_id' => 'sometimes|nullable|exists:academic_units,id',
            'appointment_type' => 'sometimes|string|max:40',
            'department' => 'required|string|max:100',
            'designation' => 'required|string|max:100',
            'start_date' => 'required|date',
            'end_date' => 'sometimes|nullable|date|after:start_date',
            'contract_validity_from' => 'required|date',
            'contract_validity_to' => 'sometimes|nullable|date|after_or_equal:contract_validity_from',
            'approved_hours_per_week' => 'sometimes|integer|min:1|max:60',
            'monthly_honorarium' => 'sometimes|numeric|min:0',
            'status' => 'sometimes|string|max:40',
            'notes' => 'sometimes|nullable|string',
        ]);
        $appointment = VisitingFacultyAppointment::create(array_merge($data, [
            'institution_id' => $iid,
            'nominated_by' => $request->user()->id,
            'status' => $data['status'] ?? 'pending',
        ]));
        app(AuditService::class)->record($request, 'visiting_faculty.appointment.created', 'visiting_faculty_appointments', $appointment, null, ['external_person_id' => $appointment->external_person_id, 'department' => $appointment->department], 'Visiting faculty appointment created.', $iid);

        // Notify institution admins of new appointment awaiting approval
        app(NotificationService::class)->sendToInstitutionPermissionHolders(
            $iid,
            'visiting_faculty.manage',
            'visiting_faculty.appointment_created',
            ['appointment_id' => $appointment->id, 'department' => $appointment->department, 'designation' => $appointment->designation],
            ['message' => 'New visiting faculty appointment awaiting approval.']
        );

        return $appointment;
    }

    public function approveAppointment(Request $request, int $id): VisitingFacultyAppointment
    {
        $iid = (int) $request->user()->institution_id;
        $appointment = VisitingFacultyAppointment::where('institution_id', $iid)->findOrFail($id);
        $old = $appointment->only(['status']);
        $appointment->update(['status' => 'approved', 'approved_by' => $request->user()->id]);
        app(AuditService::class)->record($request, 'visiting_faculty.appointment.approved', 'visiting_faculty_appointments', $appointment, $old, ['status' => 'approved'], 'Visiting faculty appointment approved.', $iid);
        return $appointment;
    }

    public function deactivateAppointment(Request $request, int $id): VisitingFacultyAppointment
    {
        $iid = (int) $request->user()->institution_id;
        $appointment = VisitingFacultyAppointment::where('institution_id', $iid)->findOrFail($id);
        $old = $appointment->only(['status']);
        $appointment->update(['status' => 'terminated']);
        app(AuditService::class)->record($request, 'visiting_faculty.appointment.deactivated', 'visiting_faculty_appointments', $appointment, $old, ['status' => 'terminated'], 'Visiting faculty appointment deactivated.', $iid);
        return $appointment;
    }

    /* =========================================================
       QUALIFICATIONS
       ========================================================= */

    public function listQualifications(Request $request, int $personId): array
    {
        $iid = (int) $request->user()->institution_id;
        return VisitingFacultyQualification::where('institution_id', $iid)
            ->where('external_person_id', $personId)
            ->orderBy('is_primary', 'desc')
            ->orderBy('year_of_completion', 'desc')
            ->get()->all();
    }

    public function addQualification(Request $request, int $personId): VisitingFacultyQualification
    {
        $iid = (int) $request->user()->institution_id;
        $person = ExternalPersonProfile::where('institution_id', $iid)->findOrFail($personId);
        $data = $request->validate([
            'qualification_type' => 'required|string|max:60',
            'qualification_name' => 'required|string|max:100',
            'institution_name' => 'required|string|max:100',
            'field_of_study' => 'sometimes|nullable|string|max:100',
            'year_of_completion' => 'sometimes|nullable|date',
            'grade_or_division' => 'sometimes|nullable|string|max:40',
            'details' => 'sometimes|nullable|string',
            'is_primary' => 'sometimes|boolean',
        ]);
        $qualification = VisitingFacultyQualification::create(array_merge($data, [
            'institution_id' => $iid,
            'external_person_id' => $personId,
        ]));
        app(AuditService::class)->record($request, 'visiting_faculty.qualification.added', 'visiting_faculty_qualifications', $qualification, null, ['qualification_name' => $qualification->qualification_name], 'Qualification added to visiting faculty profile.', $iid);
        return $qualification;
    }

    public function updateQualification(Request $request, int $personId, int $qualificationId): VisitingFacultyQualification
    {
        $iid = (int) $request->user()->institution_id;
        $qualification = VisitingFacultyQualification::where('institution_id', $iid)
            ->where('id', $qualificationId)
            ->where('external_person_id', $personId)
            ->firstOrFail();
        $data = $request->validate([
            'qualification_type' => 'sometimes|string|max:60',
            'qualification_name' => 'sometimes|string|max:100',
            'institution_name' => 'sometimes|string|max:100',
            'field_of_study' => 'sometimes|nullable|string|max:100',
            'year_of_completion' => 'sometimes|nullable|date',
            'grade_or_division' => 'sometimes|nullable|string|max:40',
            'details' => 'sometimes|nullable|string',
            'is_primary' => 'sometimes|boolean',
        ]);
        $qualification->update($data);
        app(AuditService::class)->record($request, 'visiting_faculty.qualification.updated', 'visiting_faculty_qualifications', $qualification, null, $data, 'Qualification updated.', $iid);
        return $qualification;
    }

    public function removeQualification(Request $request, int $personId, int $qualificationId): void
    {
        $iid = (int) $request->user()->institution_id;
        $qualification = VisitingFacultyQualification::where('institution_id', $iid)
            ->where('id', $qualificationId)
            ->where('external_person_id', $personId)
            ->firstOrFail();
        $old = $qualification->only(['qualification_name']);
        $qualification->delete();
        app(AuditService::class)->record($request, 'visiting_faculty.qualification.deleted', 'visiting_faculty_qualifications', null, $old, null, 'Qualification removed.', $iid);
    }

    /* =========================================================
       DOCUMENTS
       ========================================================= */

    public function uploadDocument(Request $request): VisitingFacultyDocument
    {
        $iid = (int) $request->user()->institution_id;
        $data = $request->validate([
            'external_person_id' => 'required|exists:external_person_profiles,id',
            'appointment_id' => 'sometimes|nullable|exists:visiting_faculty_appointments,id',
            'document_type' => 'required|string|max:60',
            'file' => 'required|file|max:10240',
        ]);
        $person = ExternalPersonProfile::where('institution_id', $iid)->where('external_person_profiles.id', $data['external_person_id'])->firstOrFail();

        $stored = $this->fileStorage->upload(
            $request->file('file'),
            'visiting_faculty_document',
            $request->user()->id,
            $iid,
            ['document_type' => $data['document_type'], 'external_person_id' => $data['external_person_id']]
        );

        $document = VisitingFacultyDocument::create([
            'institution_id' => $iid,
            'external_person_id' => $data['external_person_id'],
            'appointment_id' => $data['appointment_id'] ?? null,
            'document_type' => $data['document_type'],
            'original_name' => $stored->name,
            'storage_path' => $stored->path,
            'mime_type' => $stored->mime_type,
            'size_bytes' => $stored->size_bytes,
            'checksum_sha256' => $stored->checksum_sha256,
            'status' => 'uploaded',
        ]);
        app(AuditService::class)->record($request, 'visiting_faculty.document.uploaded', 'visiting_faculty_documents', $document, null, ['document_type' => $document->document_type, 'original_name' => $document->original_name], 'Document uploaded for visiting faculty.', $iid);
        return $document;
    }

    public function listDocuments(Request $request, int $personId): array
    {
        $iid = (int) $request->user()->institution_id;
        return VisitingFacultyDocument::where('institution_id', $iid)
            ->where('external_person_id', $personId)
            ->orderBy('created_at', 'desc')->get()->all();
    }

    public function verifyDocument(Request $request, int $id): VisitingFacultyDocument
    {
        $iid = (int) $request->user()->institution_id;
        $document = VisitingFacultyDocument::where('institution_id', $iid)->findOrFail($id);
        $data = $request->validate([
            'status' => 'required|in:verified,rejected',
            'verification_note' => 'sometimes|nullable|string',
        ]);
        $old = $document->only(['status']);
        $document->update([
            'status' => $data['status'],
            'verified_by' => $request->user()->id,
            'verification_note' => $data['verification_note'] ?? null,
        ]);
        app(AuditService::class)->record($request, 'visiting_faculty.document.verified', 'visiting_faculty_documents', $document, $old, ['status' => $data['status']], 'Document verified for visiting faculty.', $iid);
        return $document;
    }

    public function downloadDocument(Request $request, int $id)
    {
        $iid = (int) $request->user()->institution_id;
        $document = VisitingFacultyDocument::where('institution_id', $iid)->findOrFail($id);
        return $this->fileStorage->download($document->id, $request->user());
    }

    /* =========================================================
       SUBJECT ALLOCATIONS
       ========================================================= */

    public function listSubjectAllocations(Request $request, int $appointmentId): array
    {
        $iid = (int) $request->user()->institution_id;
        return VisitingFacultySubjectAllocation::where('institution_id', $iid)
            ->where('appointment_id', $appointmentId)
            ->with('subject')->get()->all();
    }

    public function createSubjectAllocation(Request $request, int $appointmentId): VisitingFacultySubjectAllocation
    {
        $iid = (int) $request->user()->institution_id;
        $appointment = VisitingFacultyAppointment::where('institution_id', $iid)->findOrFail($appointmentId);
        $data = $request->validate([
            'subject_id' => 'required|exists:subjects,id',
            'academic_session_id' => 'sometimes|nullable|exists:academic_sessions,id',
            'academic_section_id' => 'sometimes|nullable|exists:academic_sections,id',
            'lecture_hours_per_week' => 'sometimes|integer|min:0|max:60',
            'tutorial_hours_per_week' => 'sometimes|integer|min:0|max:60',
            'practical_hours_per_week' => 'sometimes|integer|min:0|max:60',
            'honorarium_per_hour' => 'sometimes|numeric|min:0',
            'allocation_type' => 'sometimes|string|max:40',
            'notes' => 'sometimes|nullable|string',
        ]);
        $allocation = VisitingFacultySubjectAllocation::create(array_merge($data, [
            'institution_id' => $iid,
            'appointment_id' => $appointmentId,
        ]));
        app(AuditService::class)->record($request, 'visiting_faculty.subject_allocation.created', 'visiting_faculty_subject_allocations', $allocation, null, ['subject_id' => $allocation->subject_id], 'Subject allocated to visiting faculty.', $iid);
        return $allocation;
    }

    /* =========================================================
       CLAIMS / REMUNERATION
       ========================================================= */

    public function listClaims(Request $request): array
    {
        $iid = (int) $request->user()->institution_id;
        $query = VisitingFacultyClaim::where('institution_id', $iid)
            ->with(['appointment', 'submitter', 'verifier', 'approver']);
        if ($request->filled('status')) {
            $query->where('status', $request->status);
        }
        return $query->orderBy('created_at', 'desc')->get()->all();
    }

    public function createClaim(Request $request): VisitingFacultyClaim
    {
        $iid = (int) $request->user()->institution_id;
        $data = $request->validate([
            'appointment_id' => 'required|exists:visiting_faculty_appointments,id',
            'claim_type' => 'sometimes|string|max:40',
            'period_from' => 'sometimes|nullable|date',
            'period_to' => 'sometimes|nullable|date|after_or_equal:period_from',
            'total_hours' => 'sometimes|integer|min:0',
            'total_amount' => 'sometimes|numeric|min:0',
            'tds_deduction' => 'sometimes|numeric|min:0',
            'net_amount' => 'sometimes|numeric|min:0',
            'submission_note' => 'sometimes|nullable|string',
        ]);
        $appointment = VisitingFacultyAppointment::where('institution_id', $iid)->findOrFail($data['appointment_id']);
        $claim = VisitingFacultyClaim::create(array_merge($data, [
            'institution_id' => $iid,
            'submitted_by' => $request->user()->id,
            'status' => 'draft',
            'net_amount' => ($data['total_amount'] ?? 0) - ($data['tds_deduction'] ?? 0),
        ]));
        app(AuditService::class)->record($request, 'visiting_faculty.claim.created', 'visiting_faculty_claims', $claim, null, ['appointment_id' => $claim->appointment_id, 'total_amount' => $claim->total_amount], 'Visiting faculty claim created.', $iid);
        return $claim;
    }

    public function submitClaim(Request $request, int $id): VisitingFacultyClaim
    {
        $iid = (int) $request->user()->institution_id;
        $claim = VisitingFacultyClaim::where('institution_id', $iid)->findOrFail($id);
        $old = $claim->only(['status']);
        $claim->update(['status' => 'submitted']);
        app(AuditService::class)->record($request, 'visiting_faculty.claim.submitted', 'visiting_faculty_claims', $claim, $old, ['status' => 'submitted'], 'Visiting faculty claim submitted.', $iid);

        app(NotificationService::class)->sendToInstitutionPermissionHolders(
            $iid,
            'visiting_faculty.manage',
            'visiting_faculty.claim_submitted',
            ['claim_id' => $claim->id, 'total_amount' => $claim->total_amount],
            ['message' => 'New visiting faculty claim submitted for verification.']
        );

        return $claim;
    }

    public function verifyClaim(Request $request, int $id): VisitingFacultyClaim
    {
        $iid = (int) $request->user()->institution_id;
        $claim = VisitingFacultyClaim::where('institution_id', $iid)->findOrFail($id);
        $data = $request->validate([
            'status' => 'required|in:verified,rejected',
            'verification_note' => 'sometimes|nullable|string',
        ]);
        $old = $claim->only(['status']);
        $claim->update([
            'status' => $data['status'],
            'verified_by' => $request->user()->id,
            'verification_note' => $data['verification_note'] ?? null,
        ]);
        app(AuditService::class)->record($request, 'visiting_faculty.claim.verified', 'visiting_faculty_claims', $claim, $old, ['status' => $data['status']], 'Visiting faculty claim verified.', $iid);
        return $claim;
    }

    public function approveClaim(Request $request, int $id): VisitingFacultyClaim
    {
        $iid = (int) $request->user()->institution_id;
        $claim = VisitingFacultyClaim::where('institution_id', $iid)->findOrFail($id);
        $old = $claim->only(['status']);
        $claim->update([
            'status' => 'approved',
            'approved_by' => $request->user()->id,
        ]);
        app(AuditService::class)->record($request, 'visiting_faculty.claim.approved', 'visiting_faculty_claims', $claim, $old, ['status' => 'approved'], 'Visiting faculty claim approved.', $iid);
        return $claim;
    }

    public function listRateSettings(Request $request): array
    {
        $iid = (int) $request->user()->institution_id;
        return VisitingFacultyRateSetting::where('institution_id', $iid)
            ->with('category')->get()->all();
    }

    public function saveRateSetting(Request $request): VisitingFacultyRateSetting
    {
        $iid = (int) $request->user()->institution_id;
        $data = $request->validate([
            'visiting_faculty_category_id' => 'required|exists:visiting_faculty_categories,id',
            'assessment_type' => 'required|string|max:60',
            'rate_per_hour' => 'sometimes|numeric|min:0',
            'ta_rate' => 'sometimes|numeric|min:0',
            'da_rate' => 'sometimes|numeric|min:0',
            'effective_from' => 'required|date',
            'effective_to' => 'sometimes|nullable|date|after_or_equal:effective_from',
            'is_active' => 'sometimes|boolean',
            'notes' => 'sometimes|nullable|string',
        ]);
        $setting = VisitingFacultyRateSetting::create(array_merge($data, ['institution_id' => $iid]));
        app(AuditService::class)->record($request, 'visiting_faculty.rate_setting.created', 'visiting_faculty_rate_settings', $setting, null, ['assessment_type' => $setting->assessment_type, 'rate_per_hour' => $setting->rate_per_hour], 'Rate setting created for visiting faculty category.', $iid);
        return $setting;
    }
}
