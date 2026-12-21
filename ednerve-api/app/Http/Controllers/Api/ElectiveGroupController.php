<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Concerns\RequiresAccountType;
use App\Http\Controllers\Controller;
use App\Models\ElectiveGroup;
use App\Models\Programme;
use App\Models\ProgrammeSubject;
use App\Services\AuditService;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class ElectiveGroupController extends Controller
{
    use RequiresAccountType;

    public function __construct(
        private readonly AuditService $audit
    ) {}

    public function index(Request $request)
    {
        $institutionId = $request->user()->institution_id;

        $query = ElectiveGroup::where('institution_id', $institutionId)
            ->with(['programme:id,code,name,level', 'programmeSubjects.subject:id,code,name,credits'])
            ->orderBy('programme_id')
            ->orderBy('semester')
            ->orderBy('code');

        if ($programmeId = $request->query('programme_id')) {
            $query->where('programme_id', (int) $programmeId);
        }

        if ($semester = $request->query('semester')) {
            $query->where('semester', (int) $semester);
        }

        if ($entryType = $request->query('entry_type')) {
            abort_unless(in_array($entryType, ProgrammeSubject::ENTRY_TYPES, true), 422, 'Invalid curriculum entry type.');
            $query->where('entry_type', $entryType);
        }

        if ($curriculumCode = $request->query('curriculum_code')) {
            $query->where('curriculum_code', $curriculumCode);
        }

        return response()->json(['groups' => $query->get()]);
    }

    public function store(Request $request)
    {
        $this->ensureInstitutionAdmin($request);

        $institutionId = $request->user()->institution_id;
        $validated = $request->validate([
            'programme_id' => ['required', 'integer', 'min:1'],
            'semester' => ['required', 'integer', 'min:1', 'max:20'],
            'entry_type' => ['sometimes', Rule::in(ProgrammeSubject::ENTRY_TYPES)],
            'curriculum_code' => ['sometimes', 'string', 'max:40'],
            'code' => ['required', 'string', 'max:30'],
            'name' => ['required', 'string', 'max:200'],
            'required_choices' => ['sometimes', 'integer', 'min:1', 'max:50'],
        ]);

        $programme = Programme::where('institution_id', $institutionId)->findOrFail((int) $validated['programme_id']);

        $exists = ElectiveGroup::where('institution_id', $institutionId)
            ->where('programme_id', $programme->id)
            ->where('semester', (int) $validated['semester'])
            ->where('entry_type', $validated['entry_type'] ?? 'regular')
            ->where('curriculum_code', $validated['curriculum_code'] ?? 'DEFAULT')
            ->where('code', $validated['code'])
            ->exists();

        abort_if($exists, 422, 'An elective group with this code already exists for the programme and semester.');

        $group = ElectiveGroup::create([
            'institution_id' => $institutionId,
            'programme_id' => $programme->id,
            'semester' => (int) $validated['semester'],
            'entry_type' => $validated['entry_type'] ?? 'regular',
            'curriculum_code' => $validated['curriculum_code'] ?? 'DEFAULT',
            'code' => $validated['code'],
            'name' => $validated['name'],
            'required_choices' => $validated['required_choices'] ?? 1,
            'status' => 'active',
        ]);

        $this->audit->record(
            $request,
            event: 'elective_group.created',
            module: 'institution',
            subject: $group,
            newValues: $group->toArray(),
            institutionId: $institutionId,
        );

        return response()->json([
            'message' => 'Elective group created.',
            'group' => $group->load(['programme:id,code,name,level', 'programmeSubjects.subject:id,code,name,credits']),
        ], 201);
    }

    public function update(Request $request, int $id)
    {
        $this->ensureInstitutionAdmin($request);

        $institutionId = $request->user()->institution_id;
        $validated = $request->validate([
            'name' => ['sometimes', 'string', 'max:200'],
            'required_choices' => ['sometimes', 'integer', 'min:1', 'max:50'],
            'status' => ['sometimes', 'string', Rule::in(['active', 'inactive'])],
        ]);

        $group = ElectiveGroup::where('institution_id', $institutionId)->findOrFail($id);

        $before = $group->toArray();
        $group->update($validated);

        $this->audit->record(
            $request,
            event: 'elective_group.updated',
            module: 'institution',
            subject: $group,
            oldValues: $before,
            newValues: $group->fresh()->toArray(),
            institutionId: $institutionId,
        );

        return response()->json([
            'message' => 'Elective group updated.',
            'group' => $group->fresh()->load(['programme:id,code,name,level', 'programmeSubjects.subject:id,code,name,credits']),
        ]);
    }

    public function destroy(Request $request, int $id)
    {
        $this->ensureInstitutionAdmin($request);

        $institutionId = $request->user()->institution_id;

        $group = ElectiveGroup::where('institution_id', $institutionId)->findOrFail($id);

        $before = $group->toArray();
        $group->update(['status' => 'inactive']);

        $this->audit->record(
            $request,
            event: 'elective_group.deactivated',
            module: 'institution',
            subject: $group,
            oldValues: $before,
            newValues: ['status' => 'inactive'],
            institutionId: $institutionId,
        );

        return response()->json(['message' => 'Elective group deactivated.']);
    }

    public function attachSubject(Request $request, int $id)
    {
        $this->ensureInstitutionAdmin($request);

        $institutionId = $request->user()->institution_id;
        $validated = $request->validate([
            'programme_subject_id' => ['required', 'integer', 'min:1'],
        ]);

        $group = ElectiveGroup::where('institution_id', $institutionId)->findOrFail($id);

        $programmeSubject = ProgrammeSubject::where('institution_id', $institutionId)
            ->where('programme_id', $group->programme_id)
            ->where('semester', $group->semester)
            ->where('entry_type', $group->entry_type)
            ->where('curriculum_code', $group->curriculum_code)
            ->where('requirement_type', 'elective')
            ->findOrFail((int) $validated['programme_subject_id']);

        if ($group->programmeSubjects()->where('programme_subject_id', $programmeSubject->id)->exists()) {
            return response()->json(['message' => 'Subject already in the elective group.'], 200);
        }

        $group->programmeSubjects()->attach($programmeSubject->id, [
            'institution_id' => $institutionId,
            'programme_id' => $group->programme_id,
        ]);

        $this->audit->record(
            $request,
            event: 'elective_group.subject_attached',
            module: 'institution',
            subject: $group,
            newValues: ['programme_subject_id' => $programmeSubject->id, 'subject_id' => $programmeSubject->subject_id],
            institutionId: $institutionId,
        );

        return response()->json([
            'message' => 'Subject attached to elective group.',
            'group' => $group->fresh()->load(['programme:id,code,name,level', 'programmeSubjects.subject:id,code,name,credits']),
        ], 201);
    }

    public function detachSubject(Request $request, int $id, int $programmeSubjectId)
    {
        $this->ensureInstitutionAdmin($request);

        $institutionId = $request->user()->institution_id;

        $group = ElectiveGroup::where('institution_id', $institutionId)->findOrFail($id);

        $programmeSubject = ProgrammeSubject::where('institution_id', $institutionId)
            ->where('programme_id', $group->programme_id)
            ->where('semester', $group->semester)
            ->where('entry_type', $group->entry_type)
            ->where('curriculum_code', $group->curriculum_code)
            ->findOrFail($programmeSubjectId);

        $group->programmeSubjects()->detach($programmeSubject->id);

        $this->audit->record(
            $request,
            event: 'elective_group.subject_detached',
            module: 'institution',
            subject: $group,
            oldValues: ['programme_subject_id' => $programmeSubject->id, 'subject_id' => $programmeSubject->subject_id],
            institutionId: $institutionId,
        );

        return response()->json([
            'message' => 'Subject detached from elective group.',
            'group' => $group->fresh()->load(['programme:id,code,name,level', 'programmeSubjects.subject:id,code,name,credits']),
        ]);
    }
}
