<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class NotificationSeeder extends Seeder
{
    public function run(): void
    {
        // Ensure notification permissions exist in the catalogue (idempotent).
        $permissionCodes = [
            'notifications.view',
            'notifications.preferences.manage',
            'notifications.templates.manage',
            'notifications.deliveries.view',
        ];

        $descriptions = [
            'notifications.view' => 'View in-app notifications and notification centre.',
            'notifications.preferences.manage' => 'Manage personal notification channel preferences.',
            'notifications.templates.manage' => 'Create and edit institution notification templates.',
            'notifications.deliveries.view' => 'View notification delivery attempts and failures.',
        ];

        foreach ($permissionCodes as $code) {
            DB::table('permissions')->updateOrInsert(
                ['code' => $code],
                [
                    'name' => ucwords(str_replace(['.', '_'], ' ', $code)),
                    'module' => 'notifications',
                    'description' => $descriptions[$code] ?? 'Notification system permission: ' . $code,
                    'status' => 'active',
                    'is_system' => true,
                    'updated_at' => now(),
                    'created_at' => now(),
                ]
            );
        }

        // Grant notification permissions to institution_admin role by default.
        $adminRole = DB::table('roles')->where('code', 'institution_admin')->first();
        if ($adminRole) {
            foreach ($permissionCodes as $code) {
                $perm = DB::table('permissions')->where('code', $code)->first();
                if ($perm) {
                    DB::table('role_permission')->updateOrInsert(
                        ['role_id' => $adminRole->id, 'permission_id' => $perm->id],
                        ['updated_at' => now(), 'created_at' => now()]
                    );
                }
            }
        }
    }
}
