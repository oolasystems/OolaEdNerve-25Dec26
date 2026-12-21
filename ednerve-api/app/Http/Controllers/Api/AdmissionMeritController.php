<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AdmissionIntake;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AdmissionMeritController extends Controller
{
    private function authorizeMerit(Request $request, string $permission = 'admissions.selection.manage'): int
    {
        $user = $request->user();
        abort_unless($user && $user->isInstitutionUser() && $user->institution_id, 403);
        $allowed = $user->isInstitutionAdmin() || DB::table('user_role_assignments as ura')
            ->join('roles as r', 'r.id', '=', 'ura.role_id')->join('role_permission as rp', 'rp.role_id', '=', 'r.id')
            ->join('permissions as p', 'p.id', '=', 'rp.permission_id')->where('ura.user_id', $user->id)
            ->where('ura.institution_id', $user->institution_id)->where('ura.status', 'active')->where('r.status', 'active')
            ->where('p.status', 'active')->where('p.code', $permission)->exists();
        abort_unless($allowed, 403);
        return (int) $user->institution_id;
    }

    public function intakes(Request $request)
    {
        $institutionId = $this->authorizeMerit($request);
        $rows = AdmissionIntake::where('institution_id', $institutionId)->with(['programme:id,code,name','academicSession:id,code,name'])->get();
        return response()->json(['intakes' => $rows->map(function ($intake) use ($institutionId) {
            $criteria = DB::table('admission_merit_criteria')->where('institution_id',$institutionId)->where('intake_id',$intake->id)->first();
            $lists = DB::table('admission_merit_lists as ml')
                ->leftJoin('users as generator', 'generator.id', '=', 'ml.generated_by')
                ->leftJoin('users as approver', 'approver.id', '=', 'ml.approved_by')
                ->leftJoin('users as publisher', 'publisher.id', '=', 'ml.published_by')
                ->where('ml.institution_id',$institutionId)
                ->where('ml.intake_id',$intake->id)
                ->orderByDesc('ml.id')
                ->get([
                    'ml.*',
                    'generator.name as generated_by_name',
                    'approver.name as approved_by_name',
                    'publisher.name as published_by_name',
                ]);
            return ['id'=>$intake->id,'name'=>$intake->name,'programme'=>$intake->programme,'session'=>$intake->academicSession,
                'criteria_configured'=>(bool)$criteria,'criteria'=>$criteria,'lists'=>$lists];
        })]);
    }

    public function saveCriteria(Request $request, int $intakeId)
    {
        $institutionId = $this->authorizeMerit($request);
        AdmissionIntake::where('institution_id',$institutionId)->findOrFail($intakeId);
        $data = $request->validate([
            'academic_weightage'=>['required','numeric','min:0','max:100'],
            'entrance_weightage'=>['required','numeric','min:0','max:100'],
            'scoring_method'=>['sometimes','string','in:qualifying_only,entrance_only,weighted'],
            'rounding_precision'=>['sometimes','integer','min:0','max:4'],
            'tie_breakers'=>['sometimes','array','max:5'],
            'tie_breakers.*'=>['string','distinct','in:higher_entrance_percentile,higher_academic_percentage,higher_english_percentage,earlier_submission,application_number'],
            'academic_qualification_level'=>['nullable','string','max:40'],
            'entrance_exam_name'=>['nullable','string','max:150'],
            'qualifying_subjects'=>['sometimes','array','max:40'],
            'qualifying_subjects.*'=>['required','string','max:120'],
            'policy_notes'=>['nullable','string','max:2000'],
        ]);
        $academicWeight = (float) $data['academic_weightage'];
        $entranceWeight = (float) $data['entrance_weightage'];
        $scoringMethod = $data['scoring_method'] ?? (($entranceWeight <= 0) ? 'qualifying_only' : (($academicWeight <= 0) ? 'entrance_only' : 'weighted'));
        if ($scoringMethod === 'qualifying_only') {
            abort_unless(abs($academicWeight - 100) < 0.001 && abs($entranceWeight) < 0.001, 422, 'Qualifying-only scoring requires 100% academic and 0% entrance weightage.');
        } elseif ($scoringMethod === 'entrance_only') {
            abort_unless(abs($academicWeight) < 0.001 && abs($entranceWeight - 100) < 0.001, 422, 'Entrance-only scoring requires 0% academic and 100% entrance weightage.');
        } else {
            abort_unless(abs($academicWeight + $entranceWeight - 100) < 0.001, 422, 'Academic and entrance weightages must total 100%.');
        }
        $scoringConfig = ['rounding_precision' => (int) ($data['rounding_precision'] ?? 4)];
        unset($data['rounding_precision']);
        if (array_key_exists('tie_breakers', $data)) {
            $data['tie_breakers'] = json_encode($data['tie_breakers'], JSON_THROW_ON_ERROR);
        }
        $data['scoring_method'] = $scoringMethod;
        $data['scoring_config'] = json_encode($scoringConfig, JSON_THROW_ON_ERROR);
        $data['policy_version'] = (int) (DB::table('admission_merit_criteria')->where('institution_id', $institutionId)->where('intake_id', $intakeId)->value('policy_version') ?? 0) + 1;
        if (array_key_exists('qualifying_subjects', $data)) {
            $subjects = collect($data['qualifying_subjects'] ?? [])
                ->map(fn ($subject) => trim($subject))
                ->filter()
                ->unique(fn ($subject) => mb_strtolower($subject))
                ->values()
                ->map(fn ($subject) => ['subject_name' => $subject, 'subject_group' => null, 'is_core' => true])
                ->all();
            unset($data['qualifying_subjects']);
            $data['qualifying_subject_rules'] = json_encode(
                ['mode' => 'configured_subjects', 'subjects' => $subjects],
                JSON_THROW_ON_ERROR
            );
        }
        DB::table('admission_merit_criteria')->updateOrInsert(
            ['institution_id'=>$institutionId,'intake_id'=>$intakeId],
            $data + ['updated_by'=>$request->user()->id,'created_at'=>now(),'updated_at'=>now()]
        );
        return response()->json(['message'=>'Merit criteria saved.']);
    }

    public function generate(Request $request, int $intakeId)
    {
        $institutionId = $this->authorizeMerit($request);
        $intake = AdmissionIntake::where('institution_id',$institutionId)->findOrFail($intakeId);
        $criteria = DB::table('admission_merit_criteria')->where('institution_id',$institutionId)->where('intake_id',$intakeId)->first();
        abort_unless($criteria, 422, 'Configure merit criteria before generating a list.');
        $applications = DB::table('applications as a')->join('admission_eligibility_assessments as e', function($join) use ($institutionId) { $join->on('e.application_id','=','a.id')->on('e.institution_id','=','a.institution_id'); })
            ->where('a.institution_id',$institutionId)->where('a.intake_id',$intakeId)->where('e.status','eligible')->select('a.*')->get();
        $scored = [];
        foreach ($applications as $app) {
            $q = DB::table('admission_application_qualifications')->where('institution_id',$institutionId)->where('application_id',$app->id)
                ->when($criteria->academic_qualification_level, fn($query)=>$query->where('qualification_level',$criteria->academic_qualification_level))->orderByDesc('sort_order')->first();
            $exam = DB::table('admission_application_entrance_exams')->where('institution_id',$institutionId)->where('application_id',$app->id)
                ->when($criteria->entrance_exam_name, fn($query)=>$query->whereRaw('LOWER(exam_name) = ?', [strtolower($criteria->entrance_exam_name)]))->first();
            $academic = $q && $q->percentage !== null ? (float)$q->percentage : null;
            $entrance = $exam && $exam->percentile !== null ? (float)$exam->percentile : null;
            $englishPercentage = $q ? DB::table('admission_application_qualification_subjects')
                ->where('institution_id', $institutionId)
                ->where('qualification_id', $q->id)
                ->whereRaw('LOWER(subject_name) LIKE ?', ['%english%'])
                ->whereNotNull('percentage')
                ->orderByDesc('percentage')
                ->value('percentage') : null;
            $englishPercentage = $englishPercentage !== null ? (float)$englishPercentage : null;
            $academicWeight = (float) $criteria->academic_weightage;
            $entranceWeight = (float) $criteria->entrance_weightage;
            $scoringMethod = $criteria->scoring_method ?: 'qualifying_only';
            // Rows created before scoring_method was exposed could retain the schema default
            // while storing non-zero entrance weightage. Preserve their former weighted behaviour.
            if ($scoringMethod === 'qualifying_only' && $entranceWeight > 0) {
                $scoringMethod = 'weighted';
            }
            if (($scoringMethod !== 'entrance_only' && $academicWeight > 0 && $academic === null)
                || ($scoringMethod !== 'qualifying_only' && $entranceWeight > 0 && $entrance === null)) {
                continue;
            }
            if ($scoringMethod === 'qualifying_only') {
                $score = $academic ?? 0;
            } elseif ($scoringMethod === 'entrance_only') {
                $score = $entrance ?? 0;
            } else {
                $score = (($academic ?? 0) * $academicWeight + ($entrance ?? 0) * $entranceWeight) / 100;
            }
            $scoringConfig = json_decode($criteria->scoring_config ?: '{}', true) ?: [];
            $precision = max(0, min(4, (int) ($scoringConfig['rounding_precision'] ?? 4)));
            $scored[] = ['application'=>$app,'score'=>round($score,$precision),'academic'=>$academic,'entrance'=>$entrance,'english_percentage'=>$englishPercentage,'scoring_method'=>$scoringMethod,'academic_qualification_id'=>$q?->id,'entrance_exam_record_id'=>$exam?->id];
        }
        $policy = DB::table('admission_intake_policies')->where('institution_id',$institutionId)->where('intake_id',$intakeId)->first();
        $tieBreakers = json_decode($criteria->tie_breakers ?: '[]', true) ?: ($policy ? json_decode($policy->merit_tie_breakers ?: '[]', true) : []);
        if (!$tieBreakers) $tieBreakers = ['higher_entrance_percentile','higher_academic_percentage','higher_english_percentage','earlier_submission','application_number'];
        usort($scored, function ($a, $b) use ($tieBreakers) {
            $cmp = $b['score'] <=> $a['score'];
            if ($cmp !== 0) return $cmp;
            foreach ($tieBreakers as $rule) {
                $cmp = match ($rule) {
                    'higher_entrance_percentile' => ($b['entrance'] ?? -1) <=> ($a['entrance'] ?? -1),
                    'higher_academic_percentage' => ($b['academic'] ?? -1) <=> ($a['academic'] ?? -1),
                    'higher_english_percentage' => ($b['english_percentage'] ?? -1) <=> ($a['english_percentage'] ?? -1),
                    'earlier_submission' => strcmp((string)$a['application']->created_at, (string)$b['application']->created_at),
                    'application_number' => strcmp((string)$a['application']->application_number, (string)$b['application']->application_number),
                    default => 0,
                };
                if ($cmp !== 0) return $cmp;
            }
            return strcmp((string)$a['application']->application_number, (string)$b['application']->application_number);
        });
        return DB::transaction(function() use ($request,$institutionId,$intakeId,$scored,$criteria) {
            $listId = DB::table('admission_merit_lists')->insertGetId(['institution_id'=>$institutionId,'intake_id'=>$intakeId,'name'=>'Provisional Merit List - '.now()->format('d M Y H:i'),'round_number'=>1,'list_type'=>'provisional','status'=>'draft','generated_by'=>$request->user()->id,'created_at'=>now(),'updated_at'=>now()]);
            $scoringConfig = json_decode($criteria->scoring_config ?: '{}', true) ?: [];
            $tieBreakers = json_decode($criteria->tie_breakers ?: '[]', true) ?: [];
            if (!$tieBreakers) {
                $policy = DB::table('admission_intake_policies')->where('institution_id', $institutionId)->where('intake_id', $intakeId)->first();
                $tieBreakers = $policy ? (json_decode($policy->merit_tie_breakers ?: '[]', true) ?: []) : [];
            }
            foreach ($scored as $index => $row) {
                DB::table('admission_merit_list_entries')->insert([
                    'institution_id' => $institutionId,
                    'merit_list_id' => $listId,
                    'application_id' => $row['application']->id,
                    'rank' => $index + 1,
                    'aggregate_score' => $row['score'],
                    'selection_status' => 'considered',
                    'score_breakdown' => json_encode([
                        'scoring_method' => $row['scoring_method'],
                        'policy_version' => (int) ($criteria->policy_version ?? 1),
                        'rounding_precision' => (int) ($scoringConfig['rounding_precision'] ?? 4),
                        'academic_percentage' => $row['academic'],
                        'academic_weightage' => (float) $criteria->academic_weightage,
                        'academic_qualification_id' => $row['academic_qualification_id'],
                        'entrance_percentile' => $row['entrance'],
                        'entrance_weightage' => (float) $criteria->entrance_weightage,
                        'entrance_exam_record_id' => $row['entrance_exam_record_id'],
                        'english_percentage' => $row['english_percentage'],
                        'category' => $row['application']->category,
                        'tie_breakers' => $tieBreakers,
                    ], JSON_THROW_ON_ERROR),
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);
            }
            return response()->json(['message'=>'Provisional merit list generated. Applicants without complete score inputs were excluded.','merit_list_id'=>$listId,'included_count'=>count($scored)]);
        });
    }

    public function show(Request $request, int $listId)
    {
        $institutionId = $this->authorizeMerit($request);
        $list = DB::table('admission_merit_lists')->where('institution_id',$institutionId)->find($listId);
        abort_unless($list,404);
        $entries = DB::table('admission_merit_list_entries as me')->join('applications as a',function($join){$join->on('a.id','=','me.application_id')->on('a.institution_id','=','me.institution_id');})
            ->where('me.institution_id',$institutionId)->where('me.merit_list_id',$listId)->orderBy('me.rank')->get(['me.id','me.rank','me.aggregate_score','me.selection_status','me.score_breakdown','a.application_number','a.first_name','a.last_name']);
        return response()->json(['merit_list'=>$list,'entries'=>$entries]);
    }


    /**
     * Export a tenant-scoped merit list for offline review/reconciliation.
     */
    public function exportCsv(Request $request, int $listId)
    {
        $institutionId = $this->authorizeMerit($request, 'admissions.selection.manage');
        $list = DB::table('admission_merit_lists')
            ->where('institution_id', $institutionId)
            ->find($listId);
        abort_unless($list, 404);

        $entries = DB::table('admission_merit_list_entries as me')
            ->join('applications as a', function ($join) {
                $join->on('a.id', '=', 'me.application_id')
                    ->on('a.institution_id', '=', 'me.institution_id');
            })
            ->where('me.institution_id', $institutionId)
            ->where('me.merit_list_id', $listId)
            ->orderBy('me.rank')
            ->get([
                'me.rank', 'me.aggregate_score', 'me.selection_status',
                'a.application_number', 'a.first_name', 'a.last_name',
            ]);

        return response()->streamDownload(function () use ($entries) {
            $output = fopen('php://output', 'w');
            fputcsv($output, ['application_number', 'rank', 'aggregate_score', 'selection_status', 'first_name', 'last_name']);
            foreach ($entries as $entry) {
                fputcsv($output, [
                    $entry->application_number,
                    $entry->rank,
                    $entry->aggregate_score,
                    $entry->selection_status,
                    $entry->first_name,
                    $entry->last_name,
                ]);
            }
            fclose($output);
        }, 'merit-list-' . $listId . '.csv', ['Content-Type' => 'text/csv; charset=UTF-8']);
    }

    /**
     * Validate and reconcile an uploaded merit CSV without changing data.
     */
    public function reconcileCsv(Request $request, int $intakeId)
    {
        $institutionId = $this->authorizeMerit($request, 'admissions.selection.manage');
        AdmissionIntake::where('institution_id', $institutionId)->findOrFail($intakeId);
        $request->validate(['file' => ['required', 'file', 'mimes:csv,txt', 'max:5120']]);

        $result = $this->readMeritCsv($request->file('file'), $institutionId, $intakeId);
        return response()->json([
            'total_rows' => count($result['rows']),
            'matched_count' => count($result['matched']),
            'missing_count' => count($result['missing']),
            'error_count' => count($result['errors']),
            'matched' => $result['matched'],
            'missing' => $result['missing'],
            'errors' => $result['errors'],
            'can_import' => count($result['rows']) > 0
                && count($result['missing']) === 0
                && count($result['errors']) === 0,
        ]);
    }

    /**
     * Import reconciled rows into a new draft list. Imported lists always
     * require the existing independent approval/publication workflow.
     */
    public function importCsv(Request $request, int $intakeId)
    {
        $institutionId = $this->authorizeMerit($request, 'admissions.selection.manage');
        AdmissionIntake::where('institution_id', $institutionId)->findOrFail($intakeId);
        $request->validate(['file' => ['required', 'file', 'mimes:csv,txt', 'max:5120']]);

        $result = $this->readMeritCsv($request->file('file'), $institutionId, $intakeId);
        abort_if(count($result['rows']) === 0, 422, 'The CSV contains no merit rows.');
        abort_if(count($result['missing']) > 0 || count($result['errors']) > 0, 422, 'Resolve all reconciliation issues before importing.');

        $listId = DB::transaction(function () use ($request, $institutionId, $intakeId, $result) {
            $listId = DB::table('admission_merit_lists')->insertGetId([
                'institution_id' => $institutionId,
                'intake_id' => $intakeId,
                'name' => 'Imported Merit List - ' . now()->format('d M Y H:i'),
                'round_number' => 1,
                'list_type' => 'provisional',
                'status' => 'draft',
                'generated_by' => $request->user()->id,
                'created_at' => now(),
                'updated_at' => now(),
            ]);

            foreach ($result['matched'] as $row) {
                DB::table('admission_merit_list_entries')->insert([
                    'institution_id' => $institutionId,
                    'merit_list_id' => $listId,
                    'application_id' => $row['application_id'],
                    'rank' => $row['rank'],
                    'aggregate_score' => $row['aggregate_score'],
                    'selection_status' => 'considered',
                    'score_breakdown' => json_encode(['source' => 'csv_import'], JSON_THROW_ON_ERROR),
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);
                DB::table('admission_application_events')->insert([
                    'institution_id' => $institutionId,
                    'application_id' => $row['application_id'],
                    'event_type' => 'merit_list_imported',
                    'remarks' => 'Application included in imported merit list ' . $listId . '.',
                    'actor_type' => 'user',
                    'actor_id' => $request->user()->id,
                    'metadata' => json_encode(['merit_list_id' => $listId, 'rank' => $row['rank']], JSON_THROW_ON_ERROR),
                    'occurred_at' => now(),
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);
            }
            return $listId;
        });

        return response()->json([
            'message' => 'Merit CSV imported as a draft. Independent approval is required.',
            'merit_list_id' => $listId,
            'imported_count' => count($result['matched']),
        ], 201);
    }

    /**
     * @return array{rows: array, matched: array, missing: array, errors: array}
     */
    private function readMeritCsv($file, int $institutionId, int $intakeId): array
    {
        $handle = fopen($file->getRealPath(), 'r');
        abort_unless($handle !== false, 422, 'Unable to read the uploaded CSV.');

        $header = fgetcsv($handle, 0, ',', '"', '\\');
        if (!$header) {
            fclose($handle);
            abort(422, 'The CSV is empty.');
        }
        $header[0] = preg_replace('/^\\xEF\\xBB\\xBF/', '', (string) $header[0]);
        $header = array_map(fn ($value) => strtolower(trim((string) $value)), $header);
        $required = ['application_number', 'rank', 'aggregate_score'];
        $missingHeaders = array_values(array_diff($required, $header));
        if ($missingHeaders) {
            fclose($handle);
            abort(422, 'Missing CSV columns: ' . implode(', ', $missingHeaders));
        }

        $rows = [];
        $errors = [];
        $seenApplications = [];
        $seenRanks = [];
        $line = 1;
        while (($values = fgetcsv($handle, 0, ',', '"', '\\')) !== false) {
            if (count($rows) >= 5000) {
                fclose($handle);
                abort(422, 'Merit CSV is limited to 5,000 rows.');
            }
            $line++;
            if ($values === [null] || (count($values) === 1 && trim((string) $values[0]) === '')) {
                continue;
            }
            $row = [];
            foreach ($header as $index => $key) {
                $row[$key] = trim((string) ($values[$index] ?? ''));
            }
            $number = $row['application_number'] ?? '';
            $rankRaw = $row['rank'] ?? '';
            $scoreRaw = $row['aggregate_score'] ?? '';
            $rowErrors = [];
            if ($number === '') $rowErrors[] = 'application_number is required';
            if (filter_var($rankRaw, FILTER_VALIDATE_INT) === false || (int) $rankRaw < 1) {
                $rowErrors[] = 'rank must be a positive integer';
            }
            if (!is_numeric($scoreRaw) || (float) $scoreRaw < 0 || (float) $scoreRaw > 100) {
                $rowErrors[] = 'aggregate_score must be between 0 and 100';
            }
            if ($number !== '' && isset($seenApplications[$number])) $rowErrors[] = 'duplicate application_number';
            if (filter_var($rankRaw, FILTER_VALIDATE_INT) !== false && (int) $rankRaw > 0 && isset($seenRanks[(int) $rankRaw])) {
                $rowErrors[] = 'duplicate rank';
            }
            if ($number !== '') $seenApplications[$number] = true;
            if (filter_var($rankRaw, FILTER_VALIDATE_INT) !== false && (int) $rankRaw > 0) $seenRanks[(int) $rankRaw] = true;

            $normalized = [
                'line' => $line,
                'application_number' => $number,
                'rank' => (int) $rankRaw,
                'aggregate_score' => (float) $scoreRaw,
            ];
            $rows[] = $normalized;
            foreach ($rowErrors as $message) $errors[] = ['line' => $line, 'application_number' => $number, 'message' => $message];
        }
        fclose($handle);

        $numbers = collect($rows)->pluck('application_number')->filter()->unique()->values();
        $applications = DB::table('applications as a')
            ->where('a.institution_id', $institutionId)
            ->where('a.intake_id', $intakeId)
            ->whereIn('a.application_number', $numbers)
            ->whereExists(function ($query) use ($institutionId) {
                $query->selectRaw('1')
                    ->from('admission_eligibility_assessments as eligibility')
                    ->whereColumn('eligibility.application_id', 'a.id')
                    ->whereColumn('eligibility.institution_id', 'a.institution_id')
                    ->where('eligibility.institution_id', $institutionId)
                    ->where('eligibility.status', 'eligible');
            })
            ->get(['a.id', 'a.application_number'])
            ->keyBy('application_number');

        $matched = [];
        $missing = [];
        foreach ($rows as $row) {
            if ($row['application_number'] === '') continue;
            $application = $applications->get($row['application_number']);
            if (!$application) {
                $missing[] = ['line' => $row['line'], 'application_number' => $row['application_number']];
                continue;
            }
            if (collect($errors)->contains(fn ($error) => $error['line'] === $row['line'])) continue;
            $matched[] = $row + ['application_id' => $application->id];
        }

        return compact('rows', 'matched', 'missing', 'errors');
    }

    public function approve(Request $request, int $listId)
    {
        $institutionId = $this->authorizeMerit($request, 'admissions.merit.publish');
        DB::transaction(function () use ($request,$institutionId,$listId) {
            $list = DB::table('admission_merit_lists')
                ->where('institution_id',$institutionId)
                ->where('id',$listId)
                ->lockForUpdate()
                ->first();
            abort_unless($list,404);
            abort_unless($list->status === 'draft',422,'Only draft merit lists can be approved.');
            abort_if(
                $list->generated_by && (int) $list->generated_by === (int) $request->user()->id,
                403,
                'The user who generated the merit list cannot approve the same list.'
            );

            DB::table('admission_merit_lists')->where('institution_id',$institutionId)->where('id',$listId)
                ->update(['status'=>'approved','approved_by'=>$request->user()->id,'approved_at'=>now(),'updated_at'=>now()]);
            $entries = DB::table('admission_merit_list_entries')->where('institution_id',$institutionId)->where('merit_list_id',$listId)->get(['application_id']);
            foreach ($entries as $entry) {
                DB::table('admission_application_events')->insert([
                    'institution_id'=>$institutionId,'application_id'=>$entry->application_id,
                    'event_type'=>'merit_list_approved','remarks'=>'Merit list '.$listId.' approved.',
                    'actor_type'=>'user','actor_id'=>$request->user()->id,
                    'metadata'=>json_encode(['merit_list_id'=>$listId]),'occurred_at'=>now(),
                    'created_at'=>now(),'updated_at'=>now(),
                ]);
            }
        });
        return response()->json(['message'=>'Merit list approved.']);
    }

    public function publish(Request $request, int $listId)
    {
        $institutionId = $this->authorizeMerit($request,'admissions.merit.publish');
        DB::transaction(function () use ($request,$institutionId,$listId) {
            $list = DB::table('admission_merit_lists')
                ->where('institution_id',$institutionId)
                ->where('id',$listId)
                ->lockForUpdate()
                ->first();
            abort_unless($list,404);
            abort_unless($list->status === 'approved',422,'Approve the merit list before publishing.');

            DB::table('admission_merit_lists')->where('id',$listId)->where('institution_id',$institutionId)
                ->update(['status'=>'published','published_at'=>now(),'published_by'=>$request->user()->id,'updated_at'=>now()]);

            // Keep publication in each applicant's immutable workflow history,
            // not only on the merit-list header.
            $entries = DB::table('admission_merit_list_entries')
                ->where('institution_id', $institutionId)
                ->where('merit_list_id', $listId)
                ->get(['application_id']);
            foreach ($entries as $entry) {
                DB::table('admission_application_events')->insert([
                    'institution_id' => $institutionId,
                    'application_id' => $entry->application_id,
                    'event_type' => 'merit_list_published',
                    'remarks' => 'Merit list ' . $listId . ' published.',
                    'actor_type' => 'user',
                    'actor_id' => $request->user()->id,
                    'metadata' => json_encode(['merit_list_id' => $listId], JSON_THROW_ON_ERROR),
                    'occurred_at' => now(),
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);
            }
        });
        return response()->json(['message'=>'Merit list published.']);
    }

    public function finalizeSelection(Request $request, int $listId)
    {
        $institutionId = $this->authorizeMerit($request, 'admissions.selection.manage');

        $result = DB::transaction(function () use ($request, $institutionId, $listId) {
            $list = DB::table('admission_merit_lists')
                ->where('institution_id', $institutionId)
                ->where('id', $listId)
                ->lockForUpdate()
                ->first();
            abort_unless($list, 404);
            abort_unless($list->status === 'published', 422, 'Publish the merit list before creating the final selection.');
            abort_unless($list->list_type !== 'final', 422, 'This merit list has already been finalized.');

            $intake = AdmissionIntake::where('institution_id', $institutionId)->findOrFail($list->intake_id);
            $capacity = (int) $intake->seat_capacity;
            $policy = DB::table('admission_intake_policies')
                ->where('institution_id', $institutionId)
                ->where('intake_id', $intake->id)
                ->first();
            $reservationRules = $policy
                ? json_decode($policy->reservation_rules ?: '[]', true)
                : [];

            $reservedSeatCount = 0;
            foreach ($reservationRules as $rule) {
                $reservedSeatCount += max(0, (int) ($rule['seats'] ?? 0));
            }
            abort_if($reservedSeatCount > $capacity, 422, 'Configured reserved seats exceed intake capacity.');

            $entries = DB::table('admission_merit_list_entries as me')
                ->join('applications as a', function ($join) {
                    $join->on('a.id', '=', 'me.application_id')
                        ->on('a.institution_id', '=', 'me.institution_id');
                })
                ->where('me.institution_id', $institutionId)
                ->where('me.merit_list_id', $listId)
                ->whereNotIn('a.status', ['rejected', 'enrolled'])
                ->orderBy('me.rank')
                ->get(['me.id', 'me.application_id', 'a.category']);

            $taken = [];
            $selected = 0;
            foreach ($reservationRules as $rule) {
                $category = mb_strtolower(trim((string) ($rule['category'] ?? '')));
                $available = max(0, (int) ($rule['seats'] ?? 0));
                $assigned = 0;
                foreach ($entries as $entry) {
                    if ($assigned >= $available) {
                        break;
                    }
                    if (isset($taken[$entry->id])) {
                        continue;
                    }
                    if (mb_strtolower(trim((string) $entry->category)) !== $category) {
                        continue;
                    }
                    $taken[$entry->id] = true;
                    $assigned++;
                    $selected++;
                }
            }

            $openSeats = max(0, $capacity - $reservedSeatCount);
            $openSelected = 0;
            foreach ($entries as $entry) {
                if ($openSelected >= $openSeats) {
                    break;
                }
                if (isset($taken[$entry->id])) {
                    continue;
                }
                $taken[$entry->id] = true;
                $openSelected++;
                $selected++;
            }

            foreach ($entries as $entry) {
                DB::table('admission_merit_list_entries')
                    ->where('institution_id', $institutionId)
                    ->where('id', $entry->id)
                    ->update([
                        'selection_status' => isset($taken[$entry->id]) ? 'selected' : 'waitlisted',
                        'updated_at' => now(),
                    ]);
            }

            DB::table('admission_merit_lists')
                ->where('institution_id', $institutionId)
                ->where('id', $listId)
                ->update([
                    'list_type' => 'final',
                    'updated_at' => now(),
                ]);

            foreach ($entries as $entry) {
                DB::table('admission_application_events')->insert([
                    'institution_id' => $institutionId,
                    'application_id' => $entry->application_id,
                    'event_type' => 'merit_selection_finalized',
                    'remarks' => 'Final merit selection determined.',
                    'actor_type' => 'user',
                    'actor_id' => $request->user()->id,
                    'metadata' => json_encode([
                        'merit_list_id' => $listId,
                        'selection_status' => isset($taken[$entry->id]) ? 'selected' : 'waitlisted',
                        'seat_capacity' => $capacity,
                    ], JSON_THROW_ON_ERROR),
                    'occurred_at' => now(),
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);
            }

            return ['selected' => $selected, 'waitlisted' => count($entries) - $selected];
        });

        return response()->json([
            'message' => 'Final selection list created.',
            'selected' => $result['selected'],
            'waitlisted' => $result['waitlisted'],
        ]);
    }
}
