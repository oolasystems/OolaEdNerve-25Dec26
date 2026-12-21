<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use RuntimeException;

/**
 * Seeds the JSPM BTCSE Semester I programme-subject curriculum.
 * Semester is derived from the final subject-code suffix (_01 = 1).
 * L/T/P/EL and examination marks are not inferred from total credits.
 */
class AcademicSeeder extends Seeder
{
    private const INSTITUTION_CODE = 'JSPM';
    private const PROGRAMME_CODE = 'BTCSE';

    public function run(): void
    {
        $institutionId = (int) DB::table('institutions')
            ->where('code', self::INSTITUTION_CODE)
            ->value('id');

        if (!$institutionId) {
            throw new RuntimeException('JSPM institution is missing.');
        }

        $programmeId = DB::table('programmes')
            ->where('institution_id', $institutionId)
            ->where('code', self::PROGRAMME_CODE)
            ->value('id');

        if (!$programmeId) {
            throw new RuntimeException('JSPM BTCSE programme is missing; run AcademicSnapshotSeeder first.');
        }

        $codes = [
            '230GMAB03_01', '230GCHB01_01', '230GPHB03_01',
            '230GMEB02_01', '230GCEB01_01', '230GETB01_01',
            '230GMEB04_01', '230UENB01_01', '230GCHB02_01',
            '230GPHB04_01', '230GMEB03_01',
        ];

        DB::transaction(function () use ($institutionId, $programmeId, $codes): void {
            foreach ($codes as $position => $code) {
                $subject = DB::table('subjects')
                    ->where('institution_id', $institutionId)
                    ->where('code', $code)
                    ->first(['id', 'code']);

                if (!$subject) {
                    throw new RuntimeException("BTCSE subject {$code} was not seeded.");
                }

                if (!preg_match('/_(\d{2})$/', $code, $matches)) {
                    throw new RuntimeException("Subject code {$code} has no semester suffix.");
                }

                $semester = (int) $matches[1];

                DB::table('programme_subjects')->updateOrInsert(
                    [
                        'institution_id' => $institutionId,
                        'programme_id' => $programmeId,
                        'subject_id' => (int) $subject->id,
                        'semester' => $semester,
                    ],
                    [
                        'entry_type' => 'regular',
                        'curriculum_code' => 'JSPM-BTCSE-2026',
                        'requirement_type' => 'core',
                        'position' => $position + 1,
                        'status' => 'active',
                        'updated_at' => now(),
                        'created_at' => now(),
                    ]
                );
            }
        });
    }
}
