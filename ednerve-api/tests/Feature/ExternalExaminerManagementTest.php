<?php

namespace Tests\Feature;

use App\Models\Institution;
use App\Models\Role;
use App\Models\User;
use App\Models\ExternalExaminer;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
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


    public function test_assignment_cannot_reference_an_examiner_from_another_institution(): void
    {
        $a = $this->institution('EXD');
        $b = $this->institution('EXE');
        $admin = $this->admin($a);
        $other = ExternalExaminer::create(['institution_id' => $b->id, 'examiner_type' => 'external', 'name' => 'Other', 'email' => 'other@example.edu']);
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
