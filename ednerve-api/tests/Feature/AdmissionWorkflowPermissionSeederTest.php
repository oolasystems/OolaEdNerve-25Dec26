<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class AdmissionWorkflowPermissionSeederTest extends TestCase
{
    use RefreshDatabase;

    public function test_university_admin_and_admissions_officer_can_approve_enrolment(): void
    {
        DB::table('roles')->insert([
            ['code' => 'institution_admin', 'name' => 'University Admin', 'status' => 'active'],
            ['code' => 'admissions_officer', 'name' => 'Admissions Officer', 'status' => 'active'],
        ]);

        $this->seed(\Database\Seeders\AdmissionWorkflowPermissionSeeder::class);

        $permissionId = DB::table('permissions')
            ->where('code', 'admissions.enrollment.approve')
            ->value('id');

        $this->assertNotNull($permissionId);

        foreach (['institution_admin', 'admissions_officer'] as $roleCode) {
            $roleId = DB::table('roles')->where('code', $roleCode)->value('id');

            $this->assertDatabaseHas('role_permission', [
                'role_id' => $roleId,
                'permission_id' => $permissionId,
            ]);
        }

        $officerRoleId = DB::table('roles')->where('code', 'admissions_officer')->value('id');
        foreach (['admissions.policy.manage', 'admissions.counselling.manage', 'admissions.import.manage'] as $code) {
            $id = DB::table('permissions')->where('code', $code)->value('id');
            $this->assertNotNull($id);
            $this->assertDatabaseHas('role_permission', [
                'role_id' => $officerRoleId,
                'permission_id' => $id,
            ]);
        }
    }
}
