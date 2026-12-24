<?php

namespace Database\Seeders;

use Illuminate\Support\Str;

/**
 * Resolves one password for all seeded test accounts in a single seeding run.
 * The value is read only from config/seeding.php via config('seeding.default_password').
 */
final class SeedPassword
{
    private static ?string $resolved = null;
    private static bool $generated = false;

    public static function resolve(?callable $report = null): string
    {
        if (self::$resolved !== null) {
            return self::$resolved;
        }

        $configured = config('seeding.default_password');
        if (is_string($configured) && $configured !== '') {
            self::$resolved = $configured;

            return self::$resolved;
        }

        self::$generated = true;
        self::$resolved = Str::random(32);
        if ($report !== null) {
            $report('DEMO_SEED_PASSWORD is not configured; a random password was generated for this seeding run.');
            $report('Generated password (save securely now): '.self::$resolved);
            $report('Configure seeding.default_password in config/seeding.php for repeatable local testing.');
        }

        return self::$resolved;
    }

    public static function wasGenerated(): bool
    {
        return self::$generated;
    }
}
