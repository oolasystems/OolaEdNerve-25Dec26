<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class AdmissionFormBuilderController extends Controller
{
    private function institutionId(Request $request): int
    {
        abort_unless($request->user()?->isInstitutionUser(), 403, 'Institution account required.');
        return (int) $request->user()->institution_id;
    }

    private function canView(Request $request): void
    {
        $user = $request->user();
        if ($user?->isInstitutionAdmin()) return;
        $allowed = DB::table('user_role_assignments as ura')
            ->join('roles as r', 'r.id', '=', 'ura.role_id')
            ->join('role_permission as rp', 'rp.role_id', '=', 'r.id')
            ->join('permissions as p', 'p.id', '=', 'rp.permission_id')
            ->where('ura.user_id', $user->id)->where('ura.institution_id', $user->institution_id)
            ->where('ura.status', 'active')->where('r.status', 'active')->where('p.status', 'active')
            ->where('p.code', 'admissions.forms.view')->exists();
        abort_unless($allowed, 403, 'You do not have permission to view admission forms.');
    }

    private function canManage(Request $request): void
    {
        $user = $request->user();
        if ($user?->isInstitutionAdmin()) return;
        $allowed = DB::table('user_role_assignments as ura')
            ->join('roles as r', 'r.id', '=', 'ura.role_id')
            ->join('role_permission as rp', 'rp.role_id', '=', 'r.id')
            ->join('permissions as p', 'p.id', '=', 'rp.permission_id')
            ->where('ura.user_id', $user->id)->where('ura.institution_id', $user->institution_id)
            ->where('ura.status', 'active')->where('r.status', 'active')->where('p.status', 'active')
            ->where('p.code', 'admissions.forms.manage')->exists();
        abort_unless($allowed, 403, 'You do not have permission to manage admission forms.');
    }

    public function index(Request $request): JsonResponse
    {
        $this->canView($request);
        $institutionId = $this->institutionId($request);
        $templates = DB::table('admission_form_templates as t')
            ->leftJoin('programmes as p', function ($join) { $join->on('p.id','=','t.programme_id')->on('p.institution_id','=','t.institution_id'); })
            ->leftJoin('admission_intakes as i', function ($join) { $join->on('i.id','=','t.intake_id')->on('i.institution_id','=','t.institution_id'); })
            ->where('t.institution_id', $institutionId)
            ->orderBy('t.name')->get(['t.id','t.code','t.name','t.description','t.status','t.admission_level','t.programme_id','t.intake_id','p.code as programme_code','p.name as programme_name','p.level as programme_level','i.name as intake_name']);
        foreach ($templates as $template) {
            $template->versions = DB::table('admission_form_versions')->where('institution_id',$institutionId)->where('template_id',$template->id)->orderByDesc('version_number')->get(['id','version_number','status','published_at']);
        }
        return response()->json(['templates' => $templates]);
    }

    public function show(Request $request, int $templateId): JsonResponse
    {
        $this->canView($request);
        $institutionId = $this->institutionId($request);
        $template = DB::table('admission_form_templates')->where('institution_id',$institutionId)->where('id',$templateId)->first();
        abort_unless($template,404);
        $versionId = $request->integer('version_id') ?: DB::table('admission_form_versions')->where('institution_id',$institutionId)->where('template_id',$templateId)->orderByDesc('version_number')->value('id');
        $version = DB::table('admission_form_versions')->where('institution_id',$institutionId)->where('template_id',$templateId)->where('id',$versionId)->first();
        abort_unless($version,404,'Form version not found.');
        $sections = DB::table('admission_form_sections')->where('institution_id',$institutionId)->where('form_version_id',$versionId)->orderBy('sort_order')->get();
        foreach ($sections as $section) {
            $section->fields = DB::table('admission_form_fields')->where('institution_id',$institutionId)->where('section_id',$section->id)->orderBy('sort_order')->get();
            foreach ($section->fields as $field) $field->options = DB::table('admission_form_field_options')->where('institution_id',$institutionId)->where('field_id',$field->id)->orderBy('sort_order')->get(['id','option_value as value','option_label as label','is_active']);
        }
        return response()->json(['template'=>$template,'version'=>$version,'sections'=>$sections]);
    }

    public function store(Request $request): JsonResponse
    {
        $this->canManage($request); $institutionId=$this->institutionId($request);
        $data=$request->validate([
            'code'=>['required','string','max:80',Rule::unique('admission_form_templates','code')->where('institution_id',$institutionId)],
            'name'=>'required|string|max:180','description'=>'nullable|string','admission_level'=>['required',Rule::in(['UG','PG','PHD'])],
            'programme_id'=>'nullable|integer','intake_id'=>'nullable|integer',
        ]);
        if (!empty($data['programme_id'])) abort_unless(DB::table('programmes')->where('institution_id',$institutionId)->where('id',$data['programme_id'])->exists(),422,'Invalid programme.');
        if (!empty($data['intake_id'])) abort_unless(DB::table('admission_intakes')->where('institution_id',$institutionId)->where('id',$data['intake_id'])->exists(),422,'Invalid intake.');
        $id=DB::transaction(function() use($data,$institutionId,$request){
            $templateId=DB::table('admission_form_templates')->insertGetId(['institution_id'=>$institutionId,'programme_id'=>$data['programme_id']??null,'intake_id'=>$data['intake_id']??null,'code'=>$data['code'],'admission_level'=>$data['admission_level'],'name'=>$data['name'],'description'=>$data['description']??null,'status'=>'draft','created_at'=>now(),'updated_at'=>now()]);
            DB::table('admission_form_versions')->insert(['institution_id'=>$institutionId,'template_id'=>$templateId,'version_number'=>1,'status'=>'draft','created_at'=>now(),'updated_at'=>now()]);
            return $templateId;
        });
        return response()->json(['message'=>'Admission form template created.','template_id'=>$id],201);
    }

    public function update(Request $request, int $templateId): JsonResponse
    {
        $this->canManage($request); $institutionId=$this->institutionId($request);
        $template=DB::table('admission_form_templates')->where('institution_id',$institutionId)->where('id',$templateId)->first(); abort_unless($template,404);
        $versionId=$request->integer('version_id');
        $version=DB::table('admission_form_versions')->where('institution_id',$institutionId)->where('template_id',$templateId)->where('id',$versionId)->first();
        abort_unless($version && $version->status==='draft',409,'Only draft form versions can be edited.');
        $data=$request->validate(['name'=>'sometimes|required|string|max:180','description'=>'nullable|string','sections'=>'required|array|max:40','sections.*.section_key'=>['required','distinct',Rule::in(['programme','personal','contact','guardian','category','academic','entrance','experience','research','documents','declarations'])],'sections.*.title'=>'required|string|max:180','sections.*.description'=>'nullable|string','sections.*.is_visible'=>'boolean','sections.*.is_required'=>'boolean','sections.*.fields'=>'array|max:100','sections.*.fields.*.field_key'=>'required|string|max:120|distinct','sections.*.fields.*.label'=>'required|string|max:180','sections.*.fields.*.field_type'=>['required',Rule::in(['text','textarea','email','phone','number','date','select','dropdown','radio','boolean','file'])],'sections.*.fields.*.help_text'=>'nullable|string','sections.*.fields.*.is_required'=>'boolean','sections.*.fields.*.is_visible'=>'boolean','sections.*.fields.*.is_applicant_editable'=>'boolean','sections.*.fields.*.is_sensitive'=>'boolean','sections.*.fields.*.options'=>'array|max:100','sections.*.fields.*.options.*.value'=>'required|string|max:120','sections.*.fields.*.options.*.label'=>'required|string|max:180']);
        DB::transaction(function() use($data,$templateId,$versionId,$institutionId){
            if(array_key_exists('name',$data)) DB::table('admission_form_templates')->where('institution_id',$institutionId)->where('id',$templateId)->update(['name'=>$data['name'],'description'=>$data['description']??null,'updated_at'=>now()]);
            DB::table('admission_form_sections')->where('institution_id',$institutionId)->where('form_version_id',$versionId)->delete();
            foreach($data['sections'] as $si=>$section){
                $sectionId=DB::table('admission_form_sections')->insertGetId(['institution_id'=>$institutionId,'form_version_id'=>$versionId,'section_key'=>$section['section_key'],'title'=>$section['title'],'description'=>$section['description']??null,'sort_order'=>$si+1,'is_visible'=>$section['is_visible']??true,'is_required'=>$section['is_required']??false,'created_at'=>now(),'updated_at'=>now()]);
                foreach(($section['fields']??[]) as $fi=>$field){
                    $fieldId=DB::table('admission_form_fields')->insertGetId(['institution_id'=>$institutionId,'section_id'=>$sectionId,'field_key'=>$field['field_key'],'label'=>$field['label'],'field_type'=>$field['field_type'],'help_text'=>$field['help_text']??null,'validation_rules'=>null,'visibility_rule'=>null,'is_required'=>$field['is_required']??false,'is_visible'=>$field['is_visible']??true,'is_applicant_editable'=>$field['is_applicant_editable']??true,'is_sensitive'=>$field['is_sensitive']??false,'sort_order'=>$fi+1,'created_at'=>now(),'updated_at'=>now()]);
                    foreach(($field['options']??[]) as $oi=>$option) DB::table('admission_form_field_options')->insert(['institution_id'=>$institutionId,'field_id'=>$fieldId,'option_value'=>$option['value'],'option_label'=>$option['label'],'sort_order'=>$oi+1,'is_active'=>true,'created_at'=>now(),'updated_at'=>now()]);
                }
            }
        });
        return response()->json(['message'=>'Draft form version saved.']);
    }

    public function createVersion(Request $request, int $templateId): JsonResponse
    {
        $this->canManage($request); $institutionId=$this->institutionId($request);
        $template=DB::table('admission_form_templates')->where('institution_id',$institutionId)->where('id',$templateId)->first(); abort_unless($template,404);
        $newId=DB::transaction(function()use($templateId,$institutionId,$request){
            $latest=DB::table('admission_form_versions')->where('institution_id',$institutionId)->where('template_id',$templateId)->orderByDesc('version_number')->first();
            abort_unless($latest && $latest->status==='published',409,'A new version can be created only from a published version.');
            $new=DB::table('admission_form_versions')->insertGetId(['institution_id'=>$institutionId,'template_id'=>$templateId,'version_number'=>$latest->version_number+1,'status'=>'draft','created_at'=>now(),'updated_at'=>now()]);
            $sections=DB::table('admission_form_sections')->where('institution_id',$institutionId)->where('form_version_id',$latest->id)->orderBy('sort_order')->get();
            foreach($sections as $s){$sid=DB::table('admission_form_sections')->insertGetId(['institution_id'=>$institutionId,'form_version_id'=>$new,'section_key'=>$s->section_key,'title'=>$s->title,'description'=>$s->description,'sort_order'=>$s->sort_order,'is_visible'=>$s->is_visible,'is_required'=>$s->is_required,'created_at'=>now(),'updated_at'=>now()]);
                $fields=DB::table('admission_form_fields')->where('institution_id',$institutionId)->where('section_id',$s->id)->orderBy('sort_order')->get();
                foreach($fields as $f){$fid=DB::table('admission_form_fields')->insertGetId(['institution_id'=>$institutionId,'section_id'=>$sid,'field_key'=>$f->field_key,'label'=>$f->label,'field_type'=>$f->field_type,'help_text'=>$f->help_text,'validation_rules'=>$f->validation_rules,'visibility_rule'=>$f->visibility_rule,'is_required'=>$f->is_required,'is_visible'=>$f->is_visible,'is_applicant_editable'=>$f->is_applicant_editable,'is_sensitive'=>$f->is_sensitive,'sort_order'=>$f->sort_order,'created_at'=>now(),'updated_at'=>now()]);
                    foreach(DB::table('admission_form_field_options')->where('institution_id',$institutionId)->where('field_id',$f->id)->get() as $o) DB::table('admission_form_field_options')->insert(['institution_id'=>$institutionId,'field_id'=>$fid,'option_value'=>$o->option_value,'option_label'=>$o->option_label,'sort_order'=>$o->sort_order,'is_active'=>$o->is_active,'created_at'=>now(),'updated_at'=>now()]);
                }
            }
            return $new;
        });
        return response()->json(['message'=>'New draft version created.','version_id'=>$newId],201);
    }

    public function publish(Request $request, int $templateId, int $versionId): JsonResponse
    {
        $this->canManage($request); $institutionId=$this->institutionId($request);
        $version=DB::table('admission_form_versions')->where('institution_id',$institutionId)->where('template_id',$templateId)->where('id',$versionId)->first(); abort_unless($version,404); abort_unless($version->status==='draft',409,'Only draft versions can be published.');
        $hasVisibleRequired=DB::table('admission_form_sections as s')->join('admission_form_fields as f','f.section_id','=','s.id')->where('s.institution_id',$institutionId)->where('s.form_version_id',$versionId)->where('s.is_visible',true)->where('f.is_visible',true)->exists();
        abort_unless($hasVisibleRequired,422,'Add at least one visible field before publishing.');
        DB::transaction(function()use($institutionId,$templateId,$versionId,$request){
            DB::table('admission_form_versions')->where('institution_id',$institutionId)->where('template_id',$templateId)->where('id',$versionId)->update(['status'=>'published','published_at'=>now(),'published_by'=>$request->user()->id,'updated_at'=>now()]);
            DB::table('admission_form_templates')->where('institution_id',$institutionId)->where('id',$templateId)->update(['status'=>'published','updated_at'=>now()]);
        });
        return response()->json(['message'=>'Admission form version published.']);
    }
}
