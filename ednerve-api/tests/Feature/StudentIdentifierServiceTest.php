<?php

namespace Tests\Feature;

use App\Models\AcademicSession;
use App\Models\Institution;
use App\Models\Programme;
use App\Models\StudentEnrolment;
use App\Models\StudentProfile;
use App\Models\User;
use App\Services\StudentIdentifierService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use RuntimeException;
use Tests\TestCase;

class StudentIdentifierServiceTest extends TestCase
{
    use RefreshDatabase;

    private function context(string $code): array
    {
        $institution = Institution::create([
            'code' => $code, 'name' => $code . ' University', 'slug' => strtolower($code),
            'institution_type' => 'university', 'country' => 'India', 'status' => 'active',
        ]);
        $user = User::create([
            'account_type' => 'institution', 'institution_id' => $institution->id,
            'name' => 'Student ' . $code, 'email' => strtolower($code) . '@student.test',
            'password' => bcrypt('StrongPass@123'), 'status' => 'active',
        ]);
        $session = AcademicSession::create([
            'institution_id' => $institution->id, 'code' => '2026-27', 'name' => '2026-27',
            'start_date' => '2026-07-01', 'end_date' => '2027-06-30',
            'is_active' => true, 'status' => 'active',
        ]);
        $programme = Programme::create([
            'institution_id' => $institution->id, 'code' => 'BTECH',
            'name' => 'Bachelor of Technology', 'level' => 'UG',
            'duration_semesters' => 8, 'status' => 'active',
        ]);
        $profile = StudentProfile::create([
            'institution_id' => $institution->id, 'user_id' => $user->id,
            'programme_id' => $programme->id, 'academic_session_id' => $session->id,
            'application_number' => $code . '-APP-1', 'enrollment_status' => 'current',
        ]);
        $enrolment = StudentEnrolment::create([
            'institution_id' => $institution->id, 'student_profile_id' => $profile->id,
            'programme_id' => $programme->id, 'academic_session_id' => $session->id,
            'status' => 'active',
        ]);
        return compact('institution', 'session', 'programme', 'profile', 'enrolment');
    }

    public function test_supports_different_institution_identifier_formats(): void
    {
        $ctx = $this->context('FMT');
        $config = [
            'enabled' => true, 'label' => 'PRN', 'separator' => '-',
            'sequence' => ['length' => 4, 'start' => 1, 'scope' => ['year']],
            'components' => [
                ['type' => 'static', 'value' => 'U', 'separator_before' => ''],
                ['type' => 'year', 'format' => 'YY'],
                ['type' => 'sequence', 'length' => 4],
            ],
        ];
        $service = app(StudentIdentifierService::class);
        $preview = $service->preview($ctx['institution'], $ctx['programme'], $ctx['session'], 2026, $config);
        $this->assertSame('U-26-0001', $preview['identifier']);

        $mappedConfig = [
            'enabled' => true, 'label' => 'PRN', 'separator' => '',
            'sequence' => ['length' => 4, 'start' => 1, 'scope' => ['year', 'programme']],
            'components' => [
                ['type' => 'level', 'use_mapping' => true, 'mapping_required' => true],
                ['type' => 'year', 'format' => 'YY'],
                ['type' => 'programme', 'use_mapping' => true, 'mapping_required' => true],
                ['type' => 'sequence', 'length' => 4],
            ],
        ];
        DB::table('prn_code_mappings')->insert([
            ['institution_id' => $ctx['institution']->id, 'mapping_type' => 'level', 'source_code' => 'UG', 'prn_code' => '2', 'is_active' => true, 'created_at' => now(), 'updated_at' => now()],
            ['institution_id' => $ctx['institution']->id, 'mapping_type' => 'programme', 'source_code' => 'BTECH', 'prn_code' => '01', 'is_active' => true, 'created_at' => now(), 'updated_at' => now()],
        ]);
        $preview = $service->preview($ctx['institution'], $ctx['programme'], $ctx['session'], 2026, $mappedConfig);
        $this->assertSame('226010001', $preview['identifier']);
    }

    public function test_sequence_allocation_is_monotonic_and_scoped_per_institution(): void
    {
        $ctx = $this->context('SEQ');
        $secondProfile = StudentProfile::create([
            'institution_id' => $ctx['institution']->id,
            'user_id' => User::create([
                'account_type' => 'institution', 'institution_id' => $ctx['institution']->id,
                'name' => 'Second Student', 'email' => 'second-seq@student.test',
                'password' => bcrypt('StrongPass@123'), 'status' => 'active',
            ])->id,
            'programme_id' => $ctx['programme']->id, 'academic_session_id' => $ctx['session']->id,
            'application_number' => 'SEQ-APP-2', 'enrollment_status' => 'current',
        ]);
        $second = StudentEnrolment::create([
            'institution_id' => $ctx['institution']->id, 'student_profile_id' => $secondProfile->id,
            'programme_id' => $ctx['programme']->id, 'academic_session_id' => $ctx['session']->id,
            'status' => 'active',
        ]);
        $config = [
            'enabled' => true, 'label' => 'PRN', 'separator' => '-',
            'sequence' => ['length' => 4, 'start' => 1, 'scope' => ['year']],
            'components' => [
                ['type' => 'static', 'value' => 'SEQ', 'separator_before' => ''],
                ['type' => 'year', 'format' => 'YYYY'],
                ['type' => 'sequence', 'length' => 4],
            ],
        ];
        $service = app(StudentIdentifierService::class);
        $one = $service->issue($ctx['institution'], $ctx['programme'], $ctx['session'], $ctx['enrolment'], $config);
        $two = $service->issue($ctx['institution'], $ctx['programme'], $ctx['session'], $second, $config);
        $this->assertSame('SEQ-2026-0001', $one);
        $this->assertSame('SEQ-2026-0002', $two);
        $this->assertSame(1, DB::table('student_identifier_sequences')
            ->where('institution_id', $ctx['institution']->id)->count());
        $this->assertSame(2, (int) DB::table('student_identifier_sequences')
            ->where('institution_id', $ctx['institution']->id)->value('last_value'));
    }

