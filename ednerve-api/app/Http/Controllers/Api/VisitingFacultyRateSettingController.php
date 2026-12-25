<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\VisitingFacultyService;
use App\Services\AuditService;
use Illuminate\Http\Request;

class VisitingFacultyRateSettingController extends Controller
{
    public function __construct(protected VisitingFacultyService $vfService, protected AuditService $audit) {}

    private function institution(Request $request): int { return (int) $request->user()->institution_id; }

    public function index(Request $request)
    {
        return response()->json(['rate_settings' => $this->vfService->listRateSettings($request)]);
    }

    public function store(Request $request)
    {
        return response()->json(['rate_setting' => $this->vfService->saveRateSetting($request)], 201);
    }

    public function update(Request $request, int $id)
    {
        $iid = $this->institution($request);
        $setting = \App\Models\VisitingFacultyRateSetting::where('institution_id', $iid)->findOrFail($id);
        $data = $request->validate([
            'rate_per_hour' => 'sometimes|numeric|min:0',
            'ta_rate' => 'sometimes|numeric|min:0',
            'da_rate' => 'sometimes|numeric|min:0',
            'effective_from' => 'sometimes|date',
            'effective_to' => 'sometimes|nullable|date',
            'is_active' => 'sometimes|boolean',
            'notes' => 'sometimes|nullable|string',
        ]);
        $setting->update($data);
        app(AuditService::class)->record($request, 'visiting_faculty.rate_setting.updated', 'visiting_faculty_rate_settings', $setting, null, $data, 'Rate setting updated.', $iid);
        return response()->json(['rate_setting' => $setting->fresh()]);
    }

    public function destroy(Request $request, int $id)
    {
        $iid = $this->institution($request);
        $setting = \App\Models\VisitingFacultyRateSetting::where('institution_id', $iid)->findOrFail($id);
        $setting->delete();
        return response()->json(['message' => 'Rate setting deleted.']);
    }
}
