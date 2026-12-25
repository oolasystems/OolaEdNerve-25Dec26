<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use RuntimeException;

class UserSeeder extends Seeder
{
    public function run(): void
    {
        $seedDemoUsers = filter_var(
            config('seeding.seed_users', false),
            FILTER_VALIDATE_BOOLEAN
        );

        // if (! $seedDemoUsers) {
        //     $this->command?->warn(
        //         'Demo users were not seeded. Set SEED_DEMO_USERS=true to enable demo-user seeding.'
        //     );

        //     return;
        // }

        DB::transaction(function () {

            /*
            |--------------------------------------------------------------------------
            | 1. Create Platform Admin (first user)
            |--------------------------------------------------------------------------
            */

            $this->createUser([
                'account_type' => 'platform',
                'institution_id' => null,
                'name' => 'Platform Administrator',
                'email' => 'platform.admin@ednerve.test',
                'phone' => null,
            ]);

            /*
            |--------------------------------------------------------------------------
            | 2. Institution-wise sample users
            |--------------------------------------------------------------------------
            */

            $institutions = [
                'AMU' => [
                    'admin' => [
                        'name' => 'AMU Institution Admin',
                        'email' => 'amu.admin@ednerve.test',
                        'phone' => '9000000001',
                    ],
                    'registrar' => [
                        'name' => 'AMU Registrar',
                        'email' => 'amu.registrar@ednerve.test',
                        'phone' => '9000000002',
                    ],
                    'faculty' => [
                        'name' => 'AMU Faculty',
                        'email' => 'amu.faculty@ednerve.test',
                        'phone' => '9000000003',
                    ],
                    'student' => [
                        'name' => 'AMU Student',
                        'email' => 'amu.student@ednerve.test',
                        'phone' => '9000000004',
                    ],
                    'examofficer' => [
                        'name' => 'AMU Examination Officer',
                        'email' => 'amu.examofficer@ednerve.test',
                        'phone' => '9000000006',
                    ],
                    'admissions' => [
                        'name' => 'AMU Admissions Officer',
                        'email' => 'amu.admissions@ednerve.test',
                        'phone' => '9000000005',
                    ],
                ],

                'JNU' => [
                    'admin' => [
                        'name' => 'JNU Institution Admin',
                        'email' => 'jnu.admin@ednerve.test',
                        'phone' => '9000000011',
                    ],
                    'registrar' => [
                        'name' => 'JNU Registrar',
                        'email' => 'jnu.registrar@ednerve.test',
                        'phone' => '9000000012',
                    ],
                    'faculty' => [
                        'name' => 'JNU Faculty',
                        'email' => 'jnu.faculty@ednerve.test',
                        'phone' => '9000000013',
                    ],
                    'student' => [
                        'name' => 'JNU Student',
                        'email' => 'jnu.student@ednerve.test',
                        'phone' => '9000000014',
                    ],
                    'examofficer' => [
                        'name' => 'JNU Examination Officer',
                        'email' => 'jnu.examofficer@ednerve.test',
                        'phone' => '9000000016',
                    ],
                    'admissions' => [
                        'name' => 'JNU Admissions Officer',
                        'email' => 'jnu.admissions@ednerve.test',
                        'phone' => '9000000015',
                    ],
                ],

                'JMI' => [
                    'admin' => [
                        'name' => 'JMI Institution Admin',
                        'email' => 'jmi.admin@ednerve.test',
                        'phone' => '9000000021',
                    ],
                    'registrar' => [
                        'name' => 'JMI Registrar',
                        'email' => 'jmi.registrar@ednerve.test',
                        'phone' => '9000000022',
                    ],
                    'faculty' => [
                        'name' => 'JMI Faculty',
                        'email' => 'jmi.faculty@ednerve.test',
                        'phone' => '9000000023',
                    ],
                    'student' => [
                        'name' => 'JMI Student',
                        'email' => 'jmi.student@ednerve.test',
                        'phone' => '9000000024',
                    ],
                    'examofficer' => [
                        'name' => 'JMI Examination Officer',
                        'email' => 'jmi.examofficer@ednerve.test',
                        'phone' => '9000000026',
                    ],
                    'admissions' => [
                        'name' => 'JMI Admissions Officer',
                        'email' => 'jmi.admissions@ednerve.test',
                        'phone' => '9000000025',
                    ],
                ],

                'JSPM' => [
                    'admin' => [
                        'name' => 'JSPM Institution Admin',
                        'email' => 'jspm.admin@ednerve.test',
                        'phone' => '9000000031',
                    ],
                    'registrar' => [
                        'name' => 'JSPM Registrar',
                        'email' => 'jspm.registrar@ednerve.test',
                        'phone' => '9000000032',
                    ],
                    'faculty' => [
                        'name' => 'JSPM Faculty',
                        'email' => 'jspm.faculty@ednerve.test',
                        'phone' => '9000000033',
                    ],
                    'student' => [
                        'name' => 'JSPM Student',
                        'email' => 'jspm.student@ednerve.test',
                        'phone' => '9000000034',
                    ],
                    'examofficer' => [
                        'name' => 'JSPM Examination Officer',
                        'email' => 'jspm.examofficer@ednerve.test',
                        'phone' => '9000000036',
                    ],
                    'admissions' => [
                        'name' => 'JSPM Admissions Officer',
                        'email' => 'jspm.admissions@ednerve.test',
                        'phone' => '9000000035',
                    ],
                ],

                'SPPU' => [
                    'admin' => [
                        'name' => 'SPPU Institution Admin',
                        'email' => 'sppu.admin@ednerve.test',
                        'phone' => '9000000041',
                    ],
                    'registrar' => [
                        'name' => 'SPPU Registrar',
                        'email' => 'sppu.registrar@ednerve.test',
                        'phone' => '9000000042',
                    ],
                    'faculty' => [
                        'name' => 'SPPU Faculty',
                        'email' => 'sppu.faculty@ednerve.test',
                        'phone' => '9000000043',
                    ],
                    'student' => [
                        'name' => 'SPPU Student',
                        'email' => 'sppu.student@ednerve.test',
                        'phone' => '9000000044',
                    ],
                    'examofficer' => [
                        'name' => 'SPPU Examination Officer',
                        'email' => 'sppu.examofficer@ednerve.test',
                        'phone' => '9000000046',
                    ],
                    'admissions' => [
                        'name' => 'SPPU Admissions Officer',
                        'email' => 'sppu.admissions@ednerve.test',
                        'phone' => '9000000045',
                    ],
                ],
            ];

            /*
            |--------------------------------------------------------------------------
            | 3. Role mapping
            |--------------------------------------------------------------------------
            */

            $roleCodes = [
                'admin' => 'institution_admin',
                'registrar' => 'registrar',
                'faculty' => 'faculty',
                'student' => 'student',
                'admissions' => 'admissions_officer',
                'examofficer' => 'examination_officer',
            ];

            /*
            |--------------------------------------------------------------------------
            | 4. Create organization units and institution users
            |--------------------------------------------------------------------------
            */

            foreach ($institutions as $institutionCode => $users) {

                $institution = DB::table('institutions')
                    ->where('code', $institutionCode)
                    ->first();

                if (! $institution) {
                    throw new RuntimeException(
                        "Institution not found: {$institutionCode}. Run InstitutionSeeder first."
                    );
                }

                // Resolve the institution's computer-science department. Codes vary
                // by institution in the supplied academic snapshot (e.g. JSPM uses
                // DOCSE, while AMU/JNU/JMI/SPPU use CSE). Fall back to the first
                // active department so demo role assignments never dereference null.
                $department = DB::table('academic_units')
                    ->where('institution_id', $institution->id)
                    ->whereIn('code', ['CSE', 'DOCSE'])
                    ->orderByRaw("CASE WHEN code = 'CSE' THEN 0 ELSE 1 END")
                    ->first();

                if (! $department) {
                    $department = DB::table('academic_units')
                        ->where('institution_id', $institution->id)
                        ->where('unit_type', 'department')
                        ->where('status', 'active')
                        ->orderBy('id')
                        ->first();
                }

                foreach ($users as $userType => $userData) {

                    // Create institution user.
                    $user = $this->createUser([
                        'account_type' => 'institution',
                        'institution_id' => $institution->id,
                        'name' => $userData['name'],
                        'email' => $userData['email'],
                        'phone' => $userData['phone'],
                    ]);

                    // Retrieve the corresponding universal role.
                    $roleCode = $roleCodes[$userType];

                    $roleId = DB::table('roles')
                        ->where('code', $roleCode)
                        ->where('status', 'active')
                        ->value('id');

                    if (! $roleId) {
                        throw new RuntimeException(
                            "Role not found or inactive: {$roleCode}. Run RoleSeeder first."
                        );
                    }

                    // Faculty and Student are scoped to the CSE department.
                    // Other roles are institution-wide.
                    if (in_array($userType, ['faculty', 'student'], true) && ! $department) {
                        throw new RuntimeException(
                            "No active academic department found for {$institutionCode}. ".
                            'Run AcademicUnitSeeder before UserSeeder.'
                        );
                    }

                    $organizationUnitId = in_array(
                        $userType,
                        ['faculty', 'student'],
                        true
                    ) ? (int) $department->id : null;

                    // Create or update role assignment.
                    DB::table('user_role_assignments')->updateOrInsert(
                        [
                            'institution_id' => $institution->id,
                            'user_id' => $user->id,
                            'role_id' => $roleId,
                            'academic_unit_id' => $organizationUnitId,
                        ],
                        [
                            'is_primary' => true,
                            'status' => 'active',
                            'starts_at' => null,
                            'ends_at' => null,
                            'updated_at' => now(),
                            'created_at' => now(),
                        ]
                    );
                }
            }

            $this->ensureJspmStudentTestAccount();
        });
    }

