<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\VisitingFacultyAppointment;
use App\Services\VisitingFacultyService;
use App\Services\AuditService;
use App\Services\NotificationService;
use Illuminate\Http\Request;

class VisitingFacultyClaimController extends Controller
{
    public function __construct(protected VisitingFacultyService $vfService, protected AuditService $audit, protected NotificationService $notification) {}

    private function institution(Request $request): int { return (int) $request->user()->institution_id; }

    public function index(Request $request)
    {
        return response()->json($this->vfService->listClaims($request));
    }

    public function store(Request $request)
    {
        return response()->json(['claim' => $this->vfService->createClaim($request)], 201);
    }

    public function show(Request $request, int $id)
    {
        $iid = $this->institution($request);
        $claim = \App\Models\VisitingFacultyClaim::where('institution_id', $iid)
            ->with(['appointment', 'claimLines', 'submitter', 'verifier', 'approver'])->findOrFail($id);
        return response()->json(['claim' => $claim]);
    }

    public function submit(Request $request, int $id)
    {
        return response()->json(['claim' => $this->vfService->submitClaim($request, $id)]);
    }

    public function verify(Request $request, int $id)
    {
        return response()->json(['claim' => $this->vfService->verifyClaim($request, $id)]);
    }

    public function approve(Request $request, int $id)
    {
        return response()->json(['claim' => $this->vfService->approveClaim($request, $id)]);
    }

    public function storeLine(Request $request, int $claimId)
    {
        $iid = $this->institution($request);
        $claim = \App\Models\VisitingFacultyClaim::where('institution_id', $iid)->findOrFail($claimId);
        $data = $request->validate([
            'line_type' => 'required|string|max:40',
            'description' => 'required|string|max:255',
            'quantity' => 'sometimes|integer|min:1',
            'rate' => 'sometimes|numeric|min:0',
            'amount' => 'sometimes|numeric|min:0',
            'effective_date' => 'sometimes|nullable|date',
            'subject_allocation_id' => 'sometimes|nullable|exists:visiting_faculty_subject_allocations,id',
            'workload_id' => 'sometimes|nullable|exists:visiting_faculty_workload,id',
        ]);
        $line = \App\Models\VisitingFacultyClaimLine::create(array_merge($data, [
            'institution_id' => $iid,
            'claim_id' => $claimId,
        ]));
        app(AuditService::class)->record($request, 'visiting_faculty.claim_line.created', 'visiting_faculty_claim_lines', $line, null, ['line_type' => $line->line_type, 'amount' => $line->amount], 'Claim line item added.', $iid);
        return response()->json(['line' => $line], 201);
    }
}
