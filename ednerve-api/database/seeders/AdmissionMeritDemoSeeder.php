<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

/**
 * Synthetic merit-policy fixtures for local/staging demonstrations only.
 *
 * These values are examples of supported scoring modes, not institutional
 * regulations. The seeder is opt-in and must never be used in production.
 */
class AdmissionMeritDemoSeeder extends Seeder
{
    private const MODES = ['qualifying_only', 'entrance_only', 'weighted', 'weighted', 'qualifying_only'];

    public function run(): void
    {
        if (app()->environment('production')) {
            throw new \RuntimeException('AdmissionMeritDemoSeeder is disabled in production.');
        }

        if (!filter_var(config('seeding.seed_users', false), FILTER_VALIDATE_BOOLEAN)) {
            $this->command?->warn('Skipped demo merit policies. Enable SEED_DEMO_USERS=true in a local/demo environment.');
            return;
        }

        $intakes = DB::table('admission_intakes')
            ->join('programmes', function ($join) {
                $join->on('programmes.id', '=', 'admission_intakes.programme_id')
                    ->on('programmes.institution_id', '=', 'admission_intakes.institution_id');
            })
            ->orderBy('admission_intakes.institution_id')
            ->get([
                'admission_intakes.id',
                'admission_intakes.institution_id',
                'programmes.code as programme_code',
            ]);

        foreach ($intakes as $index => $intake) {
            $method = self::MODES[$index % count(self::MODES)];
            $tieBreakers = $this->tieBreakersFor((string) $intake->programme_code);

            DB::table('admission_merit_criteria')->updateOrInsert(
                [
                    'institution_id' => $intake->institution_id,
                    'intake_id' => $intake->id,
                ],
                [
                    'scoring_method' => $method,
                    'academic_weightage' => $method === 'qualifying_only' ? 100 : ($method === 'entrance_only' ? 0 : 70),
                    'entrance_weightage' => $method === 'qualifying_only' ? 0 : ($method === 'entrance_only' ? 100 : 30),
                    'academic_qualification_level' => 'higher_secondary',
                    'qualifying_exam_name' => 'Higher Secondary / Class XII',
                    'entrance_exam_name' => 'Demo Entrance Test',
                    'scoring_config' => json_encode([
                        'normalization' => 'percentage_0_100',
                        'qualifying_source' => 'qualification.percentage',
                        'entrance_source' => 'entrance_exam.percentile_or_score_percentage',
                        'weighted_formula' => 'qualifying_percentage * academic_weightage / 100 + entrance_percentage * entrance_weightage / 100',
                    ], JSON_THROW_ON_ERROR),
                    'qualifying_subject_rules' => json_encode([
                        'mode' => 'optional_subject_group',
                        'groups' => ['PCM', 'PCB', 'COMMERCE', 'HUMANITIES', 'LANGUAGES'],
                        'aggregation' => 'percentage_average',
                        'note' => 'DEMO ONLY: institution must configure required subjects and group rules.',
                    ], JSON_THROW_ON_ERROR),
                    'tie_breakers' => json_encode($tieBreakers, JSON_THROW_ON_ERROR),
                    'policy_version' => 1,
                    'is_active' => true,
                    'policy_notes' => 'DEMO ONLY - synthetic scoring mode and tie-break examples; not an approved institutional ordinance.',
                    'updated_at' => now(),
                    'created_at' => now(),
                ]
            );
        }
    }

    private function tieBreakersFor(string $programmeCode): array
    {
        $code = strtoupper($programmeCode);

        if (str_contains($code, 'MED') || str_contains($code, 'MBBS') || str_contains($code, 'BDS')) {
            $subjects = ['Biology', 'Chemistry', 'Physics', 'English'];
        } elseif (str_contains($code, 'BBA') || str_contains($code, 'BCOM') || str_contains($code, 'BCOM')) {
            $subjects = ['Accountancy', 'Economics', 'Business Studies', 'English', 'Mathematics'];
        } elseif (str_contains($code, 'BA') || str_contains($code, 'ART')) {
            $subjects = ['English', 'History', 'Political Science', 'Economics'];
        } else {
            $subjects = ['Mathematics', 'Physics', 'Chemistry', 'English'];
        }

        return array_map(
            fn (string $subject, int $index): array => [
                'priority' => $index + 1,
                'source' => 'qualification_subject',
                'subject_name' => $subject,
                'comparison' => 'higher_percentage_wins',
            ],
            $subjects,
            array_keys($subjects)
        );
    }
}
