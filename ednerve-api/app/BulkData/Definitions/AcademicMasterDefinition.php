<?php
namespace App\BulkData\Definitions;

use App\Models\{User,Faculty,School,AcademicUnit,Programme,Subject,SubjectCategory,ProgrammeSubject};
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/** Institution-scoped insert-only adapters for the Academic Master data catalogue. */
class AcademicMasterDefinition extends AbstractInstitutionBulkDataDefinition
{
    public function __construct(private readonly string $resource) {}
    protected function modelClass(): string { return $this->config()['model']; }
    public function key(): string { return $this->resource; }
    public function label(): string { return $this->config()['label']; }
    public function columns(): array { return $this->config()['columns']; }
    public function exampleRow(): array { return $this->config()['example']; }

    private function config(): array
    {
        $common = ['status'=>['label'=>'Status','type'=>'text','required'=>false,'description'=>'active or inactive; defaults to active.']];
        return match ($this->resource) {
            'faculties' => ['model'=>Faculty::class,'label'=>'Faculties','columns'=>[
                'code'=>['label'=>'Faculty Code','required'=>true], 'name'=>['label'=>'Faculty Name','required'=>true], ...$common,
            ],'example'=>['code'=>'SCI','name'=>'Faculty of Science','status'=>'active']],
            'schools' => ['model'=>School::class,'label'=>'Schools','columns'=>[
                'faculty_code'=>['label'=>'Parent Faculty Code','required'=>false,'description'=>'Leave blank for institution-level school.'], 'code'=>['label'=>'School Code','required'=>true], 'name'=>['label'=>'School Name','required'=>true], ...$common,
            ],'example'=>['faculty_code'=>'SCI','code'=>'SOCS','name'=>'School of Computer Science','status'=>'active']],
            'academic_units' => ['model'=>AcademicUnit::class,'label'=>'Departments / Academic Units','columns'=>[
                'faculty_code'=>['label'=>'Faculty Code','required'=>false], 'school_code'=>['label'=>'School Code','required'=>false], 'unit_type'=>['label'=>'Unit Type','required'=>true,'description'=>'department, centre, office, division or other'], 'code'=>['label'=>'Unit Code','required'=>true], 'name'=>['label'=>'Unit Name','required'=>true], 'description'=>['label'=>'Description','required'=>false], ...$common,
            ],'example'=>['faculty_code'=>'SCI','school_code'=>'SOCS','unit_type'=>'department','code'=>'CSE','name'=>'Computer Science and Engineering','description'=>'','status'=>'active']],
            'programmes' => ['model'=>Programme::class,'label'=>'Programmes','columns'=>[
                'academic_unit_code'=>['label'=>'Department / Unit Code','required'=>false], 'code'=>['label'=>'Programme Code','required'=>true], 'name'=>['label'=>'Programme Name','required'=>true], 'level'=>['label'=>'Level','required'=>true,'description'=>'UG, PG or PHD'], 'duration_semesters'=>['label'=>'Duration (Semesters)','type'=>'number','required'=>true], ...$common,
            ],'example'=>['academic_unit_code'=>'CSE','code'=>'BTECHCSE','name'=>'Bachelor of Technology in Computer Science','level'=>'UG','duration_semesters'=>8,'status'=>'active']],
            'subjects' => ['model'=>Subject::class,'label'=>'Subjects','columns'=>[
                'academic_unit_code'=>['label'=>'Department / Unit Code','required'=>false], 'subject_category_code'=>['label'=>'Subject Category Code','required'=>false], 'code'=>['label'=>'Subject Code','required'=>true], 'name'=>['label'=>'Subject Name','required'=>true], 'credits'=>['label'=>'Credits','type'=>'number','required'=>false], 'subject_type'=>['label'=>'Subject Type','required'=>false,'description'=>'theory or practical'], ...$common,
            ],'example'=>['academic_unit_code'=>'CSE','subject_category_code'=>'CORE','code'=>'CS101','name'=>'Programming Fundamentals','credits'=>3,'subject_type'=>'theory','status'=>'active']],
            'programme_course_structures' => ['model'=>ProgrammeSubject::class,'label'=>'Programme Course Structures','columns'=>[
                'programme_code'=>['label'=>'Programme Code','required'=>true], 'subject_code'=>['label'=>'Subject Code','required'=>true], 'semester'=>['label'=>'Semester','type'=>'number','required'=>true], 'entry_type'=>['label'=>'Entry Type','required'=>false,'description'=>'regular or lateral_entry'], 'curriculum_code'=>['label'=>'Curriculum Group Code','required'=>false,'description'=>'Identifies an independent curriculum pattern/group, e.g. GROUP_A or GROUP_B. The same Subject Master may appear in multiple groups and in different semesters. Defaults to DEFAULT when omitted.'], 'lecture_hours'=>['label'=>'Lecture Hours','type'=>'number'], 'tutorial_hours'=>['label'=>'Tutorial Hours','type'=>'number'], 'practical_hours'=>['label'=>'Practical Hours','type'=>'number'], 'experiential_hours'=>['label'=>'Experiential Hours','type'=>'number'], 'theory_marks'=>['label'=>'Theory Marks','type'=>'number'], 'practical_marks'=>['label'=>'Practical Marks','type'=>'number'], 'oral_marks'=>['label'=>'Oral Marks','type'=>'number'], 'duration_weeks'=>['label'=>'Duration Weeks','type'=>'number'], 'requirement_type'=>['label'=>'Requirement Type','required'=>false,'description'=>'core or elective'], 'position'=>['label'=>'Position','type'=>'number'], 'credit_override'=>['label'=>'Credit Override','type'=>'number'], 'teaching_hours'=>['label'=>'Teaching Hours','type'=>'number'], ...$common,
            ],'example'=>['programme_code'=>'BTECHCSE','subject_code'=>'CS101','semester'=>1,'entry_type'=>'regular','curriculum_code'=>'GROUP_A','lecture_hours'=>3,'tutorial_hours'=>1,'practical_hours'=>0,'experiential_hours'=>0,'theory_marks'=>100,'practical_marks'=>'','oral_marks'=>'','duration_weeks'=>'','requirement_type'=>'core','position'=>1,'credit_override'=>'','teaching_hours'=>4,'status'=>'active']],
            default => throw new \InvalidArgumentException('Unknown academic bulk resource.'),
        };
    }

