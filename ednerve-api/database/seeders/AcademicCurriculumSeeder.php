<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

/**
 * Seeds editable draft syllabus examples for the starter subjects.
 * These are illustrative records, not institution-approved curriculum.
 *
 * Subject components and prerequisites are intentionally not invented here;
 * they must be populated from an approved curriculum source.
 */
class AcademicCurriculumSeeder extends Seeder
{
    public function run(): void
    {
        foreach (DB::table('institutions')->get() as $institution) {
            $institutionId = (int) $institution->id;
            $subjects = DB::table('subjects')
                ->where('institution_id', $institutionId)
                ->get(['id', 'code', 'name', 'subject_type', 'credits']);

            // Do not derive theory/tutorial/practical/experiential components
            // from total subject credits. Populate components only from an
            // institution-approved curriculum source with explicit L/T/P/EL data.


            $sessionId = DB::table('academic_sessions')
                ->where('institution_id', $institutionId)
                ->where('code', '2026-27')
                ->value('id');

            $authorId = DB::table('users')
                ->where('institution_id', $institutionId)
                ->orderBy('id')
                ->value('id');

            if (!$authorId) {
                continue;
            }

            foreach ($subjects as $subject) {
                DB::table('syllabi')->updateOrInsert(
                    [
                        'institution_id' => $institutionId,
                        'subject_id' => $subject->id,
                        'version' => '2026.1',
                    ],
                    [
                        'academic_session_id' => $sessionId,
                        'title' => $subject->code . ' — ' . $subject->name,
                        'status' => 'draft',
                        'author_id' => $authorId,
                        'updated_at' => now(),
                        'created_at' => now(),
                    ]
                );

                $syllabusId = DB::table('syllabi')
                    ->where('institution_id', $institutionId)
                    ->where('subject_id', $subject->id)
                    ->where('version', '2026.1')
                    ->value('id');

                DB::table('syllabus_units')->updateOrInsert(
                    ['institution_id' => $institutionId, 'syllabus_id' => $syllabusId, 'unit_number' => '1'],
                    [
                        'position' => 1,
                        'title' => 'Foundations and Core Concepts',
                        'topics' => 'Introductory concepts, terminology, and foundational principles.',
                        'learning_outcomes' => 'Explain the core concepts and apply them to introductory problems.',
                        'prescribed_hours' => 8,
                        'updated_at' => now(),
                        'created_at' => now(),
                    ]
                );
            }
        }
    }
}
