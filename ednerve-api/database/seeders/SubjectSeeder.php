<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use RuntimeException;

/**
 * Seeds JSPM University BTCSE Semester I subjects from the supplied
 * JSPM course-structure export. Subject codes are retained verbatim.
 */
class SubjectSeeder extends Seeder
{
    private const INSTITUTION_CODE = 'JSPM';
    private const ACADEMIC_UNIT_CODE = 'DOCSE';
    private const PROGRAMME_CODE = 'BTCSE';

    public function run(): void
    {
        $institution = DB::table('institutions')
            ->where('code', self::INSTITUTION_CODE)
            ->first(['id']);

        if (!$institution) {
            throw new RuntimeException('JSPM institution is missing; run InstitutionSeeder first.');
        }

        $institutionId = (int) $institution->id;

        $academicUnitId = DB::table('academic_units')
            ->where('institution_id', $institutionId)
            ->where('code', self::ACADEMIC_UNIT_CODE)
            ->value('id');

        if (!$academicUnitId) {
            throw new RuntimeException('JSPM academic unit DOCSE is missing; run AcademicUnitSeeder first.');
        }

        $subjects = [
            ['category' => 'BSC', 'code' => '230GMAB03_01', 'name' => 'Linear Algebra', 'credits' => 3.0, 'type' => 'theory'],
            ['category' => 'BSC', 'code' => '230GCHB01_01', 'name' => 'Applied Chemistry', 'credits' => 3.0, 'type' => 'theory'],
            ['category' => 'BSC', 'code' => '230GPHB03_01', 'name' => 'Semiconductor Physics and Electromagnetism', 'credits' => 2.0, 'type' => 'theory'],
            ['category' => 'ESC', 'code' => '230GMEB02_01', 'name' => 'Engineering Graphics and Design', 'credits' => 2.0, 'type' => 'theory'],
            ['category' => 'ESC', 'code' => '230GCEB01_01', 'name' => 'Engineering Mechanics', 'credits' => 2.0, 'type' => 'theory'],
            ['category' => 'VSC', 'code' => '230GETB01_01', 'name' => 'Electronics and Computer Workshop', 'credits' => 1.5, 'type' => 'practical'],
            ['category' => 'VSC', 'code' => '230GMEB04_01', 'name' => 'Mechanical Fabshop', 'credits' => 1.5, 'type' => 'practical'],
            ['category' => 'AEC', 'code' => '230UENB01_01', 'name' => 'Effective Communication Skills', 'credits' => 2.0, 'type' => 'theory'],
            ['category' => 'LC', 'code' => '230GCHB02_01', 'name' => 'Applied Chemistry Lab', 'credits' => 1.0, 'type' => 'practical'],
            ['category' => 'LC', 'code' => '230GPHB04_01', 'name' => 'Semiconductor Physics and Electromagnetism lab', 'credits' => 1.0, 'type' => 'practical'],
            ['category' => 'LC', 'code' => '230GMEB03_01', 'name' => 'Engineering Graphics and Design Lab', 'credits' => 1.0, 'type' => 'practical'],
        ];

        DB::transaction(function () use ($institutionId, $academicUnitId, $subjects): void {
            foreach ($subjects as $subject) {
                $categoryId = DB::table('subject_categories')
                    ->where('institution_id', $institutionId)
                    ->where('code', $subject['category'])
                    ->value('id');

                if (!$categoryId) {
                    throw new RuntimeException("Missing JSPM subject category {$subject['category']}.");
                }

                DB::table('subjects')->updateOrInsert(
                    ['institution_id' => $institutionId, 'code' => $subject['code']],
                    [
                        'academic_unit_id' => $academicUnitId,
                        'subject_category_id' => $categoryId,
                        'name' => $subject['name'],
                        'credits' => $subject['credits'],
                        'subject_type' => $subject['type'],
                        'status' => 'active',
                        'updated_at' => now(),
                        'created_at' => now(),
                    ]
                );
            }
        });
    }
}