    public function referenceData(User $user): array
    {
        $id=$user->institution_id;
        return match ($this->resource) {
            'schools' => ['faculty_codes'=>Faculty::where('institution_id',$id)->orderBy('code')->pluck('code')->all()],
            'academic_units' => ['faculty_codes'=>Faculty::where('institution_id',$id)->orderBy('code')->pluck('code')->all(),'school_codes'=>School::where('institution_id',$id)->orderBy('code')->pluck('code')->all()],
            'programmes' => ['academic_unit_codes'=>AcademicUnit::where('institution_id',$id)->orderBy('code')->pluck('code')->all()],
            'subjects' => ['academic_unit_codes'=>AcademicUnit::where('institution_id',$id)->orderBy('code')->pluck('code')->all(),'subject_category_codes'=>SubjectCategory::where('institution_id',$id)->orderBy('code')->pluck('code')->all()],
            'programme_course_structures' => ['programme_codes'=>Programme::where('institution_id',$id)->orderBy('code')->pluck('code')->all(),'subject_codes'=>Subject::where('institution_id',$id)->orderBy('code')->pluck('code')->all()],
            default => [],
        };
    }

    public function validateRow(array $row, User $user): array
    {
        $errors=[]; $id=$user->institution_id; $v=fn($k)=>trim((string)($row[$k]??''));
        foreach (['code','name'] as $field) if (in_array($field,array_keys($this->columns()),true) && $v($field)==='') $errors[]="{$field} is required.";
        if (isset($this->columns()['code']) && mb_strlen($v('code')) > 50) $errors[]='code must not exceed 50 characters.';
        if (isset($this->columns()['name']) && mb_strlen($v('name')) > ($this->resource === 'faculties' || $this->resource === 'schools' || $this->resource === 'academic_units' ? 150 : 200)) $errors[]='name exceeds the maximum allowed length.';
        $code=$v('code');
        if ($code!=='' && in_array($this->resource,['faculties','schools','academic_units','programmes','subjects'],true)) {
            $model=$this->modelClass(); if ($model::where('institution_id',$id)->where('code',$code)->exists()) $errors[]="Code '{$code}' already exists in this institution.";
        }
        $exists=fn($model,$field,$value)=>$value!=='' && !$model::where('institution_id',$id)->where('code',$value)->exists();
        if ($this->resource==='schools' && $exists(Faculty::class,'code',$v('faculty_code'))) $errors[]='faculty_code was not found in this institution.';
        if ($this->resource==='academic_units') {
            if (!in_array($v('unit_type'),['department','centre','office','division','other'],true)) $errors[]='unit_type must be department, centre, office, division or other.';
            if ($exists(Faculty::class,'code',$v('faculty_code'))) $errors[]='faculty_code was not found in this institution.';
            if ($exists(School::class,'code',$v('school_code'))) $errors[]='school_code was not found in this institution.';
            if ($v('school_code') !== '' && $v('faculty_code') !== '') {
                $schoolRecord = School::where('institution_id',$id)->where('code',$v('school_code'))->first();
                $facultyRecord = Faculty::where('institution_id',$id)->where('code',$v('faculty_code'))->first();
                if ($schoolRecord && $facultyRecord && $schoolRecord->faculty_id && (int)$schoolRecord->faculty_id !== (int)$facultyRecord->id) $errors[]='school_code does not belong to the supplied faculty_code.';
            }
        }
        if ($this->resource==='programmes') {
            if (!in_array(strtoupper($v('level')),['UG','PG','PHD'],true)) $errors[]='level must be UG, PG or PHD.';
            if (!is_numeric($row['duration_semesters']??null) || (int)$row['duration_semesters']<1 || (int)$row['duration_semesters']>20) $errors[]='duration_semesters must be between 1 and 20.';
            if ($exists(AcademicUnit::class,'code',$v('academic_unit_code'))) $errors[]='academic_unit_code was not found in this institution.';
        }
        if ($this->resource==='subjects') {
            if (($row['credits']??'')!=='' && (!is_numeric($row['credits']) || (float)$row['credits']<0 || (float)$row['credits']>99.9)) $errors[]='credits must be between 0 and 99.9.';
            if (!in_array($v('subject_type')?:'theory',['theory','practical'],true)) $errors[]='subject_type must be theory or practical.';
            if ($exists(AcademicUnit::class,'code',$v('academic_unit_code'))) $errors[]='academic_unit_code was not found in this institution.';
            if ($exists(SubjectCategory::class,'code',$v('subject_category_code'))) $errors[]='subject_category_code was not found in this institution.';
        }
        if ($this->resource==='programme_course_structures') {
            $curriculumCode = strtoupper($v('curriculum_code') ?: 'DEFAULT');
            if (mb_strlen($curriculumCode) > 40) $errors[]='curriculum_code (curriculum group code) must not exceed 40 characters.';
            if (!preg_match('/^[A-Z0-9][A-Z0-9._-]*$/', $curriculumCode)) $errors[]='curriculum_code must use letters, numbers, dots, underscores or hyphens and start with a letter or number.';
            $p=Programme::where('institution_id',$id)->where('code',$v('programme_code'))->first();
            $s=Subject::where('institution_id',$id)->where('code',$v('subject_code'))->first();
            if (!$p) $errors[]='programme_code was not found in this institution.';
            if (!$s) $errors[]='subject_code was not found in this institution.';
            if (!is_numeric($row['semester']??null) || (int)$row['semester']<1 || ($p && (int)$row['semester']>$p->duration_semesters)) $errors[]='semester is outside the programme duration.';
            if (!in_array($v('entry_type')?:'regular',['regular','lateral_entry'],true)) $errors[]='entry_type must be regular or lateral_entry.';
            if (!in_array($v('requirement_type')?:'core',['core','elective'],true)) $errors[]='requirement_type must be core or elective.';
            foreach (['lecture_hours','tutorial_hours','practical_hours','experiential_hours'] as $hoursField) { if (!is_numeric($row[$hoursField]??0) || (int)($row[$hoursField]??0)<0 || (int)($row[$hoursField]??0)>80) $errors[] = $hoursField.' must be between 0 and 80.'; }
            foreach (['theory_marks','practical_marks','oral_marks'] as $marksField) { if (($row[$marksField]??'')!=='' && (!is_numeric($row[$marksField]) || (float)$row[$marksField]<0 || (float)$row[$marksField]>99999.99)) $errors[] = $marksField.' must be between 0 and 99999.99.'; }
            if (($row['duration_weeks']??'')!=='' && (!is_numeric($row['duration_weeks']) || (float)$row['duration_weeks']<0 || (float)$row['duration_weeks']>999.9)) $errors[]='duration_weeks must be between 0 and 999.9.';
            if (($row['credit_override']??'')!=='' && (!is_numeric($row['credit_override']) || (float)$row['credit_override']<0 || (float)$row['credit_override']>99.9)) $errors[]='credit_override must be between 0 and 99.9.';
            if (($row['teaching_hours']??'')!=='' && (!is_numeric($row['teaching_hours']) || (int)$row['teaching_hours']<0 || (int)$row['teaching_hours']>65535)) $errors[]='teaching_hours must be between 0 and 65535.';
            if (($row['position']??'')!=='' && (!is_numeric($row['position']) || (int)$row['position']<0 || (int)$row['position']>255)) $errors[]='position must be between 0 and 255.';
            if ($p && $s && ProgrammeSubject::where('institution_id',$id)->where('programme_id',$p->id)->where('subject_id',$s->id)->where('entry_type',$v('entry_type')?:'regular')->where('curriculum_code',strtoupper($v('curriculum_code')?:'DEFAULT'))->exists()) $errors[]='This subject is already mapped to this programme and curriculum group. Use a different group code only when it represents a genuinely separate curriculum.';
        }
        if (!in_array($v('status')?:'active',['active','inactive'],true)) $errors[]='status must be active or inactive.';
        return $errors;
    }

