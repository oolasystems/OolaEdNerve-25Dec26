<?php
namespace App\Http\Controllers\Api;

use App\Http\Controllers\Concerns\RequiresAccountType;
use App\Http\Controllers\Controller;
use App\Models\Programme;
use App\Models\ProgrammeSubject;
use App\Models\Subject;
use App\Services\AuditService;
use App\Services\CurriculumPdfImportService;
use Illuminate\Http\Request;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class CurriculumPdfImportController extends Controller
{
    use RequiresAccountType;

    public function __construct(
        private readonly CurriculumPdfImportService $extractor,
        private readonly AuditService $audit
    ) {}


    public function preview(Request $request)
    {
        $this->ensureInstitutionAdmin($request);

        $validated = $request->validate([
            'extracted_text' => ['required', 'string', 'min:80', 'max:250000'],
        ]);

        $data = $this->extractor->extract($validated['extracted_text']);

        return response()->json([
            'data' => [
                'programme_name' => (string) ($data['programme_name'] ?? ''),
                'programme_code' => (string) ($data['programme_code'] ?? ''),
                'study_year' => $data['study_year'] ?? null,
                'curriculum_code' => (string) ($data['curriculum_code'] ?? 'DEFAULT'),
                'entry_type' => ($data['entry_type'] ?? 'regular') === 'lateral_entry' ? 'lateral_entry' : 'regular',
                'semesters' => $data['semesters'] ?? [],
            ],
        ]);
    }

    public function match(Request $request)
    {
        $this->ensureInstitutionAdmin($request);
        $validated = $request->validate(['courses' => ['required','array','min:1'], 'courses.*.course_code' => ['nullable','string','max:50'], 'courses.*.course_name' => ['required','string','max:200']]);
        $institutionId = $request->user()->institution_id;
        $courses = array_map(function ($course) use ($institutionId) {
            $code = trim((string)($course['course_code'] ?? ''));
            $name = trim((string)$course['course_name']);
            $match = $code !== '' ? Subject::where('institution_id',$institutionId)->where('code',$code)->first() : null;
            if (!$match) $match = Subject::where('institution_id',$institutionId)->whereRaw('LOWER(name) = ?', [mb_strtolower($name)])->first();
            return [...$course, 'subject_id'=>$match?->id, 'match_status'=>$match?'matched':'new', 'matched_subject'=>$match?['id'=>$match->id,'code'=>$match->code,'name'=>$match->name]:null, 'create_subject'=>!$match];
        }, $validated['courses']);
        return response()->json(['data'=>['courses'=>$courses]]);
    }

    public function commit(Request $request)
    {
        $this->ensureInstitutionAdmin($request);
        $validated = $request->validate([
            'programme_ids'=>['sometimes','array','max:100'],
            'programme_ids.*'=>['required','integer','distinct'],
            'programme_code'=>['nullable','string','max:50'],
            'study_year'=>['required','integer','min:1','max:10'],
            'curriculum_code'=>['required','string','max:40'],
            'entry_type'=>['required','in:regular,lateral_entry'],
            'courses'=>['required','array','min:1'],
            'courses.*.semester'=>['required','integer','min:1','max:20'],
            'courses.*.course_code'=>['required','string','max:50'],
            'courses.*.course_name'=>['required','string','max:200'],
            'courses.*.course_type'=>['nullable','string','max:30'],
            'courses.*.credits'=>['nullable','numeric','min:0','max:99.9'],
            'courses.*.subject_id'=>['nullable','integer'],
            'courses.*.create_subject'=>['required','boolean'],
            'courses.*.lecture_hours'=>['nullable','integer','min:0','max:99'],
            'courses.*.tutorial_hours'=>['nullable','integer','min:0','max:99'],
            'courses.*.practical_hours'=>['nullable','integer','min:0','max:99'],
            'courses.*.experiential_hours'=>['nullable','integer','min:0','max:99'],
            'courses.*.theory_marks'=>['nullable','numeric','min:0'],
            'courses.*.practical_marks'=>['nullable','numeric','min:0'],
            'courses.*.oral_marks'=>['nullable','numeric','min:0'],
            'courses.*.duration_weeks'=>['nullable','numeric','min:0'],
        ]);
        $institutionId = $request->user()->institution_id;
        $programmeIds = $validated['programme_ids'] ?? [];
        $programmes = collect();
        if ($programmeIds) {
            $programmes = Programme::where('institution_id',$institutionId)->whereIn('id',$programmeIds)->get();
            if ($programmes->count() !== count($programmeIds)) throw ValidationException::withMessages(['programme_ids'=>'One or more selected programmes are invalid for this institution.']);
        } elseif (!empty($validated['programme_code'])) {
            $programme = Programme::where('institution_id',$institutionId)
                ->where('code',trim($validated['programme_code']))->first();
            if ($programme) $programmes = collect([$programme]);
        }
        if ($programmes->isEmpty()) {
            throw ValidationException::withMessages(['programme_ids'=>'Select at least one target programme, or ensure the PDF contains a programme code matching an existing programme.']);
        }
        $createdSubjects = 0; $mapped = 0; $skipped = 0;
        DB::transaction(function () use ($validated,$institutionId,$programmes,$request,&$createdSubjects,&$mapped,&$skipped) {
            foreach ($validated['courses'] as $row) {
                $subject = null;
                if (!empty($row['subject_id'])) {
                    $subject = Subject::where('institution_id',$institutionId)->find($row['subject_id']);
                    if (!$subject) throw ValidationException::withMessages(['courses'=>'A selected subject does not belong to this institution.']);
                }
                if (!$subject) {
                    $subject = Subject::where('institution_id',$institutionId)->where('code',$row['course_code'])->first();
                }
                if (!$subject && $row['create_subject']) {
                    $subject = Subject::create([
                        'institution_id'=>$institutionId,
                        'code'=>$row['course_code'],
                        'name'=>$row['course_name'],
                        'credits'=>$row['credits'] ?? 3,
                        'subject_type'=>in_array(mb_strtolower((string) ($row['course_type'] ?? '')), ['practical', 'lab', 'laboratory'], true)
                            || str_contains(mb_strtolower((string) ($row['course_type'] ?? '')), 'practical')
                            || str_contains(mb_strtolower((string) ($row['course_type'] ?? '')), 'laboratory')
                            ? 'practical'
                            : 'theory',
                        'status'=>'active',
                    ]);
                    $createdSubjects++;
                }
                if (!$subject) throw ValidationException::withMessages(['courses'=>'Select an existing subject or allow creation for every unmatched course.']);
                foreach ($programmes as $programme) {
                    // programme_subjects is unique by institution + programme +
                    // subject + semester (ps_programme_subject_semester_unique).
                    // curriculum_code and entry_type are deliberately not part of
                    // that key, so checking them here caused duplicate-key 500s
                    // when the same subject/semester existed under another
                    // curriculum, and wrongly skipped a legitimate mapping in a
                    // different semester. Match the database key exactly.
                    $exists = ProgrammeSubject::where('institution_id',$institutionId)->where('programme_id',$programme->id)
                        ->where('subject_id',$subject->id)->where('semester',$row['semester'])->exists();
                    if ($exists) { $skipped++; continue; }
                    try {
                        $course = ProgrammeSubject::create([
                        'institution_id'=>$institutionId,'programme_id'=>$programme->id,'subject_id'=>$subject->id,
                        'semester'=>$row['semester'],'study_year'=>$validated['study_year'],
                        'entry_type'=>$validated['entry_type'],'curriculum_code'=>$validated['curriculum_code'],
                        'lecture_hours'=>$row['lecture_hours'] ?? 0,'tutorial_hours'=>$row['tutorial_hours'] ?? 0,
                        'practical_hours'=>$row['practical_hours'] ?? 0,'experiential_hours'=>$row['experiential_hours'] ?? 0,
                        'theory_marks'=>$row['theory_marks'] ?? null,'practical_marks'=>$row['practical_marks'] ?? null,
                        'oral_marks'=>$row['oral_marks'] ?? null,'duration_weeks'=>$row['duration_weeks'] ?? null,
                        'credit_override'=>$row['credits'] ?? null,'requirement_type'=>'core','status'=>'active',
                    ]);
                    } catch (UniqueConstraintViolationException) {
                        // A concurrent import created the same mapping between
                        // the existence check and this insert; treat it exactly
                        // like an existing mapping instead of failing the batch.
                        $skipped++;
                        continue;
                    }
                    $mapped++;
                    $this->audit->record($request,event:'programme_subject.created_from_pdf',module:'academic',subject:$course,newValues:$course->toArray(),institutionId:$institutionId);
                }
            }
        });
        $message = sprintf(
            'PDF course structure processed: %d subject(s) created, %d mapping(s) created, %d existing mapping(s) skipped.',
            $createdSubjects,
            $mapped,
            $skipped
        );

        return response()->json(['message'=>$message,'data'=>[
            'subjects_created'=>$createdSubjects,'mappings_created'=>$mapped,'existing_mappings_skipped'=>$skipped,
        ]]);
    }
}
