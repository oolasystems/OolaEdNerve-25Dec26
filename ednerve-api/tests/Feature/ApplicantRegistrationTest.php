<?php

namespace Tests\Feature;

use App\Models\AdmissionApplicant;
use App\Models\AdmissionApplicantVerificationToken;
use App\Models\Institution;
use App\Notifications\AdmissionApplicantEmailVerification;
use App\Notifications\AdmissionApplicantPasswordReset;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

class ApplicantRegistrationTest extends TestCase
{
    use RefreshDatabase;

    private Institution $institution;
    private Institution $otherInstitution;

    protected function setUp(): void
    {
        parent::setUp();

        $this->institution = Institution::create([
            'code' => 'APPA',
            'name' => 'Applicant Test University',
            'slug' => 'appa',
            'institution_type' => 'university',
            'country' => 'India',
            'status' => 'active',
            'applicant_portal_origin' => 'https://ednerve.example.test',
            'applicant_portal_entry_path' => '/',
        ]);

        $this->otherInstitution = Institution::create([
            'code' => 'APPB',
            'name' => 'Other Test University',
            'slug' => 'appb',
            'institution_type' => 'university',
            'country' => 'India',
            'status' => 'active',
            'applicant_portal_origin' => 'https://ednerve.example.test',
            'applicant_portal_entry_path' => '/',
        ]);

        config(['app.frontend_url' => 'https://ednerve.example.test']);
    }

    public function test_applicant_can_register_and_only_a_token_hash_is_persisted(): void
    {
        Notification::fake();

        $this->postJson('/api/public/applicants/register', [
            'institution_code' => 'APPA',
            'full_name' => 'Aarav Sharma',
            'email' => 'Aarav@Example.Test',
            'mobile_country_code' => '+91',
            'mobile' => '9876543210',
        ])->assertAccepted();

        $applicant = AdmissionApplicant::firstOrFail();
        $this->assertSame('aarav@example.test', $applicant->normalized_email);
        $this->assertSame('pending_verification', $applicant->status);
        $this->assertNull($applicant->password);

        $token = AdmissionApplicantVerificationToken::firstOrFail();
        $this->assertSame($this->institution->id, $token->institution_id);
        $this->assertSame($applicant->id, $token->applicant_id);
        $this->assertSame(64, strlen($token->token_hash));
        $this->assertNull($token->consumed_at);

        Notification::assertSentTo($applicant, AdmissionApplicantEmailVerification::class);
    }

    public function test_duplicate_email_is_scoped_to_the_institution_and_does_not_create_another_applicant(): void
    {
        Notification::fake();

        $payload = [
            'institution_code' => 'APPA',
            'full_name' => 'Aarav Sharma',
            'email' => 'aarav@example.test',
            'mobile' => '9876543210',
        ];

        $this->postJson('/api/public/applicants/register', $payload)->assertAccepted();
        $this->postJson('/api/public/applicants/register', $payload)->assertAccepted();

        $this->assertDatabaseCount('admission_applicants', 1);

        $payload['institution_code'] = 'APPB';
        $this->postJson('/api/public/applicants/register', $payload)->assertAccepted();

        $this->assertDatabaseCount('admission_applicants', 2);
    }

    public function test_valid_email_verification_token_is_single_use_and_allows_password_setup(): void
    {
        $applicant = AdmissionApplicant::create([
            'institution_id' => $this->institution->id,
            'full_name' => 'Aarav Sharma',
            'email' => 'aarav@example.test',
            'normalized_email' => 'aarav@example.test',
            'mobile' => '9876543210',
            'status' => 'pending_verification',
        ]);

        $rawToken = str_repeat('a', 64);
        $verification = AdmissionApplicantVerificationToken::create([
            'institution_id' => $this->institution->id,
            'applicant_id' => $applicant->id,
            'purpose' => 'email_verification',
            'token_hash' => hash('sha256', $rawToken),
            'expires_at' => now()->addHours(24),
        ]);

        $payload = [
            'institution_code' => 'APPA',
            'email' => 'aarav@example.test',
            'token' => $rawToken,
        ];

        $verifyResponse = $this->postJson('/api/public/applicants/verify-email', $payload);
        $verifyResponse->assertOk()->assertJsonPath('next_step', 'set_password');
        $setupToken = $verifyResponse->json('setup_token');
        $this->assertIsString($setupToken);

        $this->assertNotNull($applicant->fresh()->email_verified_at);
        $this->assertSame('pending_password_setup', $applicant->fresh()->status);
        $this->assertNotNull($verification->fresh()->consumed_at);

        $this->postJson('/api/public/applicants/verify-email', $payload)->assertUnprocessable();

        $this->postJson('/api/public/applicants/set-password', [
            'institution_code' => 'APPA',
            'email' => 'aarav@example.test',
            'setup_token' => $setupToken,
            'password' => 'A_Strong_Password_123',
            'password_confirmation' => 'A_Strong_Password_123',
        ])->assertOk();

        $this->assertSame('active', $applicant->fresh()->status);
        $this->assertNotNull($applicant->fresh()->password);
    }

