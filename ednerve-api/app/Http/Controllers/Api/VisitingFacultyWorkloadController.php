<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\VisitingFacultyAppointment;
use App\Services\VisitingFacultyService;
use App\Services\AuditService;
use Illuminate\Http\Request;

class VisitingFacultyWorkloadController extends Controller
{
    public function __construct(protected VisitingFacultyService $vfService, protected AuditService $audit) {}

    private function institution(Request $request): int { return (int) $request->user()->institution_id; }

    public function list(Request $request, int $appointmentId)
    {
        $this->verifyAppointmentAccess($request, $appointmentId);
        return response()->json(['workload' => \App\Models\VisitingFacultyWorkload::where('institution_id', $iid = $this->institution($request))
            ->where('appointment_id', $appointmentId)->orderBy('month', 'desc')->get()]);
    }

    public function store(Request $request, int $appointmentId)
    {
        $this->verifyAppointmentAccess($request, $appointmentId);
        $iid = $this->institution($request);
        $data = $request->validate([
            'subject_allocation_id' => 'sometimes|nullable|exists:visiting_faculty_subject_allocations,id',
            'week_start_date' => 'sometimes|nullable|date',
            'month' => 'sometimes|nullable|string|max:7',
            'lecture_hours' => 'sometimes|integer|min:0|max:60',
            'tutorial_hours' => 'sometimes|integer|min:0|max:60',
            'practical_hours' => 'sometimes|integer|min:0|max:60',
            'status' => 'sometimes|string|max:40',
            'notes' => 'sometimes|nullable|string',
        ]);
        $workload = \App\Models\VisitingFacultyWorkload::create(array_merge($data, [
            'institution_id' => $iid,
            'appointment_id' => $appointmentId,
        ]));
        app(AuditService::class)->record($request, 'visiting_faculty.workload.created', 'visiting_faculty_workload', $workload, null, ['month' => $workload->month, 'total_hours' => $workload->total_hours], 'Workload entry created.', $iid);
        return response()->json(['workload' => $workload], 201);
    }

    public function update(Request $request, int $appointmentId, int $workloadId)
    {
        $iid = $this->institution($request);
        $workload = \App\Models\VisitingFacultyWorkload::where('institution_id', $iid)
            ->where('appointment_id', $appointmentId)->findOrFail($workloadId);
        $data = $request->validate([
            'lecture_hours' => 'sometimes|integer|min:0|max:60',
            'tutorial_hours' => 'sometimes|integer|min:0|max:60',
            'practical_hours' => 'sometimes|integer|min:0|max:60',
            'status' => 'sometimes|string|max:40',
            'notes' => 'sometimes|nullable|string',
        ]);
        $workload->update($data);
        app(AuditService::class)->record($request, 'visiting_faculty.workload.updated', 'visiting_faculty_workload', $workload, null, $data, 'Workload entry updated.', $iid);
        return response()->json(['workload' => $workload->fresh()]);
    }

    public function destroy(Request $request, int $appointmentId, int $workloadId)
    {
        $iid = $this->institution($request);
        $workload = \App\Models\VisitingFacultyWorkload::where('institution_id', $iid)
            ->where('appointment_id', $appointmentId)->findOrFail($workloadId);
        $workload->delete();
        return response()->json(['message' => 'Workload entry deleted.']);
    }

    private function verifyAppointmentAccess(Request $request, int $appointmentId): void
    {
        $iid = $this->institution($request);
        \App\Models\VisitingFacultyAppointment::where('institution_id', $iid)->findOrFail($appointmentId);
    }
}
