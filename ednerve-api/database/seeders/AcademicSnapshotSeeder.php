<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use RuntimeException;

/**
 * Recreates the academic master/catalogue data present in the supplied
 * 2026-12-03 production SQL snapshot. Source primary keys are never copied:
 * relationships are rebuilt using institution-scoped natural keys.
 *
 * Draft syllabi remain drafts. No approvals or academic authority are inferred.
 */
class AcademicSnapshotSeeder extends Seeder
{
    private array $ids = [];

    public function run(): void
    {
        $path = __DIR__ . '/data/academic_snapshot.json';
        $data = json_decode(file_get_contents($path), true, 512, JSON_THROW_ON_ERROR);

        $institutionCodes = [];
        foreach ($data['source_institutions'] as $row) {
            $institutionCodes[(int) $row['id']] = $row['code'];
        }

        DB::transaction(function () use ($data, $institutionCodes): void {
            $this->seedFaculties($data['faculties'], $institutionCodes);
            $this->seedSchools($data['schools'], $institutionCodes);
            $this->seedAcademicUnits($data['academic_units'], $institutionCodes);
            $this->seedSessions($data['academic_sessions'], $institutionCodes);
            $this->seedProgrammes($data['programmes'], $institutionCodes);
            $this->seedSubjects($data['subjects'], $institutionCodes);
            $this->seedProgrammeSubjects($data['programme_subjects'], $institutionCodes);
            $this->seedSyllabi($data['syllabi'], $data['source_users'], $institutionCodes);
            $this->seedSyllabusUnits($data['syllabus_units'], $institutionCodes);
            $this->seedCalendarEvents($data['academic_calendar_events'], $institutionCodes);
            $this->seedElectiveGroups($data['elective_groups'], $institutionCodes);
            $this->seedElectiveOptions($data['elective_group_subjects'], $institutionCodes);
        });
    }

    private function institutionId(int $sourceId, array $codes): int
    {
        $code = $codes[$sourceId] ?? null;
        $id = $code ? DB::table('institutions')->where('code', $code)->value('id') : null;
        if (!$id) {
            throw new RuntimeException("Missing institution for source institution ID {$sourceId}.");
        }
        return (int) $id;
    }

    private function remember(string $table, int $sourceId, int $actualId): int
    {
        $this->ids[$table][$sourceId] = $actualId;
        return $actualId;
    }

    private function mapped(string $table, int $sourceId): int
    {
        $id = $this->ids[$table][$sourceId] ?? null;
        if (!$id) {
            throw new RuntimeException("Missing mapped {$table} record for source ID {$sourceId}.");
        }
        return (int) $id;
    }

    private function upsertId(string $table, array $key, array $values): int
    {
        DB::table($table)->updateOrInsert($key, array_merge($values, [
            'updated_at' => now(),
            'created_at' => $values['created_at'] ?? now(),
        ]));
        return (int) DB::table($table)->where($key)->value('id');
    }

    private function seedFaculties(array $rows, array $codes): void
    {
        foreach ($rows as $r) {
            $institutionId = $this->institutionId((int) $r['institution_id'], $codes);
            $id = $this->upsertId('faculties',
                ['institution_id' => $institutionId, 'code' => $r['code']],
                ['name' => $r['name'], 'status' => $r['status']]);
            $this->remember('faculties', (int) $r['id'], $id);
        }
    }

    private function seedSchools(array $rows, array $codes): void
    {
        foreach ($rows as $r) {
            $institutionId = $this->institutionId((int) $r['institution_id'], $codes);
            $facultyId = $r['faculty_id'] ? $this->mapped('faculties', (int) $r['faculty_id']) : null;
            $id = $this->upsertId('schools',
                ['institution_id' => $institutionId, 'code' => $r['code']],
                ['faculty_id' => $facultyId, 'name' => $r['name'], 'status' => $r['status']]);
            $this->remember('schools', (int) $r['id'], $id);
        }
    }

    private function seedAcademicUnits(array $rows, array $codes): void
    {
        foreach ($rows as $r) {
            $institutionId = $this->institutionId((int) $r['institution_id'], $codes);
            $facultyId = $r['faculty_id'] ? $this->mapped('faculties', (int) $r['faculty_id']) : null;
            $schoolId = $r['school_id'] ? $this->mapped('schools', (int) $r['school_id']) : null;
            $key = ['institution_id' => $institutionId, 'code' => $r['code']];
            DB::table('academic_units')->updateOrInsert($key, [
                'faculty_id' => $facultyId,
                'school_id' => $schoolId,
                'unit_type' => $r['unit_type'],
                'name' => $r['name'],
                'description' => $r['description'],
                'status' => $r['status'],
                'updated_at' => now(),
                'created_at' => now(),
            ]);
            $id = (int) DB::table('academic_units')->where($key)->value('id');
            $this->remember('academic_units', (int) $r['id'], $id);
        }
    }

