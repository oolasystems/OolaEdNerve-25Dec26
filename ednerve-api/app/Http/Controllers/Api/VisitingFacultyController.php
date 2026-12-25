<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\VisitingFacultyCategory;
use App\Models\VisitingFacultyAppointment;
use App\Models\VisitingFacultyQualification;
use App\Models\VisitingFacultyDocument;
use App\Services\VisitingFacultyService;
use App\Services\AuditService;
use App\Services\NotificationService;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class VisitingFacultyController extends Controller
{
    public function __construct(
        protected VisitingFacultyService $vfService,
        protected AuditService $audit,
        protected NotificationService $notification,
    ) {}

    private function institution(Request $request): int { return (int) $request->user()->institution_id; }

    private function authorizeView(Request $request): void
    {
        abort_unless($request->user()->isInstitutionAdmin()
            || $request->user()->hasPermission('visiting_faculty.view')
            || $request->user()->hasPermission('visiting_faculty.manage')
            || $request->user()->hasPermission('external_examiners.view'), 403);
    }

    private function authorizeManage(Request $request): void
    {
        abort_unless($request->user()->isInstitutionAdmin()
            || $request->user()->hasPermission('visiting_faculty.manage')
            || $request->user()->hasPermission('external_examiners.manage'), 403);
    }

    public function index(Request $request)
    {
        return response()->json(['visiting_faculty' => $this->vfService->listCategories($request)]);
    }

    public function store(Request $request)
    {
        return response()->json(['person' => $this->vfService->createCategory($request)], 201);
    }

    public function update(Request $request, int $id)
    {
        return response()->json(['person' => $this->vfService->updateCategory($request, $id)]);
    }

    public function deactivate(Request $request, int $id)
    {
        $this->vfService->deleteCategory($request, $id);
        return response()->json(['message' => 'Visiting faculty category deleted.']);
    }

    public function categories(Request $request)
    {
        return response()->json(['categories' => $this->vfService->listCategories($request)]);
    }

    public function storeCategory(Request $request)
    {
        return response()->json(['category' => $this->vfService->createCategory($request)], 201);
    }

    public function updateCategory(Request $request, int $id)
    {
        return response()->json(['category' => $this->vfService->updateCategory($request, $id)]);
    }

    public function deleteCategory(Request $request, int $id)
    {
        $this->vfService->deleteCategory($request, $id);
        return response()->json(['message' => 'Category deleted.']);
    }

    public function appointments(Request $request)
    {
        return response()->json(['appointments' => $this->vfService->listAppointments($request)]);
    }

    public function storeAppointment(Request $request)
    {
        return response()->json(['appointment' => $this->vfService->createAppointment($request)], 201);
    }

    public function updateAppointment(Request $request, int $id)
    {
        $iid = (int) $request->user()->institution_id;
        $appointment = \App\Models\VisitingFacultyAppointment::where('institution_id', $iid)->findOrFail($id);
        $data = $request->validate([
            'status' => 'sometimes|string|max:40',
            'department' => 'sometimes|string|max:100',
            'designation' => 'sometimes|string|max:100',
            'approved_hours_per_week' => 'sometimes|integer|min:0|max:60',
            'monthly_honorarium' => 'sometimes|numeric|min:0',
            'end_date' => 'sometimes|nullable|date',
            'contract_validity_to' => 'sometimes|nullable|date',
            'notes' => 'sometimes|nullable|string',
        ]);
        $appointment->update($data);
        app(AuditService::class)->record($request, 'visiting_faculty.appointment.updated', 'visiting_faculty_appointments', $appointment, null, ['status' => $appointment->status], 'Visiting faculty appointment updated.', $iid);
        return response()->json(['appointment' => $appointment->fresh()]);
    }

    public function approveAppointment(Request $request, int $id)
    {
        return response()->json(['appointment' => $this->vfService->approveAppointment($request, $id)]);
    }

    public function deactivateAppointment(Request $request, int $id)
    {
        return response()->json(['appointment' => $this->vfService->deactivateAppointment($request, $id)]);
    }

    public function qualifications(Request $request, int $personId)
    {
        return response()->json(['qualifications' => $this->vfService->listQualifications($request, $personId)]);
    }

    public function storeQualification(Request $request, int $personId)
    {
        return response()->json(['qualification' => $this->vfService->addQualification($request, $personId)], 201);
    }

    public function updateQualification(Request $request, int $personId, int $qualificationId)
    {
        return response()->json(['qualification' => $this->vfService->updateQualification($request, $personId, $qualificationId)]);
    }

    public function deleteQualification(Request $request, int $personId, int $qualificationId)
    {
        $this->vfService->removeQualification($request, $personId, $qualificationId);
        return response()->json(['message' => 'Qualification removed.']);
    }

    public function documents(Request $request, int $personId)
    {
        return response()->json(['documents' => $this->vfService->listDocuments($request, $personId)]);
    }

    public function uploadDocument(Request $request)
    {
        return response()->json(['document' => $this->vfService->uploadDocument($request)], 201);
    }

    public function verifyDocument(Request $request, int $id)
    {
        return response()->json(['document' => $this->vfService->verifyDocument($request, $id)]);
    }

    public function downloadDocument(Request $request, int $id)
    {
        return $this->vfService->downloadDocument($request, $id);
    }
}
