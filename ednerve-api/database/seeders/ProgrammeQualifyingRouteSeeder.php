<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

/**
 * Seeds an editable starter qualifying-route configuration for JSPM BTCSE.
 *
 * This is demonstration data, not an approved admission ordinance. The
 * institution must review and amend the route, subjects and thresholds before
 * using it for live eligibility decisions.
 */
class ProgrammeQualifyingRouteSeeder extends Seeder
{
    private const INSTITUTION_CODE = 'JSPM';
    private const PROGRAMME_CODE = 'BTCSE';

    public function run(): void
    {
        $institution = DB::table('institutions')
            ->where('code', self::INSTITUTION_CODE)
            ->first(['id']);

        if (!$institution) {
            $this->command?->warn('Skipped BTCSE qualifying routes: JSPM institution not found.');
            return;
        }

        $institutionId = (int) $institution->id;
        $programme = DB::table('programmes')
            ->where('institution_id', $institutionId)
            ->where('code', self::PROGRAMME_CODE)
            ->first(['id']);

        if (!$programme) {
            $this->command?->warn('Skipped BTCSE qualifying routes: JSPM BTCSE programme not found.');
            return;
        }

        DB::transaction(function () use ($institutionId, $programme): void {
            $subjectDefinitions = [
                ['code' => 'QUAL-PHYSICS', 'name' => 'Physics'],
                ['code' => 'QUAL-CHEMISTRY', 'name' => 'Chemistry'],
                ['code' => 'QUAL-MATHEMATICS', 'name' => 'Mathematics'],
            ];

            $subjectIds = [];
            foreach ($subjectDefinitions as $subject) {
                DB::table('subjects')->updateOrInsert(
                    ['institution_id' => $institutionId, 'code' => $subject['code']],
                    [
                        'academic_unit_id' => null,
                        'subject_category_id' => null,
                        'name' => $subject['name'],
                        'credits' => 0,
                        'subject_type' => 'theory',
                        'status' => 'active',
                        'updated_at' => now(),
                        'created_at' => now(),
                    ]
                );
                $subjectIds[$subject['code']] = (int) DB::table('subjects')
                    ->where('institution_id', $institutionId)
                    ->where('code', $subject['code'])
                    ->value('id');
            }

            $routes = [
                [
                    'route_code' => 'BTCSE-HSC-REGULAR',
                    'route_name' => 'Higher Secondary / Class XII (Science)',
                    'qualification_level' => 'higher_secondary',
                    'entry_type' => 'regular',
                    'stream_or_discipline' => 'Science',
                    'minimum_percentage' => null,
                    'subject_codes' => ['QUAL-PHYSICS', 'QUAL-CHEMISTRY', 'QUAL-MATHEMATICS'],
                ],
                [
                    'route_code' => 'BTCSE-DIPLOMA-LATERAL',
                    'route_name' => 'Diploma in Engineering (Lateral Entry)',
                    'qualification_level' => 'diploma',
                    'entry_type' => 'lateral_entry',
                    'stream_or_discipline' => 'Engineering',
                    'minimum_percentage' => null,
                    // Exact diploma subject/stream rules must be configured
                    // against the institution's approved lateral-entry policy.
                    'subject_codes' => [],
                ],
            ];

            foreach ($routes as $sortOrder => $route) {
                DB::table('programme_qualifying_routes')->updateOrInsert(
                    [
                        'institution_id' => $institutionId,
                        'programme_id' => (int) $programme->id,
                        'route_code' => $route['route_code'],
                    ],
                    [
                        'route_name' => $route['route_name'],
                        'qualification_level' => $route['qualification_level'],
                        'entry_type' => $route['entry_type'],
                        'stream_or_discipline' => $route['stream_or_discipline'],
                        'minimum_percentage' => $route['minimum_percentage'],
                        'is_active' => true,
                        'sort_order' => $sortOrder,
                        'updated_at' => now(),
                        'created_at' => now(),
                    ]
                );

                $routeId = (int) DB::table('programme_qualifying_routes')
                    ->where('institution_id', $institutionId)
                    ->where('programme_id', (int) $programme->id)
                    ->where('route_code', $route['route_code'])
                    ->value('id');

                $wantedSubjectIds = array_map(
                    fn (string $code): int => $subjectIds[$code],
                    $route['subject_codes']
                );

                // Idempotently replace only this seeded route's subject links.
                DB::table('programme_qualifying_route_subjects')
                    ->where('institution_id', $institutionId)
                    ->where('route_id', $routeId)
                    ->delete();

                foreach ($wantedSubjectIds as $subjectIndex => $subjectId) {
                    DB::table('programme_qualifying_route_subjects')->insert([
                        'institution_id' => $institutionId,
                        'route_id' => $routeId,
                        'subject_id' => $subjectId,
                        'requirement_type' => 'required',
                        'minimum_percentage' => null,
                        'sort_order' => $subjectIndex,
                        'created_at' => now(),
                        'updated_at' => now(),
                    ]);
                }
            }
        });
    }
}
