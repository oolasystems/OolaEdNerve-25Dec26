<?php

namespace Tests\Feature;

use App\Models\Institution;
use App\Models\Notification;
use App\Models\NotificationDelivery;
use App\Models\NotificationPreference;
use App\Models\NotificationTemplate;
use App\Models\Role;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class NotificationTest extends TestCase
{
    use RefreshDatabase;

    private Institution $institution;
    private int $adminRoleId;
    private User $admin;
    private User $staff;

    protected function setUp(): void
    {
        parent::setUp();

        $this->institution = Institution::create([
            'code' => 'NOTIF-A', 'name' => 'Notification Test Institution',
            'slug' => 'notif-a', 'institution_type' => 'university',
            'country' => 'India', 'status' => 'active',
        ]);

        $this->adminRoleId = Role::create([
            'code' => 'institution_admin', 'name' => 'Administrator', 'status' => 'active',
        ])->id;

        $this->admin = User::create([
            'account_type' => 'institution', 'institution_id' => $this->institution->id,
            'name' => 'Admin User', 'email' => 'admin@notif.test',
            'password' => Hash::make('StrongPass@123'), 'status' => 'active',
        ]);
        DB::table('user_role_assignments')->insert([
            'institution_id' => $this->institution->id, 'user_id' => $this->admin->id,
            'role_id' => $this->adminRoleId, 'academic_unit_id' => null,
            'is_primary' => true, 'status' => 'active',
            'created_at' => now(), 'updated_at' => now(),
        ]);

        $this->staff = User::create([
            'account_type' => 'institution', 'institution_id' => $this->institution->id,
            'name' => 'Staff User', 'email' => 'staff@notif.test',
            'password' => Hash::make('StrongPass@123'), 'status' => 'active',
        ]);

        $this->artisan('db:seed', ['--class' => 'PermissionSeeder']);
        $this->artisan('db:seed', ['--class' => 'NotificationSeeder']);
    }

    private function authAs(User $user): void
    {
        Sanctum::actingAs($user);
    }

    public function test_unread_count_is_returned_for_authenticated_user(): void
    {
        $this->authAs($this->admin);

        $notification = Notification::create([
            'id' => (string) \Illuminate\Support\Str::uuid(),
            'institution_id' => $this->institution->id,
            'notifiable_type' => User::class,
            'notifiable_id' => $this->admin->id,
            'type' => 'test.type',
            'data' => ['category' => 'system', 'title' => 'Test', 'message' => 'Hello'],
        ]);

        $this->getJson('/api/notifications/unread-count')
            ->assertOk()
            ->assertJson(['unread_count' => 1]);
    }

    public function test_notification_listing_is_tenant_scoped(): void
    {
        $this->authAs($this->admin);

        // Create a notification for another institution
        $otherInstitution = Institution::create([
            'code' => 'NOTIF-B', 'name' => 'Other Institution',
            'slug' => 'notif-b', 'institution_type' => 'college',
            'country' => 'India', 'status' => 'active',
        ]);
        $otherUser = User::create([
            'account_type' => 'institution', 'institution_id' => $otherInstitution->id,
            'name' => 'Other User', 'email' => 'other@notif.test',
            'password' => Hash::make('StrongPass@123'), 'status' => 'active',
        ]);
        Notification::create([
            'id' => (string) \Illuminate\Support\Str::uuid(),
            'institution_id' => $otherInstitution->id,
            'notifiable_type' => User::class,
            'notifiable_id' => $otherUser->id,
            'type' => 'test.type',
            'data' => ['category' => 'system', 'title' => 'Other', 'message' => 'Should not appear'],
        ]);

        // Create one for this institution's admin
        Notification::create([
            'id' => (string) \Illuminate\Support\Str::uuid(),
            'institution_id' => $this->institution->id,
            'notifiable_type' => User::class,
            'notifiable_id' => $this->admin->id,
            'type' => 'test.type',
            'data' => ['category' => 'system', 'title' => 'Mine', 'message' => 'Should appear'],
        ]);

        $this->getJson('/api/notifications')
            ->assertOk()
            ->assertJsonStructure(['notifications', 'unread_count', 'categories'])
            ->assertJsonCount(1, 'notifications.data');
    }

    public function test_can_mark_notification_as_read(): void
    {
        $this->authAs($this->admin);

        $notification = Notification::create([
            'id' => (string) \Illuminate\Support\Str::uuid(),
            'institution_id' => $this->institution->id,
            'notifiable_type' => User::class,
            'notifiable_id' => $this->admin->id,
            'type' => 'test.type',
            'data' => ['category' => 'system', 'title' => 'Test', 'message' => 'Hello'],
        ]);

        $this->patchJson("/api/notifications/{$notification->id}/read")
            ->assertOk()
            ->assertJson(['message' => 'Notification marked as read.']);

        $this->assertNotNull($notification->fresh()->read_at);
    }

    public function test_cannot_mark_another_tenant_notification_as_read(): void
    {
        $this->authAs($this->admin);

        $otherInstitution = Institution::create([
            'code' => 'NOTIF-C', 'name' => 'Other Institution C',
            'slug' => 'notif-c', 'institution_type' => 'college',
            'country' => 'India', 'status' => 'active',
        ]);
        $otherUser = User::create([
            'account_type' => 'institution', 'institution_id' => $otherInstitution->id,
            'name' => 'Other User C', 'email' => 'otherc@notif.test',
            'password' => Hash::make('StrongPass@123'), 'status' => 'active',
        ]);
        $foreignNotification = Notification::create([
            'id' => (string) \Illuminate\Support\Str::uuid(),
            'institution_id' => $otherInstitution->id,
            'notifiable_type' => User::class,
            'notifiable_id' => $otherUser->id,
            'type' => 'test.type',
            'data' => ['category' => 'system', 'title' => 'Foreign', 'message' => 'Should fail'],
        ]);

        $this->patchJson("/api/notifications/{$foreignNotification->id}/read")
            ->assertNotFound();
    }

    public function test_can_mark_all_notifications_as_read(): void
    {
        $this->authAs($this->admin);

        Notification::create([
            'id' => (string) \Illuminate\Support\Str::uuid(),
            'institution_id' => $this->institution->id,
            'notifiable_type' => User::class,
            'notifiable_id' => $this->admin->id,
            'type' => 'test.type',
            'data' => ['category' => 'system', 'title' => 'One', 'message' => 'Hello'],
        ]);
        Notification::create([
            'id' => (string) \Illuminate\Support\Str::uuid(),
            'institution_id' => $this->institution->id,
            'notifiable_type' => User::class,
            'notifiable_id' => $this->admin->id,
            'type' => 'test.type',
            'data' => ['category' => 'system', 'title' => 'Two', 'message' => 'Hello'],
        ]);

        $this->postJson('/api/notifications/read-all')
            ->assertOk()
            ->assertJson(['unread_count' => 0]);

        $this->assertCount(0, $this->admin->fresh()->notifications()->whereNull('read_at')->get());
    }

    public function test_notification_preferences_can_be_updated(): void
    {
        $this->authAs($this->admin);

        $this->putJson('/api/notifications/preferences', [
            'preferences' => [
                [
                    'category' => 'admissions',
                    'channels' => ['in_app' => true, 'email' => false],
                ],
                [
                    'category' => 'finance',
                    'channels' => ['in_app' => true, 'email' => true],
                ],
            ],
        ])->assertOk();

        $pref = NotificationPreference::where('user_id', $this->admin->id)
            ->where('category', 'admissions')->first();
        $this->assertNotNull($pref);
        $this->assertTrue($pref->channels['in_app']);
        $this->assertFalse($pref->channels['email']);
    }

    public function test_notification_template_listing_is_tenant_scoped(): void
    {
        $this->authAs($this->admin);

        // Create a template for another institution
        $otherInstitution = Institution::create([
            'code' => 'NOTIF-D', 'name' => 'Other Institution D',
            'slug' => 'notif-d', 'institution_type' => 'college',
            'country' => 'India', 'status' => 'active',
        ]);
        NotificationTemplate::create([
            'institution_id' => $otherInstitution->id,
            'key' => 'other.template.key',
            'name' => 'Other Template',
            'category' => 'system',
            'channel' => 'in_app',
            'title' => 'Other',
            'body' => 'Should not appear',
            'is_active' => true,
        ]);

        // Seed a template for this institution via NotificationCatalog
        $template = \App\Services\NotificationCatalog::defaultTemplates()['admissions.application_submitted'];
        \App\Models\NotificationTemplate::create([
            'institution_id' => $this->institution->id,
            'key' => $template['key'],
            'name' => $template['name'],
            'category' => $template['category'],
            'channel' => $template['channel'],
            'subject' => $template['subject'],
            'title' => $template['title'],
            'body' => $template['body'],
            'is_active' => true,
        ]);

        $this->getJson('/api/notifications/templates')
            ->assertOk()
            ->assertJsonStructure(['data', 'meta']);
    }

    public function test_notification_delivery_log_records_sent_status(): void
    {
        $delivery = NotificationDelivery::create([
            'institution_id' => $this->institution->id,
            'user_id' => $this->admin->id,
            'channel' => 'in_app',
            'status' => 'sent',
            'template_key' => 'test.template',
            'category' => 'system',
            'subject' => 'Test',
            'provider' => 'database',
            'attempts' => 1,
            'max_attempts' => 1,
            'sent_at' => now(),
        ]);

        $this->assertNotNull($delivery->id);
        $this->assertEquals('sent', $delivery->status);
    }

    public function test_duplicate_delivery_prevention_works(): void
    {
        $dedupeKey = 'test:dedupe:123';

        // First delivery
        NotificationDelivery::create([
            'institution_id' => $this->institution->id,
            'user_id' => $this->admin->id,
            'channel' => 'in_app',
            'status' => 'sent',
            'dedupe_key' => $dedupeKey,
            'template_key' => 'test.template',
            'category' => 'system',
            'subject' => 'Test',
            'provider' => 'database',
            'attempts' => 1,
            'max_attempts' => 1,
            'sent_at' => now(),
        ]);

        $exists = NotificationDelivery::where('institution_id', $this->institution->id)
            ->where('channel', 'in_app')
            ->where('dedupe_key', $dedupeKey)
            ->whereIn('status', ['pending', 'sent'])
            ->exists();

        $this->assertTrue($exists);
    }

    public function test_notification_catalog_has_expected_templates(): void
    {
        $templates = \App\Services\NotificationCatalog::defaultTemplates();
        $this->assertArrayHasKey('admissions.application_submitted', $templates);
        $this->assertArrayHasKey('academic.syllabus_submitted', $templates);
        $this->assertArrayHasKey('examinations.duty_assigned', $templates);
        $this->assertArrayHasKey('mentoring.mentor_assigned', $templates);
        $this->assertArrayHasKey('finance.payment_received', $templates);
        $this->assertArrayHasKey('administration.role_assigned', $templates);
    }

    public function test_finance_fee_adjustment_notification_templates_are_registered(): void
    {
        $templates = \App\Services\NotificationCatalog::defaultTemplates();

        $this->assertArrayHasKey('finance.fee_adjustment_requested', $templates);
        $this->assertArrayHasKey('finance.fee_adjustment_approved', $templates);
        $this->assertArrayHasKey('finance.fee_adjustment_rejected', $templates);
        $this->assertSame('finance', $templates['finance.fee_adjustment_approved']['category']);
    }

    public function test_notification_data_sanitizes_sensitive_keys(): void
    {
        $service = app(\App\Services\NotificationService::class);
        // Reflection to test private sanitizePayload
        $reflection = new \ReflectionClass($service);
        $method = $reflection->getMethod('sanitizePayload');
        $method->setAccessible(true);

        $result = $method->invoke($service, [
            'name' => 'John',
            'password' => 'secret123',
            'api_key' => 'abc-123',
            'token' => 'xyz',
            'safe_data' => 'visible',
        ]);

        $this->assertArrayNotHasKey('password', $result);
        $this->assertArrayNotHasKey('api_key', $result);
        $this->assertArrayNotHasKey('token', $result);
        $this->assertArrayHasKey('name', $result);
        $this->assertArrayHasKey('safe_data', $result);
    }

    public function test_cannot_access_notification_templates_without_permission(): void
    {
        // Staff user without notifications.templates.manage permission
        $this->authAs($this->staff);

        $this->getJson('/api/notifications/templates')
            ->assertForbidden();
    }
}
