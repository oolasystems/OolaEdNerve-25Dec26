<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Programme;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class ProgrammeQualifyingRouteController extends Controller
{
    private function institutionId(Request $request): int
    {
        $user = $request->user();
        abort_unless($user && $user->isInstitutionUser() && $user->institution_id, 403);
        $allowed = $user->isInstitutionAdmin() || DB::table('user_role_assignments as ura')
            ->join('roles as r', 'r.id', '=', 'ura.role_id')
            ->join('role_permission as rp', 'rp.role_id', '=', 'r.id')
            ->join('permissions as p', 'p.id', '=', 'rp.permission_id')
            ->where('ura.user_id', $user->id)
            ->where('ura.institution_id', $user->institution_id)
            ->where('ura.status', 'active')->where('r.status', 'active')
            ->where('p.status', 'active')
            ->where('p.code', 'admissions.eligibility.manage')->exists();
        abort_unless($allowed, 403);
        return (int) $user->institution_id;
    }

    public function index(Request $request, int $programmeId)
    {
        $institutionId = $this->institutionId($request);
        Programme::where('institution_id', $institutionId)->findOrFail($programmeId);

        $routes = DB::table('programme_qualifying_routes')
            ->where('institution_id', $institutionId)->where('programme_id', $programmeId)
            ->orderBy('sort_order')->orderBy('id')->get();

        foreach ($routes as $route) {
            $route->subjects = DB::table('programme_qualifying_route_subjects as rs')
                ->join('subjects as s', function ($join) {
                    $join->on('s.id', '=', 'rs.subject_id')->on('s.institution_id', '=', 'rs.institution_id');
                })
                ->where('rs.institution_id', $institutionId)->where('rs.route_id', $route->id)
                ->orderBy('rs.sort_order')->orderBy('s.name')
                ->get(['rs.id', 'rs.subject_id', 's.code as subject_code', 's.name as subject_name',
                    'rs.requirement_type', 'rs.minimum_percentage', 'rs.sort_order']);
        }

        return response()->json(['routes' => $routes]);
    }

    public function save(Request $request, int $programmeId)
    {
        $institutionId = $this->institutionId($request);
        Programme::where('institution_id', $institutionId)->findOrFail($programmeId);
        $data = $request->validate([
            'routes' => ['present', 'array', 'max:20'],
            'routes.*.id' => ['nullable', 'integer'],
            'routes.*.route_code' => ['required', 'string', 'max:60'],
            'routes.*.route_name' => ['required', 'string', 'max:180'],
            'routes.*.qualification_level' => ['required', 'string', 'in:secondary,higher_secondary,diploma,undergraduate,postgraduate,doctorate,other'],
            'routes.*.entry_type' => ['required', 'string', 'in:regular,lateral_entry'],
            'routes.*.stream_or_discipline' => ['nullable', 'string', 'max:180'],
            'routes.*.minimum_percentage' => ['nullable', 'numeric', 'min:0', 'max:100'],
            'routes.*.is_active' => ['sometimes', 'boolean'],
            'routes.*.subjects' => ['present', 'array', 'max:40'],
            'routes.*.subjects.*.subject_id' => ['required', 'integer'],
            'routes.*.subjects.*.requirement_type' => ['required', 'in:required,optional'],
            'routes.*.subjects.*.minimum_percentage' => ['nullable', 'numeric', 'min:0', 'max:100'],
        ]);

        $routeCodes = array_map(static fn (array $route): string => mb_strtolower(trim($route['route_code'])), $data['routes']);
        if (count($routeCodes) !== count(array_unique($routeCodes))) {
            throw ValidationException::withMessages(['routes' => ['Route codes must be unique within a programme.']]);
        }

        DB::transaction(function () use ($data, $institutionId, $programmeId) {
            $existingIds = DB::table('programme_qualifying_routes')
                ->where('institution_id', $institutionId)->where('programme_id', $programmeId)
                ->pluck('id')->all();
            $kept = [];

            foreach ($data['routes'] as $index => $route) {
                $id = $route['id'] ?? null;
                $payload = [
                    'institution_id' => $institutionId,
                    'programme_id' => $programmeId,
                    'route_code' => trim($route['route_code']),
                    'route_name' => trim($route['route_name']),
                    'qualification_level' => $route['qualification_level'],
                    'entry_type' => $route['entry_type'],
                    'stream_or_discipline' => $route['stream_or_discipline'] ?? null,
                    'minimum_percentage' => $route['minimum_percentage'] ?? null,
                    'is_active' => $route['is_active'] ?? true,
                    'sort_order' => $index,
                    'updated_at' => now(),
                ];

                if ($id && in_array((int) $id, $existingIds, true)) {
                    DB::table('programme_qualifying_routes')->where('institution_id', $institutionId)->where('id', $id)->update($payload);
                    $routeId = (int) $id;
                } else {
                    $payload['created_at'] = now();
                    $routeId = DB::table('programme_qualifying_routes')->insertGetId($payload);
                }
                $kept[] = $routeId;

                $subjectIds = array_map(fn ($row) => (int) $row['subject_id'], $route['subjects']);
                if (count($subjectIds) !== count(array_unique($subjectIds))) {
                    throw ValidationException::withMessages([
                        "routes.{$index}.subjects" => ['A subject can appear only once in a qualifying route.'],
                    ]);
                }
                $validSubjects = DB::table('subjects')->where('institution_id', $institutionId)
                    ->whereIn('id', $subjectIds)->where('status', 'active')->count();
                if ($validSubjects !== count($subjectIds)) {
                    throw ValidationException::withMessages([
                        "routes.{$index}.subjects" => ['One or more selected subjects are invalid or inactive.'],
                    ]);
                }

                DB::table('programme_qualifying_route_subjects')
                    ->where('institution_id', $institutionId)->where('route_id', $routeId)->delete();
                foreach ($route['subjects'] as $subjectIndex => $subject) {
                    DB::table('programme_qualifying_route_subjects')->insert([
                        'institution_id' => $institutionId,
                        'route_id' => $routeId,
                        'subject_id' => (int) $subject['subject_id'],
                        'requirement_type' => $subject['requirement_type'],
                        'minimum_percentage' => $subject['minimum_percentage'] ?? null,
                        'sort_order' => $subjectIndex,
                        'created_at' => now(),
                        'updated_at' => now(),
                    ]);
                }
            }

            $referencedRouteIds = DB::table('admission_application_qualifications')
                ->where('institution_id', $institutionId)
                ->whereNotNull('qualifying_route_id')
                ->pluck('qualifying_route_id')->unique()->all();
            $retiredRoutes = DB::table('programme_qualifying_routes')
                ->where('institution_id', $institutionId)->where('programme_id', $programmeId);
            if ($kept) {
                $retiredRoutes->whereNotIn('id', $kept);
            }
            if ($referencedRouteIds) {
                $retiredRoutes->whereNotIn('id', $referencedRouteIds);
            }
            $retiredRoutes->update(['is_active' => false, 'updated_at' => now()]);
        });

        return $this->index($request, $programmeId);
    }
}
