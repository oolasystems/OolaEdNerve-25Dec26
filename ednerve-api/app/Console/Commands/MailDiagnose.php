<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\Mail;
use Throwable;

class MailDiagnose extends Command
{
    protected $signature = 'mail:diagnose
        {--to= : Explicit recipient for a real test email}';

    protected $description = 'Inspect effective mail configuration and optionally send a test email.';

    public function handle(): int
    {
        $mailer = (string) config('mail.default', 'log');
        $fromAddress = (string) config('mail.from.address', '');
        $fromName = (string) config('mail.from.name', '');
        $issues = [];

        $this->line('Effective mail configuration');
        $this->line('Mailer       : '.$mailer);
        $this->line('From address : '.($fromAddress !== '' ? $fromAddress : '[missing]'));
        $this->line('From name    : '.($fromName !== '' ? $fromName : '[missing]'));

        if ($mailer === 'smtp') {
            $smtp = (array) config('mail.mailers.smtp', []);
            $host = (string) ($smtp['host'] ?? '');
            $port = (int) ($smtp['port'] ?? 0);
            $this->line('SMTP host    : '.($host !== '' ? $host : '[missing]'));
            $this->line('SMTP port    : '.($port > 0 ? (string) $port : '[missing]'));
            $this->line('Username set : '.(! empty($smtp['username']) ? 'yes' : 'no'));
            $this->line('Password set : '.(! empty($smtp['password']) ? 'yes' : 'no'));

            if ($host === '' || in_array($host, ['127.0.0.1', 'localhost'], true)) {
                $issues[] = 'SMTP host is missing or still uses a local placeholder.';
            }
            if ($port < 1 || $port > 65535) {
                $issues[] = 'SMTP port is missing or invalid.';
            }
        } elseif (in_array($mailer, ['log', 'array'], true)) {
            $issues[] = "Mailer '{$mailer}' does not deliver email to recipients.";
        }

        if ($fromAddress === '' || ! filter_var($fromAddress, FILTER_VALIDATE_EMAIL)
            || str_ends_with(strtolower($fromAddress), '@example.com')) {
            $issues[] = 'MAIL_FROM_ADDRESS is missing, invalid, or still uses the example.com placeholder.';
        }

        foreach ($issues as $issue) {
            $this->error('Configuration issue: '.$issue);
        }

        $recipient = trim((string) $this->option('to'));
        if ($recipient === '') {
            if ($issues !== []) {
                $this->warn('No message was sent. Correct the configuration, then rerun with --to=your-address.');
                return self::FAILURE;
            }

            $this->info('Configuration checks passed. No email was sent; use --to=your-address to perform a live delivery test.');

            return self::SUCCESS;
        }

        if (! filter_var($recipient, FILTER_VALIDATE_EMAIL)) {
            $this->error('The --to value must be a valid email address.');
            return self::FAILURE;
        }

        if ($issues !== []) {
            $this->error('Test email was not sent because configuration checks failed.');
            return self::FAILURE;
        }

        try {
            Mail::raw(
                'This is a test message from the OolaEdNerve mail diagnostic command. If you received it, the configured mail transport accepted the message.',
                function ($message) use ($recipient): void {
                    $message->to($recipient)->subject('OolaEdNerve mail delivery test');
                }
            );
        } catch (Throwable $exception) {
            $safeMessage = preg_replace(
                '/(password|token|secret|key|authorization)\s*[:=]\s*\S+/i',
                '$1=[REDACTED]',
                $exception->getMessage()
            ) ?: 'Mail transport failed.';
            $this->error('Mail transport failed: '.mb_substr($safeMessage, 0, 400));
            report($exception);

            return self::FAILURE;
        }

        $this->info('The mail transport accepted the test message for '.$recipient.'.');
        $this->comment('This confirms transport acceptance, not inbox placement. Check the recipient inbox, spam folder, and provider delivery logs.');

        return self::SUCCESS;
    }
}
