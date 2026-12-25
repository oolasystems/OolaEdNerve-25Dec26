<?php

namespace Tests\Feature;

use App\Models\Institution;
use App\Models\Role;
use App\Models\User;
use App\Models\ExternalPersonProfile;
use App\Models\VisitingFacultyCategory;
use App\Models\VisitingFacultyAppointment;
use App\Models\VisitingFacultyClaim;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class VisitingFacultyManagementTest extends TestCase
{
    use RefreshDatabase;

    private function institution(string $code): Institution
    {
        return Institution::create([
            'code' => $code, 'name' => "{$code} College",
            'slug' => strtolower($code), 'institution_type' => 'university',
            'country' => 'India', 'status' => 'active',
        ]);
    }

    private function admin(Institution $institution): User
    {
        $role = Role::firstOrCreate(['code' => 'institution_admin'], ['name' => 'Institution Admin', 'status' => 'active']);
        $user = User::create([
            'account_type' => 'institution', 'institution_id' => $institution->id,
            'name' => 'Admin', 'email' => strtolower($institution->code) . '@example.edu',
            'password' => Hash::make('StrongPass@123!'), 'status' => 'active',
        ]);
        DB::table('user_role_assignments')->insert([
            'institution_id' => $institution->id, 'user_id' => $user->id,
            'role_id' => $role->id, 'academic_unit_id' => null,
            'is_primary' => true, 'status' => 'active',
            'created_at' => now(), 'updated_at' => now(),
        ]);
        return $user;
    }

    private function staff(Institution $institution): User
    {
        $role = Role::firstOrCreate(['code' => 'faculty'], ['name' => 'Faculty', 'status' => 'active']);
        $user = User::create([
            'account_type' => 'institution', 'institution_id' => $institution->id,
            'name' => 'Staff', 'email' => 'staff.' . strtolower($institution->code) . '@example.edu',
            'password' => Hash::make('StrongPass@123!'), 'status' => 'active',
        ]);
        DB::table('user_role_assignments')->insert([
            'institution_id' => $institution->id, 'user_id' => $user->id,
            'role_id' => $role->id, 'academic_unit_id' => null,
            'is_primary' => true, 'status' => 'active',
            'created_at' => now(), 'updated_at' => now(),
        ]);
        return $user;
    }

    /** ---------------------------------------------------------------
       CATEGORIES
       --------------------------------------------------------------- */

    public function test_admin_can_create_and_list_categories(): void
    {
        $inst = $this->institution('VFC1');
        Sanctum::actingAs($this->admin($inst));

        $this->postJson('/api/visiting-faculty/categories', [
            'category_code' => 'chb', 'name' => 'Clock-Hour Basis',
            'base_honorarium_rate' => 500, 'max_hours_per_week' => 12,
            'max_hours_per_semester' => 200, 'is_active' => true,
        ])->assertCreated();

        $this->getJson('/api/visiting-faculty/categories')
            ->assertOk()
            ->assertJsonCount(1, 'categories');
    }

    public function test_duplicate_category_code_is_rejected(): void
    {
        $inst = $this->institution('VFC2');
        Sanctum::actingAs($this->admin($inst));

        $this->postJson('/api/visiting-faculty/categories', [
            'category_code' => 'chb', 'name' => 'Clock-Hour Basis',
        ])->assertCreated();

        $this->postJson('/api/visiting-faculty/categories', [
            'category_code' => 'chb', 'name' => 'Duplicate CHB',
        ])->assertUnprocessable();
    }

    public function test_non_admin_cannot_manage_categories(): void
    {
        $inst = $this->institution('VFC3');
        Sanctum::actingAs($this->staff($inst));

        $this->postJson('/api/visiting-faculty/categories', [
            'category_code' => 'chb', 'name' => 'Clock-Hour Basis',
        ])->assertForbidden();
    }

    /** ---------------------------------------------------------------
       APPOINTMENTS
       --------------------------------------------------------------- */

    public function test_admin_can_create_appointment(): void
    {
        $inst = $this->institution('VFA1');
        Sanctum::actingAs($this->admin($inst));

        $person = ExternalPersonProfile::create([
            'institution_id' => $inst->id, 'person_type' => 'visiting_faculty',
            'name' => 'Dr Visiting', 'contact_email' => 'visiting@example.edu',
            'is_active' => true,
        ]);

        $category = VisitingFacultyCategory::create([
            'institution_id' => $inst->id, 'category_code' => 'chb',
            'name' => 'Clock-Hour Basis', 'is_active' => true,
        ]);

        $this->postJson('/api/visiting-faculty/appointments', [
            'external_person_id' => $person->id,
            'visiting_faculty_category_id' => $category->id,
            'department' => 'Computer Science',
            'designation' => 'Visiting Professor',
            'start_date' => '2026-01-01',
            'contract_validity_from' => '2026-01-01',
            'contract_validity_to' => '2026-12-31',
            'approved_hours_per_week' => 12,
            'monthly_honorarium' => 15000,
            'status' => 'pending',
        ])->assertCreated();

        $this->getJson('/api/visiting-faculty/appointments')
            ->assertOk()
            ->assertJsonCount(1, 'appointments');
    }

    public function test_admin_can_approve_appointment(): void
    {
        $inst = $this->institution('VFA2');
        Sanctum::actingAs($this->admin($inst));

        $person = ExternalPersonProfile::create([
            'institution_id' => $inst->id, 'person_type' => 'visiting_faculty',
            'name' => 'Dr Visiting 2', 'contact_email' => 'visiting2@example.edu',
            'is_active' => true,
        ]);

        $category = VisitingFacultyCategory::create([
            'institution_id' => $inst->id, 'category_code' => 'adjunct',
            'name' => 'Adjunct Professor', 'is_active' => true,
        ]);

        $appointment = VisitingFacultyAppointment::create([
            'institution_id' => $inst->id, 'external_person_id' => $person->id,
            'visiting_faculty_category_id' => $category->id,
            'department' => 'Physics',
            'designation' => 'Adjunct Professor',
            'start_date' => '2026-01-01',
            'contract_validity_from' => '2026-01-01',
            'contract_validity_to' => '2026-12-31',
            'approved_hours_per_week' => 12,
            'monthly_honorarium' => 20000,
            'status' => 'pending',
        ]);

        $this->postJson("/api/visiting-faculty/appointments/{$appointment->id}/approve")
            ->assertOk();

        $this->assertDatabaseHas('visiting_faculty_appointments', [
            'id' => $appointment->id, 'status' => 'approved',
        ]);
    }

    public function test_tenant_isolation_for_appointments(): void
    {
        $instA = $this->institution('VFA3');
        $instB = $this->institution('VFA4');
        Sanctum::actingAs($this->admin($instA));

        $personA = ExternalPersonProfile::create([
            'institution_id' => $instA->id, 'person_type' => 'visiting_faculty',
            'name' => 'Dr A', 'contact_email' => 'dr-a@example.edu',
            'is_active' => true,
        ]);

        $catA = VisitingFacultyCategory::create([
            'institution_id' => $instA->id, 'category_code' => 'chb',
            'name' => 'Clock-Hour Basis', 'is_active' => true,
        ]);

        VisitingFacultyAppointment::create([
            'institution_id' => $instA->id, 'external_person_id' => $personA->id,
            'visiting_faculty_category_id' => $catA->id,
            'department' => 'Math',
            'designation' => 'Professor',
            'start_date' => '2026-01-01',
            'contract_validity_from' => '2026-01-01',
            'contract_validity_to' => '2026-12-31',
            'approved_hours_per_week' => 12,
            'monthly_honorarium' => 10000,
            'status' => 'active',
        ]);

        // Institution B admin should not see Institution A's appointments
        Sanctum::actingAs($this->admin($instB));
        $this->getJson('/api/visiting-faculty/appointments')
            ->assertOk()
            ->assertJsonCount(0, 'appointments');
    }

    /** ---------------------------------------------------------------
       CLAIMS
       --------------------------------------------------------------- */

    public function test_claim_workflow_submit_verify_approve(): void
    {
        $inst = $this->institution('VFC5');
        Sanctum::actingAs($this->admin($inst));

        $person = ExternalPersonProfile::create([
            'institution_id' => $inst->id, 'person_type' => 'visiting_faculty',
            'name' => 'Dr Claim', 'contact_email' => 'claim@example.edu',
            'is_active' => true,
        ]);

        $category = VisitingFacultyCategory::create([
            'institution_id' => $inst->id, 'category_code' => 'chb',
            'name' => 'Clock-Hour Basis', 'is_active' => true,
        ]);

        $appointment = VisitingFacultyAppointment::create([
            'institution_id' => $inst->id, 'external_person_id' => $person->id,
            'visiting_faculty_category_id' => $category->id,
            'department' => 'Chemistry',
            'designation' => 'Visiting Professor',
            'start_date' => '2026-01-01',
            'contract_validity_from' => '2026-01-01',
            'contract_validity_to' => '2026-12-31',
            'approved_hours_per_week' => 12,
            'monthly_honorarium' => 12000,
            'status' => 'active',
        ]);

        // Create claim as draft
        $claimResponse = $this->postJson('/api/visiting-faculty/claims', [
            'appointment_id' => $appointment->id,
            'claim_type' => 'honorarium',
            'period_from' => '2026-01',
            'period_to' => '2026-01',
            'total_hours' => 48,
            'total_amount' => 12000,
            'tds_deduction' => 1200,
            'net_amount' => 10800,
            'submission_note' => 'January honorarium',
        ])->assertCreated();

        $claimId = $claimResponse->json('claim.id');
        $this->assertDatabaseHas('visiting_faculty_claims', [
            'id' => $claimId, 'status' => 'draft',
        ]);

        // Submit claim
        $this->postJson("/api/visiting-faculty/claims/{$claimId}/submit")
            ->assertOk();

        $this->assertDatabaseHas('visiting_faculty_claims', [
            'id' => $claimId, 'status' => 'submitted',
        ]);

        // Verify claim
        $this->postJson("/api/visiting-faculty/claims/{$claimId}/verify", [
            'status' => 'verified',
            'verification_note' => 'Verified hours and rate.',
        ])->assertOk();

        $this->assertDatabaseHas('visiting_faculty_claims', [
            'id' => $claimId, 'status' => 'verified',
        ]);

        // Approve claim
        $this->postJson("/api/visiting-faculty/claims/{$claimId}/approve")
            ->assertOk();

        $this->assertDatabaseHas('visiting_faculty_claims', [
            'id' => $claimId, 'status' => 'approved',
        ]);
    }

    public function test_claim_net_amount_is_calculated(): void
    {
        $inst = $this->institution('VFC6');
        Sanctum::actingAs($this->admin($inst));

        $person = ExternalPersonProfile::create([
            'institution_id' => $inst->id, 'person_type' => 'visiting_faculty',
            'name' => 'Dr Calc', 'contact_email' => 'calc@example.edu',
            'is_active' => true,
        ]);

        $category = VisitingFacultyCategory::create([
            'institution_id' => $inst->id, 'category_code' => 'chb',
            'name' => 'Clock-Hour Basis', 'is_active' => true,
        ]);

        $appointment = VisitingFacultyAppointment::create([
            'institution_id' => $inst->id, 'external_person_id' => $person->id,
            'visiting_faculty_category_id' => $category->id,
            'department' => 'Math',
            'designation' => 'Professor',
            'start_date' => '2026-01-01',
            'contract_validity_from' => '2026-01-01',
            'contract_validity_to' => '2026-12-31',
            'approved_hours_per_week' => 12,
            'monthly_honorarium' => 10000,
            'status' => 'active',
        ]);

        $response = $this->postJson('/api/visiting-faculty/claims', [
            'appointment_id' => $appointment->id,
            'claim_type' => 'honorarium',
            'period_from' => '2026-01',
            'period_to' => '2026-01',
            'total_hours' => 40,
            'total_amount' => 10000,
            'tds_deduction' => 1000,
        ])->assertCreated();

        $this->assertSame('9000.00', $response->json('claim.net_amount'));
    }

    /** ---------------------------------------------------------------
       RATE SETTINGS
       --------------------------------------------------------------- */

    public function test_rate_settings_crud(): void
    {
        $inst = $this->institution('VFC7');
        Sanctum::actingAs($this->admin($inst));

        $category = VisitingFacultyCategory::create([
            'institution_id' => $inst->id, 'category_code' => 'industry_expert',
            'name' => 'Industry Expert', 'is_active' => true,
        ]);

        $this->postJson('/api/visiting-faculty/rate-settings', [
            'visiting_faculty_category_id' => $category->id,
            'assessment_type' => 'lecture',
            'rate_per_hour' => 1500,
            'ta_rate' => 500,
            'da_rate' => 300,
            'effective_from' => '2026-01-01',
            'is_active' => true,
        ])->assertCreated();

        $this->getJson('/api/visiting-faculty/rate-settings')
            ->assertOk()
            ->assertJsonCount(1, 'rate_settings');
    }
}