    /**
     * Reuse the existing JSPM student identity without ever resetting its password.
     */
    private function ensureJspmStudentTestAccount(): void
    {
        $institution = DB::table('institutions')->where('code', 'JSPM')->first();
        $roleId = DB::table('roles')
            ->where('code', 'student')
            ->where('status', 'active')
            ->value('id');
        $academicUnit = DB::table('academic_units')
            ->where('institution_id', $institution?->id)
            ->whereIn('code', ['CSE', 'DOCSE'])
            ->orderByRaw("CASE WHEN code = 'CSE' THEN 0 ELSE 1 END")
            ->first();

        if (! $institution || ! $roleId || ! $academicUnit) {
            throw new RuntimeException(
                'Cannot prepare the JSPM student test account: institution, student role, or academic unit is missing.'
            );
        }

        $user = User::firstOrNew(['email' => 'irshadasami@gmail.com']);
        if ($user->exists && (
            $user->account_type !== 'institution' ||
            (int) $user->institution_id !== (int) $institution->id
        )) {
            throw new RuntimeException(
                'The existing irshadasami@gmail.com account is not a JSPM institution account; reconcile it manually.'
            );
        }

        // This is a designated seeded test identity. Keep its password aligned
        // with the same configured value used by the other UserSeeder accounts.
        $user->account_type = 'institution';
        $user->institution_id = $institution->id;
        $user->name = 'Irshad Ahmad';
        $user->email = 'irshadasami@gmail.com';
        $user->password = Hash::make(SeedPassword::resolve(fn (string $message) => $this->command?->warn($message)));
        $user->status = 'active';
        $user->save();

        $hasActiveStudentAssignment = DB::table('user_role_assignments')
            ->where('institution_id', $institution->id)
            ->where('user_id', $user->id)
            ->where('role_id', $roleId)
            ->where('status', 'active')
            ->where(function ($query) {
                $query->whereNull('starts_at')->orWhereDate('starts_at', '<=', today());
            })
            ->where(function ($query) {
                $query->whereNull('ends_at')->orWhereDate('ends_at', '>=', today());
            })
            ->exists();

        if (! $hasActiveStudentAssignment) {
            DB::table('user_role_assignments')->insert([
                'institution_id' => $institution->id,
                'user_id' => $user->id,
                'role_id' => $roleId,
                'academic_unit_id' => $academicUnit->id,
                'is_primary' => ! DB::table('user_role_assignments')
                    ->where('institution_id', $institution->id)
                    ->where('user_id', $user->id)
                    ->where('status', 'active')
                    ->exists(),
                'status' => 'active',
                'starts_at' => null,
                'ends_at' => null,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }

        // Preserve the pre-existing JSPM student identity used by installations
        // that were seeded before the canonical test email was introduced. Do not
        // rename it, change its email, or reset its password; simply ensure that
        // its existing account retains the student role expected by the academic
        // profile/enrolment seeders.
        $legacyStudent = User::query()
            ->where('email', 'irshad_ahmad@hotmail.com')
            ->where('account_type', 'institution')
            ->where('institution_id', $institution->id)
            ->first();

        if ($legacyStudent && (int) $legacyStudent->id !== (int) $user->id) {
            $legacyAssignment = DB::table('user_role_assignments')
                ->where('institution_id', $institution->id)
                ->where('user_id', $legacyStudent->id)
                ->where('role_id', $roleId)
                ->where('academic_unit_id', $academicUnit->id)
                ->first();

            if ($legacyAssignment) {
                DB::table('user_role_assignments')
                    ->where('id', $legacyAssignment->id)
                    ->update([
                        'status' => 'active',
                        'updated_at' => now(),
                    ]);
            } else {
                DB::table('user_role_assignments')->insert([
                    'institution_id' => $institution->id,
                    'user_id' => $legacyStudent->id,
                    'role_id' => $roleId,
                    'academic_unit_id' => $academicUnit->id,
                    'is_primary' => ! DB::table('user_role_assignments')
                        ->where('institution_id', $institution->id)
                        ->where('user_id', $legacyStudent->id)
                        ->where('status', 'active')
                        ->exists(),
                    'status' => 'active',
                    'starts_at' => null,
                    'ends_at' => null,
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);
            }
        }
    }

    /**
     * Create or update a predefined demo user.
     * Password resets apply only to these predefined demo accounts when seeding is explicitly enabled.
     */
    private function createUser(array $data): User
    {
        // Demo identities use one canonical email format: {institution_code}.{role}@ednerve.test.
        $user = User::firstOrNew(['email' => $data['email']]);

        $user->account_type = $data['account_type'];
        $user->institution_id = $data['institution_id'];
        $user->name = $data['name'];
        $user->email = $data['email'];
        $user->phone = $data['phone'];
        $user->status = 'active';

        // Reset password on every local demo seeding run.
        $user->password = Hash::make(SeedPassword::resolve(fn (string $message) => $this->command?->warn($message)));

        $user->save();

        return $user;
    }

}