    private function seedSessions(array $rows, array $codes): void
    {
        foreach ($rows as $r) {
            $institutionId = $this->institutionId((int) $r['institution_id'], $codes);
            $key = ['institution_id' => $institutionId, 'code' => $r['code']];
            DB::table('academic_sessions')->updateOrInsert($key, [
                'name' => $r['name'], 'start_date' => $r['start_date'],
                'end_date' => $r['end_date'], 'is_active' => (bool) $r['is_active'],
                'status' => $r['status'], 'updated_at' => now(), 'created_at' => now(),
            ]);
            $id = (int) DB::table('academic_sessions')->where($key)->value('id');
            $this->remember('academic_sessions', (int) $r['id'], $id);
        }
    }

    private function seedProgrammes(array $rows, array $codes): void
    {
        foreach ($rows as $r) {
            $institutionId = $this->institutionId((int) $r['institution_id'], $codes);
            $key = ['institution_id' => $institutionId, 'code' => $r['code']];
            $values = [
                'academic_unit_id' => $this->mapped('academic_units', (int) $r['academic_unit_id']),
                'name' => $r['name'], 'level' => $r['level'],
                'duration_semesters' => $r['duration_semesters'], 'status' => $r['status'],
                'updated_at' => now(), 'created_at' => now(),
            ];
            DB::table('programmes')->updateOrInsert($key, $values);
            $this->remember('programmes', (int) $r['id'],
                (int) DB::table('programmes')->where($key)->value('id'));
        }
    }

    private function seedSubjects(array $rows, array $codes): void
    {
        foreach ($rows as $r) {
            $institutionId = $this->institutionId((int) $r['institution_id'], $codes);
            $key = ['institution_id' => $institutionId, 'code' => $r['code']];
            $values = [
                'academic_unit_id' => $this->mapped('academic_units', (int) $r['academic_unit_id']),
                'subject_category_id' => $r['subject_category_id'],
                'name' => $r['name'], 'credits' => $r['credits'],
                'subject_type' => $r['subject_type'], 'status' => $r['status'],
                'updated_at' => now(), 'created_at' => now(),
            ];
            DB::table('subjects')->updateOrInsert($key, $values);
            $this->remember('subjects', (int) $r['id'],
                (int) DB::table('subjects')->where($key)->value('id'));
        }
    }

    private function seedProgrammeSubjects(array $rows, array $codes): void
    {
        foreach ($rows as $r) {
            $institutionId = $this->institutionId((int) $r['institution_id'], $codes);
            $programmeId = $this->mapped('programmes', (int) $r['programme_id']);
            $subjectId = $this->mapped('subjects', (int) $r['subject_id']);
            $key = [
                'institution_id' => $institutionId, 'programme_id' => $programmeId,
                'subject_id' => $subjectId, 'semester' => $r['semester'],
            ];
            $values = [
                'entry_type' => $r['entry_type'],
                'curriculum_code' => $r['curriculum_code'],
            ];
            foreach (['lecture_hours','tutorial_hours','practical_hours','experiential_hours',
                'theory_marks','practical_marks','oral_marks','duration_weeks','requirement_type',
                'position','credit_override','teaching_hours','status'] as $field) {
                $values[$field] = $r[$field];
            }
            $values['updated_at'] = now();
            $values['created_at'] = now();
            DB::table('programme_subjects')->updateOrInsert($key, $values);
            $this->remember('programme_subjects', (int) $r['id'],
                (int) DB::table('programme_subjects')->where($key)->value('id'));
        }
    }

    private function seedSyllabi(array $rows, array $sourceUsers, array $codes): void
    {
        $sourceUserEmails = [];
        foreach ($sourceUsers as $u) {
            $sourceUserEmails[(int) $u['id']] = $u['email'];
        }
        foreach ($rows as $r) {
            $institutionId = $this->institutionId((int) $r['institution_id'], $codes);
            $subjectId = $this->mapped('subjects', (int) $r['subject_id']);
            $sessionId = $r['academic_session_id']
                ? $this->mapped('academic_sessions', (int) $r['academic_session_id']) : null;
            $email = $sourceUserEmails[(int) $r['author_id']] ?? null;
            $authorId = $email ? DB::table('users')->where('institution_id', $institutionId)
                ->where('email', $email)->value('id') : null;
            $authorId = $authorId ?: DB::table('users')
                ->where('institution_id', $institutionId)
                ->where('status', 'active')
                ->orderBy('id')
                ->value('id');

            // Academic snapshot data must seed even when optional demo users are
            // disabled. Create a non-login, institution-scoped attribution user
            // rather than making the academic catalogue depend on UserSeeder.
            $authorId = $authorId ?: $this->snapshotAuthorId($institutionId);
            $key = ['institution_id' => $institutionId, 'subject_id' => $subjectId, 'version' => $r['version']];
            DB::table('syllabi')->updateOrInsert($key, [
                'academic_session_id' => $sessionId, 'title' => $r['title'],
                'status' => $r['status'], 'author_id' => $authorId,
                'approved_by' => null, 'approved_at' => null,
                'published_by' => null, 'published_at' => null,
                'superseded_by' => null, 'updated_at' => now(), 'created_at' => now(),
            ]);
            $this->remember('syllabi', (int) $r['id'],
                (int) DB::table('syllabi')->where($key)->value('id'));
        }
    }


