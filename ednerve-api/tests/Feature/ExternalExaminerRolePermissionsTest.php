<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class ExternalExaminerRolePermissionsTest extends TestCase
{
    use RefreshDatabase;

    public function test_institution_admin_and_examination_officer_receive_external_examiner_permissions(): void
    {
        $this->seed(\Database\Seeders\RoleSeeder::class);
        $this->seed(\Database\Seeders\PermissionSeeder::class);

        $permissionIds = DB::table('permissions')
            ->whereIn('code', [
                'external_examiners.view',
                'external_examiners.manage',
            ])
            ->pluck('id', 'code');

        $this->assertCount(2, $permissionIds);

        foreach (['institution_admin', 'examination_officer'] as $roleCode) {
            $roleId = DB::table('roles')->where('code', $roleCode)->value('id');
            $this->assertNotNull($roleId, "Expected role [{$roleCode}] to exist.");

            foreach (['external_examiners.view', 'external_examiners.manage'] as $permissionCode) {
                $this->assertTrue(
                    DB::table('role_permission')
                        ->where('role_id', $roleId)
                        ->where('permission_id', $permissionIds[$permissionCode])
                        ->exists(),
                    "Role [{$roleCode}] should receive [{$permissionCode}]."
                );
            }
        }
    }

    public function test_permission_seeder_is_safe_to_rerun_for_existing_role_assignments(): void
    {
        $this->seed(\Database\Seeders\RoleSeeder::class);
        $this->seed(\Database\Seeders\PermissionSeeder::class);
        $this->seed(\Database\Seeders\PermissionSeeder::class);

        foreach (['institution_admin', 'examination_officer'] as $roleCode) {
            $roleId = DB::table('roles')->where('code', $roleCode)->value('id');
            $permissionIds = DB::table('permissions')
                ->whereIn('code', ['external_examiners.view', 'external_examiners.manage'])
                ->pluck('id');

            $this->assertSame(
                2,
                DB::table('role_permission')
                    ->where('role_id', $roleId)
                    ->whereIn('permission_id', $permissionIds)
                    ->count()
            );
        }
    }
}