    public function test_verified_applicant_without_a_password_can_request_a_fresh_activation_link(): void
    {
        Notification::fake();

        $applicant = AdmissionApplicant::create([
            'institution_id' => $this->institution->id,
            'full_name' => 'Aarav Sharma',
            'email' => 'aarav@example.test',
            'normalized_email' => 'aarav@example.test',
            'mobile' => '9876543210',
            'email_verified_at' => now(),
            'status' => 'pending_password_setup',
        ]);

        $this->postJson('/api/public/applicants/resend-verification', [
            'institution_code' => 'APPA',
            'email' => 'aarav@example.test',
        ])->assertAccepted();

        $this->assertDatabaseHas('admission_applicant_verification_tokens', [
            'institution_id' => $this->institution->id,
            'applicant_id' => $applicant->id,
            'purpose' => 'email_verification',
            'consumed_at' => null,
        ]);

        Notification::assertSentTo($applicant, AdmissionApplicantEmailVerification::class);
    }

    public function test_verified_applicant_who_lost_the_setup_link_can_still_complete_password_setup(): void
    {
        $applicant = AdmissionApplicant::create([
            'institution_id' => $this->institution->id,
            'full_name' => 'Aarav Sharma',
            'email' => 'aarav@example.test',
            'normalized_email' => 'aarav@example.test',
            'mobile' => '9876543210',
            'email_verified_at' => now(),
            'status' => 'pending_password_setup',
        ]);

        $rawToken = str_repeat('c', 64);
        AdmissionApplicantVerificationToken::create([
            'institution_id' => $this->institution->id,
            'applicant_id' => $applicant->id,
            'purpose' => 'email_verification',
            'token_hash' => hash('sha256', $rawToken),
            'expires_at' => now()->addHours(24),
        ]);

        $verifyResponse = $this->postJson('/api/public/applicants/verify-email', [
            'institution_code' => 'APPA',
            'email' => 'aarav@example.test',
            'token' => $rawToken,
        ])->assertOk()->assertJsonPath('next_step', 'set_password');

        $this->postJson('/api/public/applicants/set-password', [
            'institution_code' => 'APPA',
            'email' => 'aarav@example.test',
            'setup_token' => $verifyResponse->json('setup_token'),
            'password' => 'A_Strong_Password_123',
            'password_confirmation' => 'A_Strong_Password_123',
        ])->assertOk();

        $this->assertSame('active', $applicant->fresh()->status);
    }

    public function test_verification_token_cannot_be_used_for_another_institution(): void
    {
        $applicant = AdmissionApplicant::create([
            'institution_id' => $this->institution->id,
            'full_name' => 'Aarav Sharma',
            'email' => 'aarav@example.test',
            'normalized_email' => 'aarav@example.test',
            'mobile' => '9876543210',
            'status' => 'pending_verification',
        ]);

        $rawToken = str_repeat('b', 64);
        AdmissionApplicantVerificationToken::create([
            'institution_id' => $this->institution->id,
            'applicant_id' => $applicant->id,
            'purpose' => 'email_verification',
            'token_hash' => hash('sha256', $rawToken),
            'expires_at' => now()->addHour(),
        ]);

        $this->postJson('/api/public/applicants/verify-email', [
            'institution_code' => 'APPB',
            'email' => 'aarav@example.test',
            'token' => $rawToken,
        ])->assertUnprocessable();

        $this->assertNull($applicant->fresh()->email_verified_at);
    }