    /**
     * Return a stable, inactive user for attributing imported snapshot syllabi.
     * This account has no role assignment and cannot authenticate; it exists
     * only because syllabi.author_id is a required, institution-scoped FK.
     */
    private function snapshotAuthorId(int $institutionId): int
    {
        $email = "academic.snapshot.author.{$institutionId}@ednerve.invalid";
        $existing = DB::table('users')->where('email', $email)->first();

        if ($existing) {
            if ((int) $existing->institution_id !== $institutionId) {
                throw new RuntimeException(
                    "Snapshot author email is already assigned to another institution: {$email}."
                );
            }

            return (int) $existing->id;
        }

        return (int) DB::table('users')->insertGetId([
            'account_type' => 'institution',
            'institution_id' => $institutionId,
            'name' => 'Academic Snapshot Import (System Attribution)',
            'email' => $email,
            'password' => Hash::make(Str::random(64)),
            'status' => 'inactive',
            'email_verified_at' => null,
            'created_at' => now(),
            'updated_at' => now(),
        ]);
    }

    private function seedSyllabusUnits(array $rows, array $codes): void
    {
        foreach ($rows as $r) {
            $institutionId = $this->institutionId((int) $r['institution_id'], $codes);
            $syllabusId = $this->mapped('syllabi', (int) $r['syllabus_id']);
            $key = ['institution_id' => $institutionId, 'syllabus_id' => $syllabusId,
                'unit_number' => $r['unit_number']];
            DB::table('syllabus_units')->updateOrInsert($key, [
                'position' => $r['position'], 'title' => $r['title'], 'topics' => $r['topics'],
                'learning_outcomes' => $r['learning_outcomes'],
                'prescribed_hours' => $r['prescribed_hours'],
                'updated_at' => now(), 'created_at' => now(),
            ]);
        }
    }

    private function seedCalendarEvents(array $rows, array $codes): void
    {
        foreach ($rows as $r) {
            $institutionId = $this->institutionId((int) $r['institution_id'], $codes);
            $sessionId = $this->mapped('academic_sessions', (int) $r['academic_session_id']);
            $key = ['institution_id' => $institutionId, 'academic_session_id' => $sessionId,
                'title' => $r['title'], 'starts_on' => $r['starts_on'],
                'ends_on' => $r['ends_on'], 'created_at' => $r['created_at']];
            DB::table('academic_calendar_events')->updateOrInsert($key, [
                'event_type' => $r['event_type'], 'is_all_day' => (bool) $r['is_all_day'],
                'description' => $r['description'], 'status' => $r['status'],
                'updated_at' => now(),
            ]);
        }
    }

    private function seedElectiveGroups(array $rows, array $codes): void
    {
        foreach ($rows as $r) {
            $institutionId = $this->institutionId((int) $r['institution_id'], $codes);
            $programmeId = $this->mapped('programmes', (int) $r['programme_id']);
            $key = ['institution_id' => $institutionId, 'programme_id' => $programmeId,
                'semester' => $r['semester'], 'entry_type' => $r['entry_type'],
                'curriculum_code' => $r['curriculum_code'], 'code' => $r['code']];
            DB::table('elective_groups')->updateOrInsert($key, [
                'name' => $r['name'], 'required_choices' => $r['required_choices'],
                'status' => $r['status'], 'updated_at' => now(), 'created_at' => now(),
            ]);
            $this->remember('elective_groups', (int) $r['id'],
                (int) DB::table('elective_groups')->where($key)->value('id'));
        }
    }

    private function seedElectiveOptions(array $rows, array $codes): void
    {
        foreach ($rows as $r) {
            $institutionId = $this->institutionId((int) $r['institution_id'], $codes);
            $groupId = $this->mapped('elective_groups', (int) $r['elective_group_id']);
            $programmeId = $this->mapped('programmes', (int) $r['programme_id']);
            $programmeSubjectId = $this->mapped('programme_subjects', (int) $r['programme_subject_id']);
            $key = ['institution_id' => $institutionId, 'elective_group_id' => $groupId,
                'programme_subject_id' => $programmeSubjectId];
            DB::table('elective_group_subjects')->updateOrInsert($key, [
                'programme_id' => $programmeId, 'updated_at' => now(), 'created_at' => now(),
            ]);
        }
    }
}
