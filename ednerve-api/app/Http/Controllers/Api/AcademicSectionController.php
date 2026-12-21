<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Concerns\RequiresAccountType;
use App\Http\Controllers\Controller;
use App\Models\AcademicSection;
use App\Models\AcademicSession;
use App\Models\Programme;
use App\Models\StudentProfile;
use App\Services\AuditService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class AcademicSectionController extends Controller
{
    use RequiresAccountType;

    public function __construct(private readonly AuditService $audit) {}

    public function index(Request $request)
    {
        $query = AcademicSection::where('institution_id', $request->user()->institution_id)
            ->with(['academicSession:id,code,name', 'programme:id,code,name,level'])
            ->withCount('students');
        foreach (['academic_session_id', 'programme_id', 'semester', 'status', 'kind'] as $field) {
            if ($request->filled($field)) $query->where($field, $request->query($field));
        }
        return response()->json(['sections' => $query->orderBy('programme_id')->orderBy('semester')->orderBy('code')->get()]);
    }

    public function store(Request $request)
    {
        $this->ensureInstitutionAdmin($request);
        $institutionId = $request->user()->institution_id;
        $data = $request->validate([
            'academic_session_id' => ['required', 'integer'], 'programme_id' => ['required', 'integer'],
            'semester' => ['nullable', 'integer', 'min:1', 'max:20'],
            'kind' => ['nullable', Rule::in(['section', 'batch'])],
            'code' => ['required', 'string', 'max:30'], 'name' => ['required', 'string', 'max:150'],
            'capacity' => ['required', 'integer', 'min:1', 'max:10000'],
            'status' => ['nullable', Rule::in(['active', 'inactive'])],
        ]);
        $this->assertScope($institutionId, $data['academic_session_id'], $data['programme_id']);
        $duplicate = AcademicSection::where('institution_id', $institutionId)->where('academic_session_id', $data['academic_session_id'])
            ->where('programme_id', $data['programme_id'])->where('semester', $data['semester'] ?? null)->where('code', $data['code'])->exists();
        abort_if($duplicate, 422, 'A section/batch with this code already exists in the selected programme/session/semester.');
        $section = AcademicSection::create($data + ['institution_id' => $institutionId, 'kind' => $data['kind'] ?? 'section', 'status' => $data['status'] ?? 'active']);
        $this->audit->record($request, 'academic_section.created', 'academic', $section, [], $section->toArray(), null, $institutionId);
        return response()->json(['message' => 'Section/batch created.', 'section' => $section->load(['academicSession:id,code,name', 'programme:id,code,name,level'])], 201);
    }

    public function generate(Request $request)
    {
        $this->ensureInstitutionAdmin($request);
        $institutionId = $request->user()->institution_id;
        $data = $request->validate([
            'academic_session_id' => ['required', 'integer'], 'programme_id' => ['required', 'integer'],
            'total_capacity' => ['required', 'integer', 'min:1', 'max:10000'],
            'section_strength' => ['required', 'integer', 'min:1', 'max:10000'],
            'semester' => ['nullable', 'integer', 'min:1', 'max:20'],
            'kind' => ['required', Rule::in(['section', 'batch'])],
            'naming_convention' => ['required', Rule::in(['alphabetical', 'batch_numeric', 'batch_padded', 'custom_prefix'])],
            'custom_prefix' => ['nullable', 'string', 'max:12'],
        ]);
        $this->assertScope($institutionId, $data['academic_session_id'], $data['programme_id']);
        if ($data['naming_convention'] === 'custom_prefix' && empty(trim($data['custom_prefix'] ?? ''))) {
            abort(422, 'A custom prefix is required for the selected naming convention.');
        }

        $count = (int) ceil($data['total_capacity'] / $data['section_strength']);
        $sections = DB::transaction(function () use ($request, $institutionId, $data, $count) {
            $scope = AcademicSection::where('institution_id', $institutionId)
                ->where('academic_session_id', $data['academic_session_id'])
                ->where('programme_id', $data['programme_id'])
                ->where('semester', $data['semester'] ?? null)->lockForUpdate()->get();
            $manual = $scope->where('is_auto_generated', false);
            if ($manual->isNotEmpty()) abort(422, 'Manual sections/batches already exist in this programme/session/semester. Review them before automatic regeneration.');
            $autoIds = $scope->where('is_auto_generated', true)->pluck('id');
            if ($autoIds->isNotEmpty()) {
                $assigned = StudentProfile::where('institution_id', $institutionId)->whereIn('academic_section_id', $autoIds)->exists();
                if ($assigned) abort(422, 'Students are already allocated to generated sections. Reconcile or reassign those students before regenerating.');
                AcademicSection::whereIn('id', $autoIds)->delete();
            }
            $rows = [];
            for ($i = 1; $i <= $count; $i++) {
                $suffix = match ($data['naming_convention']) {
                    'alphabetical' => $this->alpha($i),
                    'batch_numeric' => (string) $i,
                    'batch_padded' => str_pad((string) $i, 2, '0', STR_PAD_LEFT),
                    'custom_prefix' => strtoupper(trim($data['custom_prefix'])) . '-' . ($data['kind'] === 'section' ? $this->alpha($i) : str_pad((string) $i, 2, '0', STR_PAD_LEFT)),
                };
                $code = match ($data['naming_convention']) {
                    'alphabetical' => $suffix,
                    'batch_numeric' => ($data['kind'] === 'section' ? 'S' : 'B') . $suffix,
                    'batch_padded' => ($data['kind'] === 'section' ? 'S' : 'B') . $suffix,
                    default => $suffix,
                };
                $capacity = min($data['section_strength'], $data['total_capacity'] - (($i - 1) * $data['section_strength']));
                $label = $data['kind'] === 'section' ? 'Section ' : 'Batch ';
                $name = $data['naming_convention'] === 'custom_prefix' ? $suffix : $label . $suffix;
                $rows[] = AcademicSection::create([
                    'institution_id' => $institutionId, 'academic_session_id' => $data['academic_session_id'],
                    'programme_id' => $data['programme_id'], 'semester' => $data['semester'] ?? null,
                    'kind' => $data['kind'], 'code' => $code, 'name' => $name, 'capacity' => $capacity,
                    'status' => 'active', 'is_auto_generated' => true,
                ]);
            }
            $this->audit->record($request, 'academic_sections.generated', 'academic', null, [], [
                'programme_id' => $data['programme_id'], 'academic_session_id' => $data['academic_session_id'],
                'total_capacity' => $data['total_capacity'], 'section_strength' => $data['section_strength'], 'generated_count' => count($rows),
            ], null, $institutionId);
            return collect($rows);
        });
        return response()->json(['message' => count($sections) . ' section(s)/batch(es) generated.', 'sections' => $sections, 'generated_count' => count($sections)]);
    }

    public function allocateStudents(Request $request)
    {
        $this->ensureInstitutionAdmin($request);
        $institutionId = $request->user()->institution_id;
        $data = $request->validate(['academic_session_id' => ['required', 'integer'], 'programme_id' => ['required', 'integer']]);
        $this->assertScope($institutionId, $data['academic_session_id'], $data['programme_id']);
        $result = DB::transaction(function () use ($request, $institutionId, $data) {
            $sections = AcademicSection::where('institution_id', $institutionId)->where('academic_session_id', $data['academic_session_id'])
                ->where('programme_id', $data['programme_id'])->where('status', 'active')->orderBy('code')->lockForUpdate()->get();
            abort_if($sections->isEmpty(), 422, 'Generate or add active sections/batches before allocating students.');
            $students = StudentProfile::where('institution_id', $institutionId)->where('programme_id', $data['programme_id'])
                ->where('academic_session_id', $data['academic_session_id'])->where('enrollment_status', 'current')
                ->whereNull('academic_section_id')->orderBy('id')->lockForUpdate()->get();
            $allocated = 0;
            foreach ($sections as $section) {
                $occupied = StudentProfile::where('institution_id', $institutionId)->where('academic_section_id', $section->id)->count();
                $available = max(0, (int) $section->capacity - $occupied);
                foreach ($students->take($available) as $student) {
                    $student->academic_section_id = $section->id;
                    $student->save();
                    $allocated++;
                }
                $students = $students->slice(min($available, $students->count()))->values();
            }
            $this->audit->record($request, 'academic_students.allocated', 'academic', null, [], ['programme_id' => $data['programme_id'], 'academic_session_id' => $data['academic_session_id'], 'allocated' => $allocated, 'unallocated' => $students->count()], null, $institutionId);
            return ['allocated' => $allocated, 'unallocated' => $students->count()];
        });
        return response()->json(['message' => $result['allocated'] . ' student(s) allocated.', ...$result]);
    }

    public function assignStudent(Request $request)
    {
        $this->ensureInstitutionAdmin($request);
        $institutionId = $request->user()->institution_id;
        $data = $request->validate(['student_profile_id' => ['required', 'integer'], 'academic_section_id' => ['required', 'integer']]);
        $student = StudentProfile::where('institution_id', $institutionId)->findOrFail($data['student_profile_id']);
        $section = AcademicSection::where('institution_id', $institutionId)->findOrFail($data['academic_section_id']);
        abort_unless((int) $student->programme_id === (int) $section->programme_id && (int) $student->academic_session_id === (int) $section->academic_session_id, 422, 'Student and section must belong to the same programme and academic session.');
        $occupied = StudentProfile::where('institution_id', $institutionId)->where('academic_section_id', $section->id)->where('id', '!=', $student->id)->count();
        abort_if($occupied >= (int) $section->capacity, 422, 'The selected section/batch is at capacity.');
        $before = ['academic_section_id' => $student->academic_section_id];
        $student->academic_section_id = $section->id;
        $student->save();
        $this->audit->record($request, 'academic_student.section_assigned', 'academic', $student, $before, ['academic_section_id' => $section->id], null, $institutionId);
        return response()->json(['message' => 'Student section/batch assignment updated.', 'student_profile_id' => $student->id, 'academic_section_id' => $section->id]);
    }

    public function update(Request $request, int $id)
    {
        $this->ensureInstitutionAdmin($request);
        $institutionId = $request->user()->institution_id;
        $section = AcademicSection::where('institution_id', $institutionId)->findOrFail($id);
        $data = $request->validate(['code' => ['sometimes', 'required', 'string', 'max:30'], 'name' => ['sometimes', 'required', 'string', 'max:150'], 'capacity' => ['sometimes', 'required', 'integer', 'min:1', 'max:10000'], 'status' => ['sometimes', Rule::in(['active', 'inactive'])]]);
        if (isset($data['capacity'])) {
            $occupied = StudentProfile::where('institution_id', $institutionId)->where('academic_section_id', $id)->count();
            abort_if($data['capacity'] < $occupied, 422, "Capacity cannot be lower than the {$occupied} students already assigned.");
        }
        if (isset($data['code']) && $data['code'] !== $section->code) {
            $duplicate = AcademicSection::where('institution_id', $institutionId)->where('academic_session_id', $section->academic_session_id)
                ->where('programme_id', $section->programme_id)->where('semester', $section->semester)->where('code', $data['code'])->where('id', '!=', $id)->exists();
            abort_if($duplicate, 422, 'A section/batch with this code already exists in the selected scope.');
        }
        $before = $section->toArray(); $section->fill($data)->save();
        $this->audit->record($request, 'academic_section.updated', 'academic', $section, $before, $section->toArray(), null, $institutionId);
        return response()->json(['message' => 'Section/batch updated.', 'section' => $section]);
    }

    public function destroy(Request $request, int $id)
    {
        $this->ensureInstitutionAdmin($request);
        $institutionId = $request->user()->institution_id;
        $section = AcademicSection::where('institution_id', $institutionId)->findOrFail($id);
        abort_if(StudentProfile::where('institution_id', $institutionId)->where('academic_section_id', $id)->exists(), 422, 'Reassign students before deleting this section/batch.');
        $before = $section->toArray(); $section->delete();
        $this->audit->record($request, 'academic_section.deleted', 'academic', null, $before, ['id' => $id], null, $institutionId);
        return response()->json(['message' => 'Section/batch deleted.']);
    }

    private function assertScope(int $institutionId, int $sessionId, int $programmeId): void
    {
        abort_unless(AcademicSession::where('institution_id', $institutionId)->whereKey($sessionId)->exists(), 422, 'Invalid academic session.');
        abort_unless(Programme::where('institution_id', $institutionId)->whereKey($programmeId)->exists(), 422, 'Invalid programme.');
    }

    private function alpha(int $number): string
    {
        $result = '';
        while ($number > 0) { $number--; $result = chr(65 + ($number % 26)) . $result; $number = intdiv($number, 26); }
        return $result;
    }
}