    public function test_active_applicant_can_log_in_read_the_session_and_log_out(): void
    {
        AdmissionApplicant::create([
            'institution_id' => $this->institution->id,
            'full_name' => 'Aarav Sharma',
            'email' => 'aarav@example.test',
            'normalized_email' => 'aarav@example.test',
            'mobile' => '9876543210',
            'email_verified_at' => now(),
            'status' => 'active',
            'password' => 'StrongPass@123',
        ]);

        AdmissionApplicant::create([
            'institution_id' => $this->institution->id,
            'full_name' => 'Unverified Applicant',
            'email' => 'unverified@example.test',
            'normalized_email' => 'unverified@example.test',
            'mobile' => '9876543211',
            'status' => 'pending_verification',
            'password' => 'StrongPass@123',
        ]);

        // Verification status and case-insensitive email are both enforced.
        $this->postJson('/api/public/applicants/login', [
            'institution_code' => 'APPA',
            'email' => 'unverified@example.test',
            'password' => 'StrongPass@123',
        ])->assertUnprocessable();

        $login = $this->postJson('/api/public/applicants/login', [
            'institution_code' => 'APPA',
            'email' => ' Aarav@Example.Test ',
            'password' => 'StrongPass@123',
        ])->assertOk()
            ->assertJsonPath('applicant.email', 'aarav@example.test')
            ->assertJsonPath('applicant.institution.code', 'APPA');

        $token = $login->json('access_token');

        $this->withHeader('Authorization', "Bearer {$token}")
            ->getJson('/api/applicants/auth/me')
            ->assertOk()
            ->assertJsonPath('applicant.email', 'aarav@example.test');

        $this->withHeader('Authorization', "Bearer {$token}")
            ->postJson('/api/applicants/auth/logout')
            ->assertOk();

        $this->assertDatabaseCount('personal_access_tokens', 0);

        // Guards cache the resolved user inside a single test application; a
        // real HTTP request resolves the deleted token from scratch.
        $this->app['auth']->forgetGuards();

        $this->withHeader('Authorization', "Bearer {$token}")
            ->getJson('/api/applicants/auth/me')
            ->assertUnauthorized();
    }

    public function test_verification_notification_sends_synchronously_and_is_not_queued(): void
    {
        // The fix: the notification class must not use the Queueable trait.
        // With QUEUE_CONNECTION=database a queued verification email would sit
        // in the jobs table until a worker runs, silently dropping the link.
        // Without Queueable, notify() sends synchronously during registration.
        $notification = new AdmissionApplicantEmailVerification(
            'https://ednerve.example.test/apply/appa/verify-email?email=test@example.test&token=' . str_repeat('a', 64),
            'Test University',
        );

        $this->assertNotContains(
            Illuminate\Bus\Queueable::class,
            class_uses_recursive($notification),
            'AdmissionApplicantEmailVerification must not use Queueable, otherwise verification emails are queued and never sent without a queue worker.'
        );
    }

    public function test_registration_returns_accepted_when_email_delivery_fails(): void
    {
        // Do not fake notifications: force the SMTP mailer to fail against an
        // unreachable host. Registration must still return 202 because email
        // delivery failure is caught and logged, not surfaced to the applicant.
        config(['mail.mailers.smtp.host' => 'unreachable.invalid.smtp.example.test']);
        config(['mail.mailers.smtp.port' => 25]);
        config(['mail.mailers.smtp.timeout' => 1]);

        $response = $this->postJson('/api/public/applicants/register', [
            'institution_code' => 'APPA',
            'full_name' => 'Aarav Sharma',
            'email' => 'aarav@example.test',
            'mobile_country_code' => '+91',
            'mobile' => '9876543210',
        ]);

        $response->assertAccepted();

        $this->assertDatabaseHas('admission_applicants', [
            'email' => 'aarav@example.test',
            'normalized_email' => 'aarav@example.test',
            'status' => 'pending_verification',
        ]);

        $this->assertDatabaseHas('admission_applicant_verification_tokens', [
            'applicant_id' => AdmissionApplicant::where('email', 'aarav@example.test')->value('id'),
            'purpose' => 'email_verification',
            'consumed_at' => null,
        ]);
    }

