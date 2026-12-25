<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\VisitingFacultyAppointment;
use App\Services\VisitingFacultyService;
use App\Services\AuditService;
use Illuminate\Http\Request;

class VisitingFacultySubjectAllocationController extends Controller
{
    public function __construct(protected VisitingFacultyService $vfService, protected AuditService $audit) {}

    private function institution(Request $request): int { return (int) $request->user()->institution_id; }

    public function list(Request $request, int $appointmentId)
    {
        $this->verifyAppointmentAccess($request, $appointmentId);
        return response()->json(['allocations' => $this->vfService->listSubjectAllocations($request, $appointmentId)]);
    }

    public function store(Request $request, int $appointmentId)
    {
        $this->verifyAppointmentAccess($request, $appointmentId);
        return response()->json(['allocation' => $this->vfService->createSubjectAllocation($request, $appointmentId)], 201);
    }

    public function update(Request $request, int $appointmentId, int $allocationId)
    {
        $iid = $this->institution($request);
        $allocation = \App\Models\VisitingFacultySubjectAllocation::where('institution_id', $iid)
            ->where('appointment_id', $appointmentId)->findOrFail($allocationId);
        $data = $request->validate([
            'lecture_hours_per_week' => 'sometimes|integer|min:0|max:60',
            'tutorial_hours_per_week' => 'sometimes|integer|min:0|max:60',
            'practical_hours_per_week' => 'sometimes|integer|min:0|max:60',
            'honorarium_per_hour' => 'sometimes|numeric|min:0',
            'status' => 'sometimes|string|max:40',
            'notes' => 'sometimes|nullable|string',
        ]);
        $allocation->update($data);
        app(AuditService::class)->record($request, 'visiting_faculty.subject_allocation.updated', 'visiting_faculty_subject_allocations', $allocation, null, $data, 'Subject allocation updated.', $iid);
        return response()->json(['allocation' => $allocation->fresh()]);
    }

    public function destroy(Request $request, int $appointmentId, int $allocationId)
    {
        $iid = $this->institution($request);
        $allocation = \App\Models\VisitingFacultySubjectAllocation::where('institution_id', $iid)
            ->where('appointment_id', $appointmentId)->findOrFail($allocationId);
        $allocation->delete();
        app(AuditService::class)->record($request, 'visiting_faculty.subject_allocation.deleted', 'visiting_faculty_subject_allocations', null, ['subject_id' => $allocation->subject_id], null, 'Subject allocation deleted.', $iid);
        return response()->json(['message' => 'Subject allocation deleted.']);
    }

    private function verifyAppointmentAccess(Request $request, int $appointmentId): void
    {
        $iid = $this->institution($request);
        \App\Models\VisitingFacultyAppointment::where('institution_id', $iid)->findOrFail($appointmentId);
    }
}