    public function exportQuery(User $user): Builder
    {
        $q=parent::exportQuery($user);
        return match ($this->resource) {
            'schools' => $q->with('faculty'), 'academic_units' => $q->with(['faculty','school']), 'programmes' => $q->with('academicUnit'), 'subjects' => $q->with(['academicUnit','subjectCategory']), 'programme_course_structures' => $q->with(['programme','subject']), default => $q,
        };
    }
    public function exportRow($r): array
    {
        $data=$r->toArray();
        return match ($this->resource) {
            'schools' => ['faculty_code'=>$r->faculty?->code,'code'=>$r->code,'name'=>$r->name,'status'=>$r->status],
            'academic_units' => ['faculty_code'=>$r->faculty?->code,'school_code'=>$r->school?->code,'unit_type'=>$r->unit_type,'code'=>$r->code,'name'=>$r->name,'description'=>$r->description,'status'=>$r->status],
            'programmes' => ['academic_unit_code'=>$r->academicUnit?->code,'code'=>$r->code,'name'=>$r->name,'level'=>$r->level,'duration_semesters'=>$r->duration_semesters,'status'=>$r->status],
            'subjects' => ['academic_unit_code'=>$r->academicUnit?->code,'subject_category_code'=>$r->subjectCategory?->code,'code'=>$r->code,'name'=>$r->name,'credits'=>$r->credits,'subject_type'=>$r->subject_type,'status'=>$r->status],
            'programme_course_structures' => ['programme_code'=>$r->programme?->code,'subject_code'=>$r->subject?->code,'semester'=>$r->semester,'entry_type'=>$r->entry_type,'curriculum_code'=>$r->curriculum_code,'lecture_hours'=>$r->lecture_hours,'tutorial_hours'=>$r->tutorial_hours,'practical_hours'=>$r->practical_hours,'experiential_hours'=>$r->experiential_hours,'theory_marks'=>$r->theory_marks,'practical_marks'=>$r->practical_marks,'oral_marks'=>$r->oral_marks,'duration_weeks'=>$r->duration_weeks,'requirement_type'=>$r->requirement_type,'position'=>$r->position,'credit_override'=>$r->credit_override,'teaching_hours'=>$r->teaching_hours,'status'=>$r->status],
            default => ['code'=>$r->code,'name'=>$r->name,'status'=>$r->status],
        };
    }
    public function importRow(array $row, User $user): ?Model
    {
        $id=$user->institution_id; $v=fn($k)=>trim((string)($row[$k]??'')); $nullable=fn($k)=>($row[$k]??'')===''?null:$row[$k]; $status=$v('status')?:'active';
        $faculty=fn()=> $v('faculty_code')!=='' ? Faculty::where('institution_id',$id)->where('code',$v('faculty_code'))->firstOrFail()->id : null;
        $schoolRecord= $v('school_code')!=='' ? School::where('institution_id',$id)->where('code',$v('school_code'))->firstOrFail() : null;
        $school=fn()=> $schoolRecord?->id;
        $facultyId=fn()=> $v('faculty_code')!=='' ? $faculty() : ($schoolRecord?->faculty_id);
        $unit=fn()=> $v('academic_unit_code')!=='' ? AcademicUnit::where('institution_id',$id)->where('code',$v('academic_unit_code'))->firstOrFail()->id : null;
        return match ($this->resource) {
            'faculties' => Faculty::create(['institution_id'=>$id,'code'=>$v('code'),'name'=>$v('name'),'status'=>$status]),
            'schools' => School::create(['institution_id'=>$id,'faculty_id'=>$faculty(),'code'=>$v('code'),'name'=>$v('name'),'status'=>$status]),
            'academic_units' => AcademicUnit::create(['institution_id'=>$id,'faculty_id'=>$facultyId(),'school_id'=>$school(),'unit_type'=>$v('unit_type'),'code'=>$v('code'),'name'=>$v('name'),'description'=>$v('description')?:null,'status'=>$status]),
            'programmes' => Programme::create(['institution_id'=>$id,'academic_unit_id'=>$unit(),'code'=>$v('code'),'name'=>$v('name'),'level'=>strtoupper($v('level')),'duration_semesters'=>(int)$row['duration_semesters'],'status'=>$status]),
            'subjects' => Subject::create(['institution_id'=>$id,'academic_unit_id'=>$unit(),'subject_category_id'=>$v('subject_category_code')!==''?SubjectCategory::where('institution_id',$id)->where('code',$v('subject_category_code'))->firstOrFail()->id:null,'code'=>$v('code'),'name'=>$v('name'),'credits'=>(($row['credits']??'')==='')?3.0:(float)$row['credits'],'subject_type'=>$v('subject_type')?:'theory','status'=>$status]),
            'programme_course_structures' => ProgrammeSubject::create(['institution_id'=>$id,'programme_id'=>Programme::where('institution_id',$id)->where('code',$v('programme_code'))->firstOrFail()->id,'subject_id'=>Subject::where('institution_id',$id)->where('code',$v('subject_code'))->firstOrFail()->id,'semester'=>(int)$row['semester'],'entry_type'=>$v('entry_type')?:'regular','curriculum_code'=>strtoupper($v('curriculum_code')?:'DEFAULT'),'lecture_hours'=>(int)($row['lecture_hours']??0),'tutorial_hours'=>(int)($row['tutorial_hours']??0),'practical_hours'=>(int)($row['practical_hours']??0),'experiential_hours'=>(int)($row['experiential_hours']??0),'theory_marks'=>$nullable('theory_marks'),'practical_marks'=>$nullable('practical_marks'),'oral_marks'=>$nullable('oral_marks'),'duration_weeks'=>$nullable('duration_weeks'),'requirement_type'=>$v('requirement_type')?:'core','position'=>(int)($row['position']??0),'credit_override'=>$nullable('credit_override'),'teaching_hours'=>$nullable('teaching_hours'),'status'=>$status]),
            default => throw new \InvalidArgumentException('Unsupported academic bulk resource.'),
        };
    }
    public function rowIdentity(array $row): ?string
    {
        return match ($this->resource) {
            'programme_course_structures' => implode('|',array_map(fn($k)=>strtolower(trim((string)($row[$k]??''))),['programme_code','subject_code','entry_type','curriculum_code'])),
            default => strtolower(trim((string)($row['code']??''))) ?: null,
        };
    }
}
