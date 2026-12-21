<?php

namespace Tests\Feature;

use App\Models\Institution;
use App\Models\Role;
use App\Models\Subject;
use App\Models\SubjectCategory;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class SubjectCategoryTest extends TestCase
{
    use RefreshDatabase;

    private Institution $institution;

    private User $admin;

    protected function setUp(): void
    {
        parent::setUp();

        $this->institution = Institution::create([
            'code' => 'SCT',
            'name' => 'Subject Category Test',
            'slug' => 'sct',
            'institution_type' => 'university',
            'country' => 'India',
            'status' => 'active',
        ]);

        $adminRole = Role::create(['code' => 'institution_admin', 'name' => 'Institution Admin', 'status' => 'active']);
        $this->artisan('db:seed', ['--class' => 'PermissionSeeder']);

        $this->admin = User::create([
            'account_type' => 'institution',
            'institution_id' => $this->institution->id,
            'name' => 'Category Admin',
            'email' => 'category.admin@test',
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

    public function test_category_can_be_updated_and_deleted_when_unused(): void
    {
        Sanctum::actingAs($this->admin);

        $created = $this->postJson('/api/subject-categories', [
            'code' => 'E2E-CAT',
            'name' => 'E2E Category',
        ])->assertCreated();

        $id = (int) $created->json('category.id');

        $this->patchJson("/api/subject-categories/{$id}", [
            'name' => 'E2E Category Updated',
            'status' => 'inactive',
        ])->assertOk()
            ->assertJsonPath('category.name', 'E2E Category Updated')
            ->assertJsonPath('category.status', 'inactive');

        $this->deleteJson("/api/subject-categories/{$id}")
            ->assertOk()
            ->assertJsonPath('message', 'Subject category removed.');

        $this->assertDatabaseMissing('subject_categories', ['id' => $id]);
    }

    public function test_category_in_use_cannot_be_deleted(): void
    {
        Sanctum::actingAs($this->admin);

        $category = SubjectCategory::create([
            'institution_id' => $this->institution->id,
            'code' => 'USED',
            'name' => 'Used Category',
            'status' => 'active',
        ]);

        Subject::create([
            'institution_id' => $this->institution->id,
            'subject_category_id' => $category->id,
            'code' => 'CAT101',
            'name' => 'Categorised Subject',
            'credits' => 3,
            'subject_type' => 'theory',
            'status' => 'active',
        ]);

        $this->deleteJson("/api/subject-categories/{$category->id}")
            ->assertStatus(409);

        $this->assertDatabaseHas('subject_categories', ['id' => $category->id]);
    }
}