    public function test_active_applicant_can_request_password_reset_without_disclosing_account_existence(): void
    {
        Notification::fake();

        $applicant = AdmissionApplicant::create([
            'institution_id' => $this->institution->id,
            'full_name' => 'Aarav Sharma',
            'email' => 'aarav@example.test',
            'normalized_email' => 'aarav@example.test',
            'mobile' => '9876543210',
            'email_verified_at' => now(),
            'status' => 'active',
            'password' => 'Old_Strong_Password_123',
        ]);

        $payload = [
            'institution_code' => 'APPA',
            'email' => 'aarav@example.test',
        ];

        $this->postJson('/api/public/applicants/forgot-password', $payload)
            ->assertAccepted()
            ->assertJsonPath('message', 'If an active applicant account matches those details, a password reset email will be sent.');

        $record = AdmissionApplicantVerificationToken::query()
            ->where('applicant_id', $applicant->id)
            ->where('purpose', 'password_reset')
            ->firstOrFail();

        $this->assertSame(64, strlen($record->token_hash));
        $this->assertNotNull($record->expires_at);
        Notification::assertSentTo($applicant, AdmissionApplicantPasswordReset::class);

        $this->postJson('/api/public/applicants/forgot-password', [
            'institution_code' => 'APPA',
            'email' => 'unknown@example.test',
        ])->assertAccepted()->assertExactJson([
            'message' => 'If an active applicant account matches those details, a password reset email will be sent.',
        ]);
    }

    public function test_applicant_password_reset_is_single_use_and_revokes_existing_sessions(): void
    {
        $applicant = AdmissionApplicant::create([
            'institution_id' => $this->institution->id,
            'full_name' => 'Aarav Sharma',
            'email' => 'aarav@example.test',
            'normalized_email' => 'aarav@example.test',
            'mobile' => '9876543210',
            'email_verified_at' => now(),
            'status' => 'active',
            'password' => 'Old_Strong_Password_123',
        ]);

        $rawToken = str_repeat('d', 64);
        $record = AdmissionApplicantVerificationToken::create([
            'institution_id' => $this->institution->id,
            'applicant_id' => $applicant->id,
            'purpose' => 'password_reset',
            'token_hash' => hash('sha256', $rawToken),
            'expires_at' => now()->addMinutes(30),
        ]);
        $applicant->createToken('existing-session', ['applicant']);

        $payload = [
            'institution_code' => 'APPA',
            'email' => 'aarav@example.test',
            'token' => $rawToken,
            'password' => 'New_Strong_Password_456',
            'password_confirmation' => 'New_Strong_Password_456',
        ];

        $this->postJson('/api/public/applicants/reset-password', $payload)->assertOk();
        $this->assertTrue(\Illuminate\Support\Facades\Hash::check('New_Strong_Password_456', $applicant->fresh()->password));
        $this->assertNotNull($record->fresh()->consumed_at);
        $this->assertDatabaseCount('personal_access_tokens', 0);

        $this->postJson('/api/public/applicants/reset-password', $payload)->assertUnprocessable();
    }

    public function test_applicant_password_reset_token_is_tenant_scoped_and_expires(): void
    {
        $applicant = AdmissionApplicant::create([
            'institution_id' => $this->institution->id,
            'full_name' => 'Aarav Sharma',
            'email' => 'aarav@example.test',
            'normalized_email' => 'aarav@example.test',
            'mobile' => '9876543210',
            'email_verified_at' => now(),
            'status' => 'active',
            'password' => 'Old_Strong_Password_123',
        ]);

        $rawToken = str_repeat('e', 64);
        AdmissionApplicantVerificationToken::create([
            'institution_id' => $this->institution->id,
            'applicant_id' => $applicant->id,
            'purpose' => 'password_reset',
            'token_hash' => hash('sha256', $rawToken),
            'expires_at' => now()->subMinute(),
        ]);

        $payload = [
            'institution_code' => 'APPB',
            'email' => 'aarav@example.test',
            'token' => $rawToken,
            'password' => 'New_Strong_Password_456',
            'password_confirmation' => 'New_Strong_Password_456',
        ];

        $this->postJson('/api/public/applicants/reset-password', $payload)->assertUnprocessable();
        $this->assertTrue(\Illuminate\Support\Facades\Hash::check('Old_Strong_Password_123', $applicant->fresh()->password));

        $payload['institution_code'] = 'APPA';
        $this->postJson('/api/public/applicants/reset-password', $payload)->assertUnprocessable();
        $this->assertTrue(\Illuminate\Support\Facades\Hash::check('Old_Strong_Password_123', $applicant->fresh()->password));
    }



    public function test_password_reset_notification_is_sent_synchronously(): void
    {
        $notification = new AdmissionApplicantPasswordReset(
            'https://ednerve.example.test/apply/APPA/reset-password?email=test%40example.test&token='.str_repeat('a', 64),
            'Applicant Test University',
        );

        $this->assertNotContains(
            Illuminate\Bus\Queueable::class,
            class_uses_recursive($notification),
            'Applicant password reset must send synchronously because the shared-hosting deployment may not run a queue worker.'
        );
    }


}
