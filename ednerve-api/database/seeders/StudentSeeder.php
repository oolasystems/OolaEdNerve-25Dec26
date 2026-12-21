<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class StudentSeeder extends Seeder
{
    /**
     * Seed student profiles for seeded student users (one per demo
     * institution, tied to the seeded BTech-CSE programme + active session).
     * Idempotent via updateOrInsert.
     */
    public function run(): void
    {
        if (
            ! app()->environment(['local', 'testing', 'demo']) ||
            ! filter_var(config('seeding.seed_users', false), FILTER_VALIDATE_BOOLEAN)
        ) {
            return;
        }

        $institutions = ['AMU', 'JNU', 'JMI', 'JSPM', 'SPPU'];

        foreach ($institutions as $code) {
            $institution = DB::table('institutions')->where('code', $code)->first();
            if (! $institution) {
                continue;
            }

            // Pick the account that is assigned the student role for this institution.
            $studentUser = DB::table('users')
                ->join('user_role_assignments', 'users.id', '=', 'user_role_assignments.user_id')
                ->join('roles', 'user_role_assignments.role_id', '=', 'roles.id')
                ->where('users.institution_id', $institution->id)
                ->where('roles.code', 'student')
                ->where('user_role_assignments.institution_id', $institution->id)
                ->select('users.id', 'users.email')
                ->first();
            if (! $studentUser) {
                continue;
            }

            $programme = DB::table('programmes')
                ->where('institution_id', $institution->id)
                ->where('code', 'BTCSE')
                ->first(['id', 'academic_unit_id']);
            if (! $programme) {
                continue;
            }

            $session = DB::table('academic_sessions')
                ->where('institution_id', $institution->id)
                ->where('is_active', true)
                ->first(['id']);
            if (! $session) {
                continue;
            }

            DB::table('student_profiles')->updateOrInsert(
                [
                    'institution_id' => $institution->id,
                    'user_id' => $studentUser->id,
                ],
                [
                    'application_number' => strtoupper($code).'-2026-DEMO0001',
                    // Retained as the current/legacy profile snapshot for compatibility.
                    // Programme history is recorded separately in student_enrolments.
                    'programme_id' => $programme->id,
                    'academic_session_id' => $session->id,
                    'enrollment_status' => 'current',
                    'admitted_on' => '2026-08-01',
                    'father_name' => 'Mr. Demo Father',
                    'mother_name' => 'Mrs. Demo Mother',
                    'dob' => '2007-03-15',
                    'gender' => 'Male',
                    'nationality' => 'Indian',
                    'category' => 'General',
                    'guardian_name' => 'Mr. Demo Father',
                    'guardian_relation' => 'Father',
                    'guardian_phone' => '9000000000',
                    'address_line' => 'Demo Hostel, Campus Road',
                    'city' => $institution->city ?? 'Aligarh',
                    'state' => $institution->state ?? 'Uttar Pradesh',
                    'pin_code' => '202001',
                    'remarks' => null,
                    'updated_at' => now(),
                    'created_at' => now(),
                ]
            );

            $studentProfileId = DB::table('student_profiles')
                ->where('institution_id', $institution->id)
                ->where('user_id', $studentUser->id)
                ->value('id');

            $academicUnit = DB::table('academic_units')
                ->where('institution_id', $institution->id)
                ->where('id', $programme->academic_unit_id)
                ->first(['id', 'code', 'faculty_id', 'school_id']);

            $facultyCode = $academicUnit?->faculty_id
                ? DB::table('faculties')->where('institution_id', $institution->id)
                    ->where('id', $academicUnit->faculty_id)->value('code')
                : null;
            $schoolCode = $academicUnit?->school_id
                ? DB::table('schools')->where('institution_id', $institution->id)
                    ->where('id', $academicUnit->school_id)->value('code')
                : null;

            $enrolmentNumber = strtoupper($code).'-2026-DEMO0001';

            DB::table('student_enrolments')->updateOrInsert(
                [
                    'institution_id' => $institution->id,
                    'enrolment_number' => $enrolmentNumber,
                ],
                [
                    'student_profile_id' => $studentProfileId,
                    'admission_applicant_id' => null,
                    'application_id' => null,
                    'programme_id' => $programme->id,
                    'academic_session_id' => $session->id,
                    'academic_section_id' => null,
                    'faculty_id' => $academicUnit?->faculty_id,
                    'school_id' => $academicUnit?->school_id,
                    'academic_unit_id' => $academicUnit?->id,
                    'prn' => null,
                    'status' => 'active',
                    'admitted_on' => '2026-08-01',
                    'enrolled_at' => '2026-08-01 09:00:00',
                    'programme_code_snapshot' => 'BTCSE',
                    'faculty_code_snapshot' => $facultyCode,
                    'school_code_snapshot' => $schoolCode,
                    'department_code_snapshot' => $academicUnit?->code,
                    'identifier_rule_snapshot' => null,
                    'identifier_components_snapshot' => null,
                    'metadata' => null,
                    'updated_at' => now(),
                    'created_at' => now(),
                ]
            );
        }

        $this->seedAdditionalJspmStudentProfile();
    }

    /**
     * Create a local/demo profile only when this existing test identity has none.
     * Existing profiles and enrolments are intentionally left unchanged.
     */
    private function seedAdditionalJspmStudentProfile(): void
    {
        $institution = DB::table('institutions')->where('code', 'JSPM')->first();
        if (! $institution) {
            return;
        }

        $user = DB::table('users')
            ->where('email', 'irshad_ahmad@hotmail.com')
            ->where('institution_id', $institution->id)
            ->where('account_type', 'institution')
            ->first();
        if (! $user) {
            return;
        }

        $studentRole = DB::table('roles')->where('code', 'student')->value('id');
        $hasStudentRole = $studentRole && DB::table('user_role_assignments')
            ->where('institution_id', $institution->id)
            ->where('user_id', $user->id)
            ->where('role_id', $studentRole)
            ->where('status', 'active')
            ->exists();
        if (! $hasStudentRole) {
            return;
        }

        $profileExists = DB::table('student_profiles')
            ->where('institution_id', $institution->id)
            ->where('user_id', $user->id)
            ->exists();
        if ($profileExists) {
            return;
        }

        $programme = DB::table('programmes')
            ->where('institution_id', $institution->id)
            ->where('code', 'BTCSE')
            ->first(['id', 'academic_unit_id']);
        $session = DB::table('academic_sessions')
            ->where('institution_id', $institution->id)
            ->where('is_active', true)
            ->first(['id']);
        if (! $programme || ! $session) {
            return;
        }

        $profileId = DB::table('student_profiles')->insertGetId([
            'institution_id' => $institution->id,
            'user_id' => $user->id,
            'application_number' => 'JSPM-2026-IRSHAD-DEMO',
            'registration_number' => null,
            'programme_id' => $programme->id,
            'academic_session_id' => $session->id,
            'enrollment_status' => 'current',
            'admitted_on' => '2026-08-01',
            'nationality' => 'Indian',
            'category' => 'General',
            'city' => $institution->city ?? 'Pune',
            'state' => $institution->state ?? 'Maharashtra',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $academicUnit = DB::table('academic_units')
            ->where('institution_id', $institution->id)
            ->where('id', $programme->academic_unit_id)
            ->first(['id', 'faculty_id', 'school_id', 'code']);
        $facultyCode = $academicUnit?->faculty_id
            ? DB::table('faculties')->where('institution_id', $institution->id)
                ->where('id', $academicUnit->faculty_id)->value('code')
            : null;
        $schoolCode = $academicUnit?->school_id
            ? DB::table('schools')->where('institution_id', $institution->id)
                ->where('id', $academicUnit->school_id)->value('code')
            : null;

        DB::table('student_enrolments')->insertOrIgnore([
            'institution_id' => $institution->id,
            'student_profile_id' => $profileId,
            'programme_id' => $programme->id,
            'academic_session_id' => $session->id,
            'academic_unit_id' => $academicUnit?->id,
            'faculty_id' => $academicUnit?->faculty_id,
            'school_id' => $academicUnit?->school_id,
            'enrolment_number' => 'JSPM-2026-IRSHAD-DEMO',
            'status' => 'active',
            'admitted_on' => '2026-08-01',
            'enrolled_at' => '2026-08-01 09:00:00',
            'programme_code_snapshot' => 'BTCSE',
            'faculty_code_snapshot' => $facultyCode,
            'school_code_snapshot' => $schoolCode,
            'department_code_snapshot' => $academicUnit?->code,
            'created_at' => now(),
            'updated_at' => now(),
        ]);
    }
}
