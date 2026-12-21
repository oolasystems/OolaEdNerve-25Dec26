<?php

namespace Tests\Feature;

use Tests\TestCase;

class MailDiagnoseCommandTest extends TestCase
{
    public function test_diagnostic_flags_log_mailer_as_non_delivery_transport(): void
    {
        config([
            'mail.default' => 'log',
            'mail.from.address' => 'hello@example.com',
            'mail.from.name' => 'OolaEdNerve',
        ]);

        $this->artisan('mail:diagnose')
            ->expectsOutputToContain("Mailer       : log")
            ->expectsOutputToContain("does not deliver email")
            ->assertExitCode(1);
    }

    public function test_diagnostic_does_not_send_when_non_delivery_mailer_is_selected(): void
    {
        config([
            'mail.default' => 'log',
            'mail.from.address' => 'admissions@oola.example',
            'mail.from.name' => 'OolaEdNerve',
        ]);

        $this->artisan('mail:diagnose', ['--to' => 'operator@example.org'])
            ->expectsOutputToContain('Test email was not sent')
            ->assertExitCode(1);
    }

    public function test_diagnostic_rejects_invalid_test_recipient(): void
    {
        config([
            'mail.default' => 'smtp',
            'mail.mailers.smtp.host' => 'smtp.example.org',
            'mail.mailers.smtp.port' => 587,
            'mail.from.address' => 'admissions@oola.example',
        ]);

        $this->artisan('mail:diagnose', ['--to' => 'not-an-email'])
            ->expectsOutputToContain('must be a valid email address')
            ->assertExitCode(1);
    }
}
