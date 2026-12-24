<?php

namespace Database\Seeders;

use App\Models\ExternalExaminer;
use App\Models\ExternalExaminerAssignment;
use App\Models\ExternalPersonProfile;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use RuntimeException;

/**
 * Seeds the external examiner test identity, linked profile and one assignment.
 * Uses the same configured password as UserSeeder and is safe to rerun.
 */
class ExternalExaminerSeeder extends Seeder
{
    private const EMAIL = 'irshadahmad786@gmail.com';
    private const NAME = 'Irshad Ahmad';

    public function run(): void
    {
        if (! filter_var(config('seeding.seed_users', false), FILTER_VALIDATE_BOOLEAN)) {
            $this->command?->warn(
                'External examiner test account skipped. Enable seeding.seed_users in config/seeding.php.'
            );

            return;
        }

        $institution = DB::table('institutions')->where('code', 'JSPM')->first()
            ?? DB::table('institutions')->where('code', 'AMU')->first();

        if (! $institution) {
            throw new RuntimeException(
                'Cannot seed the external examiner: no JSPM or AMU institution exists. Run InstitutionSeeder first.'
            );
        }

        $roleId = DB::table('roles')
            ->where('code', 'external_examiner')
            ->where('status', 'active')
            ->value('id');

        if (! $roleId) {
            throw new RuntimeException('The external_examiner role is missing or inactive. Run RoleSeeder first.');
        }

        $password = SeedPassword::resolve(fn (string $message) => $this->command?->warn($message));

        DB::transaction(function () use ($institution, $roleId, $password): void {
            $user = User::firstOrNew(['email' => self::EMAIL]);
            if ($user->exists && (
                $user->account_type !== 'institution' ||
                (int) $user->institution_id !== (int) $institution->id
            )) {
                throw new RuntimeException(
                    'The existing '.self::EMAIL.' account is not linked to the expected institution; reconcile it before seeding.'
                );
            }

            $user->account_type = 'institution';
            $user->institution_id = $institution->id;
            $user->name = self::NAME;
            $user->email = self::EMAIL;
            $user->status = 'active';
            $user->email_verified_at = $user->email_verified_at ?? now();
            // Deliberately reset seeded test identities to the shared configured password.
            $user->password = Hash::make($password);
            $user->save();

            DB::table('user_role_assignments')->updateOrInsert(
                [
                    'institution_id' => $institution->id,
                    'user_id' => $user->id,
                    'role_id' => $roleId,
                    'academic_unit_id' => null,
                ],
                [
                    'is_primary' => true,
                    'status' => 'active',
                    'starts_at' => null,
                    'ends_at' => null,
                    'created_at' => now(),
                    'updated_at' => now(),
                ]
            );

            $person = ExternalPersonProfile::updateOrCreate(
                ['institution_id' => $institution->id, 'contact_email' => self::EMAIL],
                [
                    'user_id' => $user->id,
                    'person_type' => 'external_examiner',
                    'name' => self::NAME,
                    'designation' => 'External Examiner',
                    'organisation' => $institution->name,
                    'department' => 'Computer Science',
                    'qualification' => 'Ph.D.',
                    'is_active' => true,
                ]
            );

            $examiner = ExternalExaminer::updateOrCreate(
                ['institution_id' => $institution->id, 'external_person_id' => $person->id],
                [
                    'external_person_id' => $person->id,
                    'examiner_type' => 'external',
                    'name' => self::NAME,
                    'designation' => 'External Examiner',
                    'organisation' => $institution->name,
                    'department' => 'Computer Science',
                    'qualification' => 'Ph.D.',
                    'is_active' => true,
                ]
            );

            $creatorId = DB::table('users')
                ->where('institution_id', $institution->id)
                ->where('email', strtolower($institution->code).'.admin@ednerve.test')
                ->value('id');

            ExternalExaminerAssignment::updateOrCreate(
                [
                    'institution_id' => $institution->id,
                    'examiner_id' => $examiner->id,
                    'title' => 'B.Tech Practical Examination',
                ],
                [
                    'assessment_type' => 'practical',
                    'programme' => 'B.Tech Computer Science',
                    'department' => 'Computer Science',
                    'scheduled_date' => now()->addDays(7)->toDateString(),
                    'start_time' => '10:00',
                    'end_time' => '13:00',
                    'venue' => 'Computer Laboratory 1',
                    'candidate_count' => 24,
                    'status' => 'invited',
                    'invited_at' => now(),
                    'created_by' => $creatorId,
                ]
            );
        });

        $this->command?->info('External examiner account: '.self::EMAIL);
        $this->command?->info('Password: same as configured seeding.default_password (shared with UserSeeder).');
        $this->command?->info('Institution: '.$institution->name.' ('.$institution->code.')');
        $this->command?->info('Assignment: B.Tech Practical Examination');
    }
}
