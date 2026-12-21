<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Concerns\RequiresAccountType;
use App\Http\Controllers\Controller;
use App\Http\Requests\StoreProgrammeSubjectRequest;
use App\Http\Requests\UpdateProgrammeSubjectRequest;
use App\Models\Programme;
use App\Models\ProgrammeSubject;
use App\Models\Subject;
use App\Services\AuditService;
use Illuminate\Http\Request;

class ProgrammeSubjectController extends Controller
{
    use RequiresAccountType;

    public function __construct(
        private readonly AuditService $audit
    ) {}

    /**
     * Map a subject to a programme.
     */
    public function store(StoreProgrammeSubjectRequest $request)
    {
        $this->ensureInstitutionAdmin($request);

        $institutionId = $request->user()->institution_id;
        $validated = $request->validated();

        $programme = Programme::where('institution_id', $institutionId)
            ->findOrFail($validated['programme_id']);
        $subject = Subject::where('institution_id', $institutionId)
            ->findOrFail($validated['subject_id']);

        abort_if(
            $programme->programmeSubjects()
                ->where('subject_id', $subject->id)
                ->where('entry_type', $validated['entry_type'] ?? 'regular')
                ->where('curriculum_code', $validated['curriculum_code'] ?? 'DEFAULT')
                ->exists(),
            422,
            'This subject is already mapped to the programme.'
        );

        // The database also enforces one mapping per programme + subject +
        // semester (ps_programme_subject_semester_unique) regardless of the
        // curriculum code, so guard that key explicitly to return a validation
        // error instead of a duplicate-key 500.
        abort_if(
            $programme->programmeSubjects()
                ->where('subject_id', $subject->id)
                ->where('semester', $validated['semester'])
                ->exists(),
            422,
            'This subject is already mapped to the programme for this semester.'
        );

        $position = $validated['position'] ?? (
            $programme->programmeSubjects()
                ->where('semester', $validated['semester'])
                ->where('entry_type', $validated['entry_type'] ?? 'regular')
                ->where('curriculum_code', $validated['curriculum_code'] ?? 'DEFAULT')
                ->max('position') + 1
        );

        $course = ProgrammeSubject::create([
            'institution_id' => $institutionId,
            'programme_id' => $programme->id,
            'subject_id' => $subject->id,
            'semester' => $validated['semester'],
            'entry_type' => $validated['entry_type'] ?? 'regular',
            'curriculum_code' => $validated['curriculum_code'] ?? 'DEFAULT',
            'lecture_hours' => $validated['lecture_hours'] ?? 0,
            'tutorial_hours' => $validated['tutorial_hours'] ?? 0,
            'practical_hours' => $validated['practical_hours'] ?? 0,
            'experiential_hours' => $validated['experiential_hours'] ?? 0,
            'theory_marks' => $validated['theory_marks'] ?? null,
            'practical_marks' => $validated['practical_marks'] ?? null,
            'oral_marks' => $validated['oral_marks'] ?? null,
            'duration_weeks' => $validated['duration_weeks'] ?? null,
            'credit_override' => $validated['credit_override'] ?? null,
            'teaching_hours' => $validated['teaching_hours'] ?? null,
            'requirement_type' => $validated['requirement_type'] ?? 'core',
            'position' => $position,
            'status' => $validated['status'] ?? 'active',
        ]);

        $this->audit->record(
            $request,
            event: 'programme_subject.created',
            module: 'institution',
            subject: $course->load('subject'),
            newValues: $course->toArray(),
            institutionId: $institutionId,
        );

        return response()->json([
            'message' => 'Subject mapped to programme successfully.',
            'assignment' => $course->load('subject'),
        ], 201);
    }

    /**
     * Update semester/type/position/status of a mapping.
     */
    public function update(UpdateProgrammeSubjectRequest $request, int $id)
    {
        $this->ensureInstitutionAdmin($request);

        $institutionId = $request->user()->institution_id;

        $course = ProgrammeSubject::where('institution_id', $institutionId)
            ->findOrFail($id);

        $before = $course->toArray();
        $course->update($request->validated());

        $this->audit->record(
            $request,
            event: 'programme_subject.updated',
            module: 'institution',
            subject: $course,
            oldValues: $before,
            newValues: $course->fresh()?->toArray(),
            institutionId: $institutionId,
        );

        return response()->json([
            'message' => 'Course mapping updated successfully.',
            'assignment' => $course->fresh(['subject']),
        ]);
    }

    /**
     * Remove a subject mapping from a programme.
     */
    public function destroy(Request $request, int $id)
    {
        $this->ensureInstitutionAdmin($request);

        $institutionId = $request->user()->institution_id;

        $course = ProgrammeSubject::where('institution_id', $institutionId)
            ->findOrFail($id);

        $before = $course->load('subject')->toArray();
        $course->delete();

        $this->audit->record(
            $request,
            event: 'programme_subject.deleted',
            module: 'institution',
            subject: $course,
            oldValues: $before,
            institutionId: $institutionId,
        );

        return response()->json([
            'message' => 'Subject removed from programme.',
        ]);
    }
}
