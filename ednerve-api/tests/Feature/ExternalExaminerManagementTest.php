<?php

namespace Tests\Feature;

use App\Models\Institution;
use App\Models\Role;
use App\Models\User;
use App\Models\ExternalExaminer;
use App\Models\ExternalPersonProfile;
use App\Models\ExternalPersonEmailChange;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Schema;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ExternalExaminerManagementTest extends TestCase
{
    use RefreshDatabase;

    public function test_examiner_directory_is_scoped_to_authenticated_institution(): void
    {
        $a = $this->institution('EXA'); $b = $this->institution('EXB');
        $admin = $this->admin($a);
        Sanctum::actingAs($admin);
        $created = $this->postJson('/api/external-examiners', [
            'examiner_type' => 'external', 'name' => 'Dr External', 'email' => 'external@example.edu',
        ])->assertCreated()->assertJsonPath('examiner.name', 'Dr External');
        $id = $created->json('examiner.id');
        $this->getJson('/api/external-examiners')->assertOk()->assertJsonCount(1, 'examiners');
        $this->assertDatabaseHas('external_examiners', ['id' => $id, 'institution_id' => $a->id]);
        $this->assertDatabaseHas('external_person_profiles', ['contact_email' => 'external@example.edu']);
        $this->assertFalse(Schema::hasColumn('external_examiners', 'email'));
        $this->assertTrue(Schema::hasColumn('external_person_profiles', 'contact_email'));
        $this->assertDatabaseMissing('external_examiners', ['id' => $id, 'institution_id' => $b->id]);
    }

    public function test_duplicate_examiner_email_is_rejected_within_institution(): void
    {
        $institution = $this->institution('EXC');
        Sanctum::actingAs($this->admin($institution));
        $payload = ['examiner_type' => 'external', 'name' => 'Dr One', 'email' => 'same@example.edu'];
        $this->postJson('/api/external-examiners', $payload)->assertCreated();
        $this->postJson('/api/external-examiners', $payload)->assertUnprocessable();
    }



    public function test_editing_linked_examiner_email_updates_the_single_user_identity(): void
    {
        Mail::fake();
        $institution = $this->institution('EXMAIL');
        $admin = $this->admin($institution);
        $user = User::create([
            'account_type' => 'institution', 'institution_id' => $institution->id,
            'name' => 'Dr Linked', 'email' => 'old.examiner@example.edu',
            'password' => Hash::make('StrongPassword123!'), 'status' => 'active',
            'email_verified_at' => now(),
        ]);
        $person = ExternalPersonProfile::create([
            'institution_id' => $institution->id, 'user_id' => $user->id,
            'person_type' => 'external_examiner', 'name' => 'Dr Linked',
            'contact_email' => 'old.examiner@example.edu',
        ]);
        $examiner = ExternalExaminer::create([
            'institution_id' => $institution->id, 'external_person_id' => $person->id,
            'examiner_type' => 'external', 'name' => 'Dr Linked',
        ]);

        Sanctum::actingAs($admin);
        $this->patchJson('/api/external-examiners/'.$examiner->id, [
            'email' => 'new.examiner@example.edu',
        ])->assertOk()->assertJsonPath('email_verification_pending', true);

        $this->assertDatabaseHas('users', ['id' => $user->id, 'email' => 'new.examiner@example.edu', 'email_verified_at' => null]);
        $this->assertDatabaseHas('external_person_profiles', ['id' => $person->id, 'contact_email' => 'new.examiner@example.edu']);
        $this->assertDatabaseMissing('users', ['email' => 'old.examiner@example.edu']);
        $this->assertDatabaseHas('external_person_email_changes', [
            'user_id' => $user->id, 'old_email' => 'old.examiner@example.edu',
            'new_email' => 'new.examiner@example.edu', 'requested_by' => $admin->id,
        ]);
        $this->assertDatabaseHas('audit_logs', [
            'event' => 'external_person.email_change.requested',
            'module' => 'external_people',
        ]);
    }

    public function test_external_person_email_change_verification_is_single_use(): void
    {
        $institution = $this->institution('EXVERIFY');
        $user = User::create([
            'account_type' => 'institution', 'institution_id' => $institution->id,
            'name' => 'Dr Verify', 'email' => 'verify.new@example.edu',
            'password' => Hash::make('StrongPassword123!'), 'status' => 'active',
        ]);
        $person = ExternalPersonProfile::create([
            'institution_id' => $institution->id, 'user_id' => $user->id,
            'person_type' => 'external_examiner', 'name' => 'Dr Verify',
            'contact_email' => 'verify.new@example.edu',
        ]);
        $rawToken = str_repeat('a', 64);
        $change = ExternalPersonEmailChange::create([
            'institution_id' => $institution->id, 'external_person_id' => $person->id,
            'user_id' => $user->id, 'old_email' => 'verify.old@example.edu',
            'new_email' => 'verify.new@example.edu', 'token_hash' => hash('sha256', $rawToken),
            'expires_at' => now()->addHour(),
        ]);

        $this->postJson('/api/public/external-person/verify-email', ['token' => $rawToken])
            ->assertOk();
        $this->assertNotNull($user->fresh()->email_verified_at);
        $this->assertNotNull($change->fresh()->verified_at);

        $this->postJson('/api/public/external-person/verify-email', ['token' => $rawToken])
            ->assertUnprocessable();
    }

    public function test_expired_external_person_email_change_is_marked_expired(): void
    {
        $institution = $this->institution('EXEXPIRED');
        $user = User::create([
            'account_type' => 'institution', 'institution_id' => $institution->id,
            'name' => 'Dr Expired', 'email' => 'expired@example.edu',
            'password' => Hash::make('StrongPassword123!'), 'status' => 'active',
        ]);
        $person = ExternalPersonProfile::create([
            'institution_id' => $institution->id, 'user_id' => $user->id,
            'person_type' => 'external_examiner', 'name' => 'Dr Expired',
            'contact_email' => 'expired@example.edu',
        ]);
        $rawToken = str_repeat('b', 64);
        $change = ExternalPersonEmailChange::create([
            'institution_id' => $institution->id, 'external_person_id' => $person->id,
            'user_id' => $user->id, 'old_email' => 'expired.old@example.edu',
            'new_email' => 'expired@example.edu', 'token_hash' => hash('sha256', $rawToken),
            'expires_at' => now()->subMinute(),
        ]);

        $this->postJson('/api/public/external-person/verify-email', ['token' => $rawToken])
            ->assertUnprocessable();
        $this->assertNotNull($change->fresh()->expired_at);
        $this->assertNull($user->fresh()->email_verified_at);
    }


    public function test_institution_admin_can_verify_external_person_profile_and_audit_it(): void
    {
        $institution = $this->institution('EXPROFILEVERIFY');
        $admin = $this->admin($institution);
        $person = ExternalPersonProfile::create([
            'institution_id' => $institution->id,
            'person_type' => 'visiting_faculty',
            'name' => 'Dr Visiting',
            'contact_email' => 'visiting@example.edu',
        ]);

        Sanctum::actingAs($admin);
        $this->patchJson('/api/external-people/'.$person->id.'/verify-profile', [
            'verification_note' => 'Identity and credentials checked.',
        ])->assertOk()
            ->assertJsonPath('message', 'External-person profile verified successfully.')
            ->assertJsonPath('person.verified_by', $admin->id)
            ->assertJsonPath('person.verification_note', 'Identity and credentials checked.');

        $this->assertDatabaseHas('external_person_profiles', [
            'id' => $person->id,
            'verified_by' => $admin->id,
            'verification_note' => 'Identity and credentials checked.',
        ]);
        $this->assertDatabaseHas('audit_logs', [
            'institution_id' => $institution->id,
            'actor_user_id' => $admin->id,
            'event' => 'external_person.profile.verified',
            'module' => 'external_people',
            'subject_id' => $person->id,
        ]);
    }

    public function test_external_person_profile_verification_cannot_cross_institution_boundary(): void
    {
        $institutionA = $this->institution('EXPROFILEA');
        $institutionB = $this->institution('EXPROFILEB');
        $person = ExternalPersonProfile::create([
            'institution_id' => $institutionB->id,
            'person_type' => 'visiting_faculty',
            'name' => 'Other Institution',
            'contact_email' => 'other.institution@example.edu',
        ]);

        Sanctum::actingAs($this->admin($institutionA));
        $this->patchJson('/api/external-people/'.$person->id.'/verify-profile')
            ->assertNotFound();

        $this->assertDatabaseHas('external_person_profiles', [
            'id' => $person->id,
            'verified_at' => null,
            'verified_by' => null,
        ]);
    }

    public function test_assignment_cannot_reference_an_examiner_from_another_institution(): void
    {
        $a = $this->institution('EXD');
        $b = $this->institution('EXE');
        $admin = $this->admin($a);
        $otherPerson = ExternalPersonProfile::create(['institution_id' => $b->id, 'person_type' => 'external_examiner', 'name' => 'Other', 'contact_email' => 'other@example.edu']);
        $other = ExternalExaminer::create(['institution_id' => $b->id, 'external_person_id' => $otherPerson->id, 'examiner_type' => 'external', 'name' => 'Other']);
        Sanctum::actingAs($admin);

        $this->postJson('/api/external-examiner-assignments', [
            'examiner_id' => $other->id,
            'assessment_type' => 'viva',
            'title' => 'PhD Viva',
        ])->assertUnprocessable();
    }

    public function test_overlapping_assignments_for_the_same_examiner_are_rejected(): void
    {
        $institution = $this->institution('EXF');
        Sanctum::actingAs($this->admin($institution));
        $examiner = $this->postJson('/api/external-examiners', [
            'examiner_type' => 'external', 'name' => 'Dr Schedule', 'email' => 'schedule@example.edu',
        ])->assertCreated()->json('examiner');
        $payload = [
            'examiner_id' => $examiner['id'], 'assessment_type' => 'practical', 'title' => 'Lab Assessment',
            'scheduled_date' => '2027-01-15', 'start_time' => '10:00', 'end_time' => '12:00',
        ];
        $this->postJson('/api/external-examiner-assignments', $payload)->assertCreated();
        $this->postJson('/api/external-examiner-assignments', [...$payload, 'title' => 'Second Lab'])->assertUnprocessable();
    }

    public function test_claim_status_must_follow_the_approval_sequence(): void
    {
        $institution = $this->institution('EXG');
        $admin = $this->admin($institution);
        Sanctum::actingAs($admin);
        $examiner = $this->postJson('/api/external-examiners', [
            'examiner_type' => 'external', 'name' => 'Dr Claim', 'email' => 'claim@example.edu',
        ])->assertCreated()->json('examiner');
        $assignment = $this->postJson('/api/external-examiner-assignments', [
            'examiner_id' => $examiner['id'], 'assessment_type' => 'project', 'title' => 'Project Review',
        ])->assertCreated()->json('assignment');
        DB::table('external_examiner_assignments')->where('id', $assignment['id'])->update([
            'status' => 'completed', 'claim_status' => 'submitted',
        ]);
        $this->patchJson("/api/external-examiner-assignments/{$assignment['id']}/claim", [
            'claim_status' => 'paid',
        ])->assertUnprocessable();
        $this->assertDatabaseHas('external_examiner_assignments', ['id' => $assignment['id'], 'claim_status' => 'submitted']);
    }

    private function institution(string $code): Institution
    {
        return Institution::create(['code'=>$code,'name'=>"{$code} College",'slug'=>strtolower($code),'institution_type'=>'university','country'=>'India','status'=>'active']);
    }

    private function admin(Institution $institution): User
    {
        $role = Role::firstOrCreate(['code'=>'institution_admin'],['name'=>'Institution Admin','status'=>'active']);
        $user = User::create(['account_type'=>'institution','institution_id'=>$institution->id,'name'=>'Admin','email'=>strtolower($institution->code).'@example.edu','password'=>Hash::make('StrongPass@123'),'status'=>'active']);
        DB::table('user_role_assignments')->insert(['institution_id'=>$institution->id,'user_id'=>$user->id,'role_id'=>$role->id,'academic_unit_id'=>null,'is_primary'=>true,'status'=>'active','created_at'=>now(),'updated_at'=>now()]);
        return $user;
    }
}
