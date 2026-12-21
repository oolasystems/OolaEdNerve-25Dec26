<?php

namespace Tests\Feature;

use App\Models\FeeHead;
use App\Models\Institution;
use App\Models\Role;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class FinanceStructureTest extends TestCase
{
    use RefreshDatabase;

    private Institution $institution;

    private User $admin;

    protected function setUp(): void
    {
        parent::setUp();

        $this->institution = Institution::create([
            'code' => 'FST',
            'name' => 'Finance Structure Test',
            'slug' => 'fst',
            'institution_type' => 'university',
            'country' => 'India',
            'status' => 'active',
        ]);

        $adminRole = Role::create(['code' => 'institution_admin', 'name' => 'Institution Admin', 'status' => 'active']);
        $this->artisan('db:seed', ['--class' => 'PermissionSeeder']);

        $this->admin = User::create([
            'account_type' => 'institution',
            'institution_id' => $this->institution->id,
            'name' => 'Finance Admin',
            'email' => 'finance.admin@test',
            'password' => Hash::make('StrongPass@123'),
            'status' => 'active',
        ]);

        \DB::table('user_role_assignments')->insert([
            'institution_id' => $this->institution->id,
            'user_id' => $this->admin->id,
            'role_id' => $adminRole->id,
            'academic_unit_id' => null,
            'is_primary' => true,
            'status' => 'active',
            'created_at' => now(),
            'updated_at' => now(),
        ]);
    }

    public function test_institution_admin_can_update_a_fee_structure(): void
    {
        Sanctum::actingAs($this->admin);

        $head = FeeHead::create([
            'institution_id' => $this->institution->id,
            'code' => 'TUI',
            'name' => 'Tuition Fees',
            'status' => 'active',
        ]);

        $created = $this->postJson('/api/finance/structures', [
            'fee_head_id' => $head->id,
            'amount' => 1000,
            'frequency' => 'annual',
        ])->assertCreated();

        $id = (int) $created->json('structure.id');

        $this->patchJson("/api/finance/structures/{$id}", ['amount' => 1500])
            ->assertOk()
            ->assertJsonPath('structure.amount', '1500.00');

        $this->assertDatabaseHas('fee_structures', [
            'id' => $id,
            'amount' => 1500,
        ]);
    }

    public function test_institution_admin_can_delete_a_fee_structure(): void
    {
        Sanctum::actingAs($this->admin);

        $head = FeeHead::create([
            'institution_id' => $this->institution->id,
            'code' => 'MIS',
            'name' => 'Miscellaneous',
            'status' => 'active',
        ]);

        $created = $this->postJson('/api/finance/structures', [
            'fee_head_id' => $head->id,
            'amount' => 750,
            'frequency' => 'annual',
        ])->assertCreated();

        $id = (int) $created->json('structure.id');

        $this->deleteJson("/api/finance/structures/{$id}")
            ->assertOk()
            ->assertJsonPath('message', 'Fee structure removed.');

        $this->assertDatabaseMissing('fee_structures', ['id' => $id]);
    }
}
