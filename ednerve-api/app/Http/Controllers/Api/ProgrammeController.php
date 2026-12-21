<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Concerns\RequiresAccountType;
use App\Http\Controllers\Controller;
use App\Http\Requests\StoreProgrammeRequest;
use App\Http\Requests\UpdateProgrammeRequest;
use App\Models\Programme;
use App\Models\ProgrammeSubject;
use App\Services\AuditService;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class ProgrammeController extends Controller
{
    use RequiresAccountType;

    public function __construct(
        private readonly AuditService $audit
    ) {}

    /**
     * List programmes for the caller's institution.
     * Optional filters: ?search=, ?level=UG|PG, ?status=
     */
    public function index(Request $request)
    {
        $institutionId = $request->user()->institution_id;

        $programmeRelations = [
            'academicUnit:id,code,name,faculty_id,school_id',
            'academicUnit.faculty:id,code,name',
            'academicUnit.school.faculty:id,code,name',
        ];

        $query = Programme::where('institution_id', $institutionId)
            ->with($programmeRelations)
            ->orderBy('level')
            ->orderBy('code');

        if (! $request->user()->isFaculty() || $request->user()->isInstitutionAdmin()) {
            $query->with(['admissionIntakes' => fn ($q) => $q->where('institution_id', $institutionId)
                ->withCount(['applications as enrolled_count' => fn ($applications) => $applications->where('status', 'enrolled')])
                ->orderByDesc('open_date')]);
        }

        if ($request->user()->isFaculty() && ! $request->user()->isInstitutionAdmin()) {
            $academicUnitIds = $request->user()->facultyAcademicUnitIds();
            $query->whereIn('academic_unit_id', $academicUnitIds);
        }

        if ($search = trim((string) $request->query('search'))) {
            $query->where(fn ($q) => $q
                ->where('code', 'like', "%{$search}%")
                ->orWhere('name', 'like', "%{$search}%"));
        }

        if ($level = $request->query('level')) {
            $query->where('level', $level);
        }

        if ($status = $request->query('status')) {
            $query->where('status', $status);
        }

        return response()->json([
            'programmes' => $query->get()->map(function (Programme $programme) {
                $intakes = $programme->admissionIntakes->map(fn ($intake) => [
                    'id' => $intake->id,
                    'name' => $intake->name,
                    'academic_session_id' => $intake->academic_session_id,
                    'open_date' => $intake->open_date?->toDateString(),
                    'close_date' => $intake->close_date?->toDateString(),
                    'seat_capacity' => (int) $intake->seat_capacity,
                    'enrolled_count' => (int) $intake->enrolled_count,
                    'seats_remaining' => max(0, (int) $intake->seat_capacity - (int) $intake->enrolled_count),
                    'status' => $intake->status,
                ])->values();

                return [
                    ...$programme->toArray(),
                    'admission_intakes' => $intakes,
                ];
            })->values(),
        ]);
    }

    public function store(StoreProgrammeRequest $request)
    {
        $this->ensureInstitutionAdmin($request);

        $institutionId = $request->user()->institution_id;

        $programme = Programme::create([
            ...$request->validated(),
            'institution_id' => $institutionId,
            'status' => $request->validated()['status'] ?? 'active',
        ]);

        $this->audit->record(
            $request,
            event: 'programme.created',
            module: 'institution',
            subject: $programme,
            newValues: $programme->toArray(),
            institutionId: $institutionId,
        );

        return response()->json([
            'message' => 'Programme created successfully.',
            'programme' => $programme->load('academicUnit:id,code,name'),
        ], 201);
    }

    public function update(UpdateProgrammeRequest $request, int $id)
    {
        $this->ensureInstitutionAdmin($request);

        $institutionId = $request->user()->institution_id;

        $programme = Programme::where('institution_id', $institutionId)
            ->findOrFail($id);

        $before = $programme->toArray();
        $programme->update($request->validated());

        $this->audit->record(
            $request,
            event: 'programme.updated',
            module: 'institution',
            subject: $programme,
            oldValues: $before,
            newValues: $programme->fresh()?->toArray(),
            institutionId: $institutionId,
        );

        return response()->json([
            'message' => 'Programme updated successfully.',
            'programme' => $programme->fresh()->load('academicUnit:id,code,name'),
        ]);
    }

    public function destroy(Request $request, int $id)
    {
        $this->ensureInstitutionAdmin($request);

        $institutionId = $request->user()->institution_id;

        $programme = Programme::where('institution_id', $institutionId)
            ->findOrFail($id);

        $before = $programme->toArray();
        $programme->update(['status' => 'inactive']);

        $this->audit->record(
            $request,
            event: 'programme.deactivated',
            module: 'institution',
            subject: $programme,
            oldValues: $before,
            newValues: ['status' => 'inactive'],
            institutionId: $institutionId,
        );

        return response()->json([
            'message' => 'Programme deactivated successfully.',
        ]);
    }

    /**
     * List programme subjects ordered by semester and configured position.
     */
    public function subjects(Request $request, int $id)
    {
        $institutionId = $request->user()->institution_id;

        $programmeQuery = Programme::where('institution_id', $institutionId);
        if ($request->user()->isFaculty() && ! $request->user()->isInstitutionAdmin()) {
            $programmeQuery->whereIn('academic_unit_id', $request->user()->facultyAcademicUnitIds());
        }
        $programme = $programmeQuery->findOrFail($id);

        $validated = $request->validate([
            'semester' => ['sometimes', 'integer', 'min:1', 'max:20'],
            'entry_type' => ['sometimes', 'string', Rule::in(ProgrammeSubject::ENTRY_TYPES)],
            'curriculum_code' => ['sometimes', 'string', 'max:40'],
            'requirement_type' => ['sometimes', Rule::in(['core', 'elective'])],
            'status' => ['sometimes', Rule::in(['active', 'inactive'])],
        ]);

        $query = $programme->programmeSubjects()
            ->with(['subject:id,subject_category_id,code,name,credits,subject_type,status', 'subject.subjectCategory:id,code,name'])
            ->where('institution_id', $institutionId);

        foreach (['semester', 'entry_type', 'curriculum_code', 'requirement_type', 'status'] as $filter) {
            if (array_key_exists($filter, $validated)) {
                $query->where($filter, $validated[$filter]);
            }
        }

        $subjects = $query->get()->map(fn ($pc) => [
            'id' => $pc->id,
            'semester' => $pc->semester,
            'entry_type' => $pc->entry_type,
            'curriculum_code' => $pc->curriculum_code,
            'lecture_hours' => $pc->lecture_hours,
            'tutorial_hours' => $pc->tutorial_hours,
            'practical_hours' => $pc->practical_hours,
            'experiential_hours' => $pc->experiential_hours,
            'theory_marks' => $pc->theory_marks,
            'practical_marks' => $pc->practical_marks,
            'oral_marks' => $pc->oral_marks,
            'duration_weeks' => $pc->duration_weeks,
            'requirement_type' => $pc->requirement_type,
            'position' => $pc->position,
            'credit_override' => $pc->credit_override,
            'teaching_hours' => $pc->teaching_hours,
            'status' => $pc->status,
            'subject' => $pc->subject ? [
                'id' => $pc->subject->id,
                'subject_category_id' => $pc->subject->subject_category_id,
                'subject_category' => $pc->subject->subjectCategory ? [
                    'id' => $pc->subject->subjectCategory->id,
                    'code' => $pc->subject->subjectCategory->code,
                    'name' => $pc->subject->subjectCategory->name,
                ] : null,
                'code' => $pc->subject->code,
                'name' => $pc->subject->name,
                'credits' => $pc->subject->credits,
                'subject_type' => $pc->subject->subject_type,
                'status' => $pc->subject->status,
            ] : null,
        ])->values();

        return response()->json(['programme' => $programme, 'subjects' => $subjects]);
    }
}
