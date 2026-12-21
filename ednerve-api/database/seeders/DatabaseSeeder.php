<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $this->call([
            InstitutionSeeder::class,
            SubjectCategorySeeder::class,
            RoleSeeder::class,
            PermissionSeeder::class,
            AdmissionWorkflowPermissionSeeder::class,
            AcademicUnitSeeder::class,
            UserSeeder::class,
            AcademicSnapshotSeeder::class,

            // Apply the JSPM BTCSE Semester I source curriculum after the
            // snapshot so the current source-derived records are authoritative.
            SubjectSeeder::class,
            AcademicSeeder::class,
            ProgrammeQualifyingRouteSeeder::class,

            AdmissionSeeder::class,
            AdmissionFormSeeder::class,
            StudentSeeder::class,
            FinanceSeeder::class,
            FinanceAccountingSeeder::class,
            TimetableAttendanceSeeder::class,
            ExaminationSeeder::class,
            QuestionBankSeeder::class,
            PlatformSettingsSeeder::class,
            ExamDefaultsSeeder::class,
            NotificationTemplateSeeder::class,
            NotificationSeeder::class,
        ]);

        if (!app()->environment('production')) {
            $this->call([
                AdmissionMeritDemoSeeder::class,
                AdmissionDemoApplicantsSeeder::class,
            ]);
        } else {
            $this->command?->info('Skipped AdmissionDemoApplicantsSeeder in production.');
        }
    }
}