    public function test_issued_identifier_and_rule_snapshot_are_not_rewritten(): void
    {
        $ctx = $this->context('IMM');
        $config = [
            'enabled' => true, 'label' => 'PRN', 'separator' => '-',
            'sequence' => ['length' => 4, 'start' => 1, 'scope' => ['year']],
            'components' => [
                ['type' => 'static', 'value' => 'OLD', 'separator_before' => ''],
                ['type' => 'year', 'format' => 'YYYY'],
                ['type' => 'sequence', 'length' => 4],
            ],
        ];
        $service = app(StudentIdentifierService::class);
        $issued = $service->issue($ctx['institution'], $ctx['programme'], $ctx['session'], $ctx['enrolment'], $config);
        $snapshot = $ctx['enrolment']->fresh()->identifier_rule_snapshot;
        $changed = $config;
        $changed['components'][0]['value'] = 'NEW';
        $again = $service->issue($ctx['institution'], $ctx['programme'], $ctx['session'], $ctx['enrolment']->fresh(), $changed);
        $this->assertSame($issued, $again);
        $this->assertSame('OLD', $snapshot['components'][0]['value']);
    }

    public function test_mapping_lookup_is_tenant_scoped(): void
    {
        $a = $this->context('TEN1');
        $b = $this->context('TEN2');
        DB::table('prn_code_mappings')->insert([
            'institution_id' => $a['institution']->id, 'mapping_type' => 'programme',
            'source_code' => 'BTECH', 'prn_code' => '01', 'is_active' => true,
            'created_at' => now(), 'updated_at' => now(),
        ]);
        $config = [
            'enabled' => true, 'label' => 'PRN', 'separator' => '',
            'sequence' => ['length' => 4, 'start' => 1, 'scope' => ['year']],
            'components' => [
                ['type' => 'programme', 'use_mapping' => true, 'mapping_required' => true],
                ['type' => 'sequence', 'length' => 4],
            ],
        ];
        $this->expectException(RuntimeException::class);
        app(StudentIdentifierService::class)->preview($b['institution'], $b['programme'], $b['session'], 2026, $config);
    }

    public function test_database_rejects_duplicate_prn_within_an_institution(): void
    {
        $ctx = $this->context('DUP');
        $ctx['enrolment']->update(['prn' => 'DUP-2026-0001']);
        $secondUser = User::create([
            'account_type' => 'institution', 'institution_id' => $ctx['institution']->id,
            'name' => 'Duplicate Candidate', 'email' => 'duplicate-candidate@student.test',
            'password' => bcrypt('StrongPass@123'), 'status' => 'active',
        ]);
        $profile = StudentProfile::create([
            'institution_id' => $ctx['institution']->id, 'user_id' => $secondUser->id,
            'programme_id' => $ctx['programme']->id, 'academic_session_id' => $ctx['session']->id,
            'application_number' => 'DUP-APP-2', 'enrollment_status' => 'current',
        ]);
        $this->expectException(\Illuminate\Database\QueryException::class);
        StudentEnrolment::create([
            'institution_id' => $ctx['institution']->id, 'student_profile_id' => $profile->id,
            'programme_id' => $ctx['programme']->id, 'academic_session_id' => $ctx['session']->id,
            'prn' => 'DUP-2026-0001', 'status' => 'active',
        ]);
    }

    public function test_one_student_profile_can_have_multiple_programme_enrolments(): void
    {
        $ctx = $this->context('MULTI');
        $secondProgramme = Programme::create([
            'institution_id' => $ctx['institution']->id, 'code' => 'MBA',
            'name' => 'Master of Business Administration', 'level' => 'PG',
            'duration_semesters' => 4, 'status' => 'active',
        ]);
        $secondEnrolment = StudentEnrolment::create([
            'institution_id' => $ctx['institution']->id,
            'student_profile_id' => $ctx['profile']->id,
            'programme_id' => $secondProgramme->id,
            'academic_session_id' => $ctx['session']->id,
            'status' => 'active',
        ]);
        $this->assertSame(2, StudentEnrolment::where('institution_id', $ctx['institution']->id)
            ->where('student_profile_id', $ctx['profile']->id)->count());
        $this->assertSame($ctx['profile']->id, $secondEnrolment->student_profile_id);
    }

    public function test_service_rejects_cross_institution_programme_context(): void
    {
        $a = $this->context('CTXA');
        $b = $this->context('CTXB');
        $this->expectException(RuntimeException::class);
        app(StudentIdentifierService::class)->preview(
            $a['institution'],
            $b['programme'],
            $a['session'],
            2026
        );
    }
}
