<?php

namespace App\Console\Commands;

use App\Models\AdmissionApplicant;
use App\Models\Application;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

/**
 * Repairs applications imported before applicant identities were created.
 *
 * The historical importer created `applications` rows with `applicant_id = null`
 * when the applicant email had not registered yet. Those rows are valid but
 * unclaimed. This command creates a pending, unverified applicant identity for
 * each orphaned application (matching the current importer behaviour) and links
 * the application to it. It never deletes or overwrites financial or academic
 * records and is safe to re-run.
 */
class AdmissionBackfillApplicantIdentities extends Command
{
    protected $signature = 'admission:backfill-applicant-identities
        {--institution= : Restrict the repair to a single institution ID}
        {--dry-run : Report what would change without writing}
        {--chunk=200 : Applications processed per batch}';

    protected $description = 'Create and link missing applicant identities for imported applications that have no applicant_id';

    public function handle(): int
    {
        $institutionId = $this->option('institution');
        $dryRun = (bool) $this->option('dry-run');
        $chunk = max(1, (int) $this->option('chunk'));

        $query = Application::query()
            ->whereNull('applicant_id')
            ->whereNotNull('email')
            ->where('email', '!=', '')
            ->orderBy('id');

        if ($institutionId !== null && $institutionId !== '') {
            $query->where('institution_id', (int) $institutionId);
        }

        $processed = 0;
        $linked = 0;
        $created = 0;
        $skipped = 0;
        $failed = 0;

        $query->chunkById($chunk, function ($applications) use ($dryRun, &$processed, &$linked, &$created, &$skipped, &$failed) {
            foreach ($applications as $application) {
                $processed++;
                $email = mb_strtolower(trim((string) $application->email));

                if ($email === '') {
                    $skipped++;
                    continue;
                }

                $fullName = mb_substr(trim(implode(' ', array_filter([
                    (string) ($application->first_name ?? ''),
                    (string) ($application->middle_name ?? ''),
                    (string) ($application->last_name ?? ''),
                ], static fn (string $part): bool => $part !== ''))), 0, 180);

                if ($dryRun) {
                    $exists = AdmissionApplicant::query()
                        ->where('institution_id', $application->institution_id)
                        ->where('normalized_email', $email)
                        ->exists();
                    if (! $exists) {
                        $created++;
                    }
                    $linked++;
                    continue;
                }

                try {
                    DB::transaction(function () use ($application, $email, $fullName, &$created, &$linked) {
                        $applicant = AdmissionApplicant::query()
                            ->where('institution_id', $application->institution_id)
                            ->where('normalized_email', $email)
                            ->lockForUpdate()
                            ->first();

                        if (! $applicant) {
                            $applicant = AdmissionApplicant::create([
                                'institution_id' => $application->institution_id,
                                'full_name' => $fullName !== '' ? $fullName : 'Applicant',
                                'email' => trim((string) $application->email),
                                'normalized_email' => $email,
                                'mobile_country_code' => null,
                                'mobile' => (string) ($application->phone ?? ''),
                                'status' => 'pending_verification',
                            ]);
                            $created++;
                        }

                        $application->forceFill(['applicant_id' => $applicant->id])->save();
                        $linked++;
                    });
                } catch (\Throwable $exception) {
                    $failed++;
                    report($exception);
                    $this->warn("Application {$application->id} could not be repaired: {$exception->getMessage()}");
                }
            }
        });

        $suffix = $dryRun ? ' (dry run — no changes written)' : '';
        $this->info("Processed {$processed} orphaned application(s){$suffix}.");
        $this->line("Applicant identities created: {$created}");
        $this->line("Applications linked: {$linked}");
        if ($skipped > 0) {
            $this->line("Skipped (empty email): {$skipped}");
        }
        if ($failed > 0) {
            $this->warn("Failed rows: {$failed}");
        }

        return $failed > 0 ? self::FAILURE : self::SUCCESS;
    }
}
