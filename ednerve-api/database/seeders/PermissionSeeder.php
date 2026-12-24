<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

/**
 * Permission catalogue. `code` is the stable contract used by the UI
 * and (later) by the `permission:<code>` middleware.
 */
class PermissionSeeder extends Seeder
{
    /**
     * @return array<int, array{code:string, name:string, module:string, description:string}>
     */
    private function catalogue(): array
    {
        return [
            // Platform administration
            ['code' => 'platform.institutions.view',   'name' => 'View institutions',              'module' => 'platform', 'description' => 'List and inspect institutions.'],
            ['code' => 'platform.institutions.create', 'name' => 'Create institutions',            'module' => 'platform', 'description' => 'Provision new institutions.'],
            ['code' => 'platform.institutions.update', 'name' => 'Update institutions',            'module' => 'platform', 'description' => 'Edit institution details.'],
            ['code' => 'platform.institutions.status', 'name' => 'Activate/deactivate institutions', 'module' => 'platform', 'description' => 'Enable or disable institution access.'],
            ['code' => 'platform.users.view',     'name' => 'View users',                     'module' => 'platform', 'description' => 'View users across institutions and the platform.'],
            ['code' => 'platform.users.manage',   'name' => 'Manage users',                   'module' => 'platform', 'description' => 'Activate/deactivate users and create platform admins.'],
            ['code' => 'platform.roles.view',     'name' => 'View roles',                     'module' => 'platform', 'description' => 'View roles, permissions and assignments platform-wide.'],
            ['code' => 'platform.roles.manage',   'name' => 'Manage roles',                   'module' => 'platform', 'description' => 'Create, update and map permissions for roles.'],
            ['code' => 'platform.permissions.view', 'name' => 'View permissions',             'module' => 'platform', 'description' => 'View the permission catalogue.'],
            ['code' => 'platform.settings.view',  'name' => 'View platform settings',         'module' => 'platform', 'description' => 'View global configuration values.'],
            ['code' => 'platform.settings.manage', 'name' => 'Manage platform settings',      'module' => 'platform', 'description' => 'Change global configuration values.'],
            ['code' => 'platform.audit_logs.view', 'name' => 'View audit logs',               'module' => 'platform', 'description' => 'Inspect platform audit activity.'],
            ['code' => 'platform.system_health.view', 'name' => 'View system health',         'module' => 'platform', 'description' => 'Monitor platform service health.'],

            // Institution administration
            ['code' => 'student.dashboard.view', 'name' => 'View student dashboard', 'module' => 'student', 'description' => 'View the authenticated student’s own ERP landing page.'],
            ['code' => 'institution.settings.view',   'name' => 'View institution settings', 'module' => 'institution', 'description' => 'View institution profile and settings.'],
            ['code' => 'institution.settings.manage', 'name' => 'Manage institution settings', 'module' => 'institution', 'description' => 'Edit institution profile and settings.'],
            ['code' => 'bulk_data.view', 'name' => 'View bulk data tools and import history', 'module' => 'institution', 'description' => 'View registered bulk data resources and import history.'],
            ['code' => 'bulk_data.export', 'name' => 'Export and download data templates', 'module' => 'institution', 'description' => 'Download import templates and export institution data.'],
            ['code' => 'bulk_data.import', 'name' => 'Import bulk data', 'module' => 'institution', 'description' => 'Validate and confirm bulk data imports.'],
            ['code' => 'academic_units.view',     'name' => 'View academic hierarchy',    'module' => 'institution', 'description' => 'View faculties, schools and academic units.'],
            ['code' => 'academic_units.manage',   'name' => 'Manage academic hierarchy',  'module' => 'institution', 'description' => 'Create, update and deactivate faculties, schools and academic units.'],
            ['code' => 'institution_users.view',      'name' => 'View institution users',    'module' => 'institution', 'description' => 'View users of the institution.'],
            ['code' => 'institution_users.manage',    'name' => 'Manage institution users',  'module' => 'institution', 'description' => 'Create, update and deactivate institution users.'],
            ['code' => 'role_assignments.view',       'name' => 'View role assignments',     'module' => 'institution', 'description' => 'View assignments across the institution.'],
            ['code' => 'role_assignments.manage',     'name' => 'Manage role assignments',   'module' => 'institution', 'description' => 'Assign and revoke roles for institution users.'],
            ['code' => 'roles.view',                  'name' => 'View roles',                'module' => 'institution', 'description' => 'View the role catalogue.'],
            ['code' => 'academic.sessions.view',      'name' => 'View academic sessions',    'module' => 'institution', 'description' => 'View academic sessions and the active session.'],
            ['code' => 'academic.sessions.manage',    'name' => 'Manage academic sessions',  'module' => 'institution', 'description' => 'Create, update, deactivate and activate academic sessions.'],
            ['code' => 'academic.programmes.view',    'name' => 'View programmes',           'module' => 'institution', 'description' => 'View programmes and their course maps.'],
            ['code' => 'academic.programmes.manage',  'name' => 'Manage programmes',         'module' => 'institution', 'description' => 'Create, update and deactivate programmes.'],
            ['code' => 'academic.subjects.view',      'name' => 'View subjects',             'module' => 'institution', 'description' => 'View the subject master.'],
            ['code' => 'academic.subjects.manage',    'name' => 'Manage subjects',           'module' => 'institution', 'description' => 'Create, update and deactivate subjects.'],
            ['code' => 'academic.syllabi.view',       'name' => 'View syllabi',              'module' => 'institution', 'description' => 'View syllabus versions and their publish state.'],
            ['code' => 'academic.syllabi.manage',     'name' => 'Manage syllabi',            'module' => 'institution', 'description' => 'Create, review, approve, publish and clone syllabus versions.'],
            ['code' => 'academic.elective_groups.view',  'name' => 'View elective groups',    'module' => 'institution', 'description' => 'View programme elective groups and their offered subjects.'],
            ['code' => 'academic.elective_groups.manage', 'name' => 'Manage elective groups',  'module' => 'institution', 'description' => 'Create and update elective groups and attach or detach subjects.'],
            ['code' => 'academic.programme_curriculum.view', 'name' => 'View programme curriculum', 'module' => 'institution', 'description' => 'View semester-wise curriculum structures for assigned programmes.'],
            ['code' => 'academic.programme_curriculum.manage', 'name' => 'Manage programme curriculum', 'module' => 'institution', 'description' => 'Create and update semester-wise curriculum and programme-subject mappings for assigned programmes.'],
            ['code' => 'academic.subject_coordination.view', 'name' => 'View subject coordination workspace', 'module' => 'institution', 'description' => 'View syllabus, delivery and academic coordination information for assigned subjects.'],
            ['code' => 'academic.subject_coordination.manage', 'name' => 'Manage subject coordination', 'module' => 'institution', 'description' => 'Maintain subject-level syllabus and delivery coordination information for assigned subjects.'],
            ['code' => 'academic.school_overview.view', 'name' => 'View school academic overview', 'module' => 'institution', 'description' => 'View academic performance and operational summaries for the assigned school.'],
            ['code' => 'academic.school_programmes.view', 'name' => 'View school programmes', 'module' => 'institution', 'description' => 'View programmes and curriculum structures belonging to the assigned school.'],
            ['code' => 'admissions.intakes.view',     'name' => 'View admission intakes',    'module' => 'institution', 'description' => 'List admission intakes and their applicant counts.'],
            ['code' => 'admissions.intakes.manage',   'name' => 'Manage admission intakes',  'module' => 'institution', 'description' => 'Create, edit and close admission intakes.'],
            ['code' => 'admissions.applications.view', 'name' => 'View applications',         'module' => 'institution', 'description' => 'List and inspect applications.'],
            ['code' => 'admissions.applications.review', 'name' => 'Review applications',      'module' => 'institution', 'description' => 'Screen, shortlist, and record admission decisions.'],
            ['code' => 'admissions.applications.import', 'name' => 'Import applicant and merit data', 'module' => 'institution', 'description' => 'Upload, validate and import applicant qualification, subject-wise and entrance examination data.'],
            ['code' => 'admissions.applications.enroll', 'name' => 'Enroll applicants',        'module' => 'institution', 'description' => 'Enroll admitted applicants and create student accounts.'],
            ['code' => 'admissions.payments.adjust', 'name' => 'Propose admission fee adjustments', 'module' => 'institution', 'description' => 'Submit fee adjustment proposals for institutional review.'],
            ['code' => 'admissions.payments.adjust.approve', 'name' => 'Approve admission fee adjustments', 'module' => 'institution', 'description' => 'Approve or reject student fee adjustment requests.'],
            ['code' => 'students.view',              'name' => 'View students',             'module' => 'institution', 'description' => 'List students enrolled at the institution.'],
            ['code' => 'students.manage',            'name' => 'Manage student profiles',   'module' => 'institution', 'description' => 'Update student profiles and enrollment state.'],
            ['code' => 'mentoring.view',              'name' => 'View mentoring',            'module' => 'student', 'description' => 'View mentor assignments, permitted mentoring records and reports.'],
            ['code' => 'mentoring.manage',             'name' => 'Manage mentoring',          'module' => 'student', 'description' => 'Assign mentors, manage guardians, records, follow-ups and interventions.'],
            ['code' => 'finance.view',               'name' => 'View finance',              'module' => 'institution', 'description' => 'View fee structures, ledgers and receipts.'],
            ['code' => 'finance.manage',             'name' => 'Manage finance configuration', 'module' => 'institution', 'description' => 'Create and edit fee heads and structures.'],
            ['code' => 'finance.record_payments',    'name' => 'Record fee payments',       'module' => 'institution', 'description' => 'Receive fee payments and record receipts.'],
            ['code' => 'finance.accounting.view',    'name' => 'View accounting and general ledger', 'module' => 'institution', 'description' => 'View chart of accounts, financial periods, journals and trial balance.'],
            ['code' => 'finance.accounting.manage',  'name' => 'Manage accounting setup and journals', 'module' => 'institution', 'description' => 'Manage chart of accounts, financial periods and draft journal entries.'],
            ['code' => 'finance.accounting.post',    'name' => 'Post journal entries', 'module' => 'institution', 'description' => 'Post balanced journal entries to the general ledger.'],
            ['code' => 'finance.budgets.view',       'name' => 'View budgets', 'module' => 'institution', 'description' => 'View institution budgets and allocations.'],
            ['code' => 'finance.budgets.manage',     'name' => 'Prepare and submit budgets', 'module' => 'institution', 'description' => 'Create budget plans, allocations and submit them for approval.'],
            ['code' => 'finance.budgets.approve',    'name' => 'Approve budgets', 'module' => 'institution', 'description' => 'Approve submitted budgets with maker-checker separation.'],
            ['code' => 'finance.procurement.view', 'name' => 'View procurement', 'module' => 'institution', 'description' => 'View suppliers, requisitions and purchase orders.'],
            ['code' => 'finance.procurement.manage', 'name' => 'Manage procurement', 'module' => 'institution', 'description' => 'Create suppliers, requisitions and purchase orders.'],
            ['code' => 'finance.procurement.approve', 'name' => 'Approve procurement', 'module' => 'institution', 'description' => 'Approve requisitions and purchase orders with maker-checker separation.'],
            ['code' => 'finance.inventory.view', 'name' => 'View inventory', 'module' => 'institution', 'description' => 'View stock items, warehouses and stock balances.'],
            ['code' => 'finance.inventory.manage', 'name' => 'Manage inventory masters', 'module' => 'institution', 'description' => 'Manage stock items and warehouses.'],
            ['code' => 'finance.inventory.receive', 'name' => 'Receive inventory', 'module' => 'institution', 'description' => 'Post goods receipts against approved purchase orders.'],
            ['code' => 'finance.inventory.adjust', 'name' => 'Adjust inventory', 'module' => 'institution', 'description' => 'Post controlled stock adjustments.'],
            ['code' => 'finance.gst.view', 'name' => 'View GST records and reports', 'module' => 'institution', 'description' => 'View GST documents and period summaries.'],
            ['code' => 'finance.gst.manage', 'name' => 'Manage GST documents', 'module' => 'institution', 'description' => 'Record GST purchase and sales documents.'],
            ['code' => 'timetable.view',             'name' => 'View timetable',            'module' => 'institution', 'description' => 'View the institution timetable grid.'],
            ['code' => 'timetable.manage',           'name' => 'Manage timetable',          'module' => 'institution', 'description' => 'Create and edit timetable slots.'],
            ['code' => 'attendance.view',            'name' => 'View attendance',           'module' => 'institution', 'description' => 'View attendance registers and summaries.'],
            ['code' => 'attendance.mark',            'name' => 'Mark attendance',           'module' => 'institution', 'description' => 'Record attendance for assigned class periods.'],
            ['code' => 'external_examiners.view', 'name' => 'View external examiners', 'module' => 'institution', 'description' => 'View examiner directory, assignments and claims.'],
            ['code' => 'external_examiners.manage', 'name' => 'Manage external examiners', 'module' => 'institution', 'description' => 'Manage examiner records, invitations, assignments and claims.'],
            ['code' => 'external_people.manage', 'name' => 'Manage external people and portal invitations', 'module' => 'institution', 'description' => 'Manage invitation-only external examiner and visiting faculty identities.'],
            ['code' => 'external_examiners.portal', 'name' => 'Use external examiner workspace', 'module' => 'institution', 'description' => 'Access only the signed-in external examiner’s own assignments and submissions.'],
            ['code' => 'examinations.view',          'name' => 'View examinations',         'module' => 'institution', 'description' => 'View examination schedules and results.'],
            ['code' => 'examinations.manage',        'name' => 'Manage examinations',       'module' => 'institution', 'description' => 'Create and edit examination schedules, components and hall duties.'],
            ['code' => 'examinations.record_marks',  'name' => 'Record examination marks',  'module' => 'institution', 'description' => 'Enter marks into examination components.'],
            ['code' => 'examinations.publish',       'name' => 'Publish examination results', 'module' => 'institution', 'description' => 'Compute and publish examination results.'],
            ['code' => 'question_bank.view',         'name' => 'View question bank',         'module' => 'institution', 'description' => 'View question bank questions and papers.'],
            ['code' => 'question_bank.manage',       'name' => 'Manage question bank',       'module' => 'institution', 'description' => 'Create and edit question bank questions and papers.'],

            // Student document vault
            ['code' => 'student_documents.view',     'name' => 'View student documents',     'module' => 'student', 'description' => 'View documents in student document vault.'],
            ['code' => 'student_documents.manage',   'name' => 'Manage student documents',   'module' => 'student', 'description' => 'Upload, verify and delete student documents.'],
            ['code' => 'student_documents.download', 'name' => 'Download student documents', 'module' => 'student', 'description' => 'Download files from student document vault.'],

            // Student certificates
            ['code' => 'student_certificates.view',     'name' => 'View student certificates',     'module' => 'student', 'description' => 'View issued student certificates.'],
            ['code' => 'student_certificates.manage',   'name' => 'Manage student certificates',   'module' => 'student', 'description' => 'Issue and revoke student certificates.'],
            ['code' => 'student_certificates.download', 'name' => 'Download student certificates', 'module' => 'student', 'description' => 'Download issued student certificates.'],

            // Student records audit
            ['code' => 'student_records.audit',      'name' => 'View student audit trail',   'module' => 'student', 'description' => 'View audit events for student records.'],

            // Notifications
            ['code' => 'notifications.view', 'name' => 'View notifications', 'module' => 'notifications', 'description' => 'View in-app notifications and notification centre.'],
            ['code' => 'notifications.preferences.manage', 'name' => 'Manage notification preferences', 'module' => 'notifications', 'description' => 'Manage personal notification channel preferences.'],
            ['code' => 'notifications.templates.manage', 'name' => 'Manage notification templates', 'module' => 'notifications', 'description' => 'Create and edit institution notification templates.'],
            ['code' => 'notifications.deliveries.view', 'name' => 'View notification delivery logs', 'module' => 'notifications', 'description' => 'View notification delivery attempts and failures.'],
            ['code' => 'notifications.deliveries.manage', 'name' => 'Retry failed notification deliveries', 'module' => 'notifications', 'description' => 'Retry failed notification email deliveries.'],
        ];
    }

    /** Default grants for institutional administrators. */
    private function institutionAdminGrants(): array
    {
        return [
            'institution.settings.view',
            'institution.settings.manage',
            'bulk_data.view',
            'bulk_data.export',
            'bulk_data.import',
            'academic_units.view',
            'academic_units.manage',
            'institution_users.view',
            'institution_users.manage',
            'role_assignments.view',
            'role_assignments.manage',
            'roles.view',
            'academic.sessions.view',
            'academic.sessions.manage',
            'academic.programmes.view',
            'academic.programmes.manage',
            'academic.subjects.view',
            'academic.subjects.manage',
            'academic.syllabi.view',
            'academic.syllabi.manage',
            'academic.elective_groups.view',
            'academic.elective_groups.manage',
            'admissions.intakes.view',
            'admissions.intakes.manage',
            'admissions.applications.view',
            'admissions.applications.review',
            'admissions.applications.enroll',
            'admissions.payments.adjust',
            'admissions.payments.adjust.approve',
            'students.view',
            'students.manage',
            'mentoring.view',
            'mentoring.manage',
            'student_documents.view',
            'student_documents.manage',
            'student_documents.download',
            'student_certificates.view',
            'student_certificates.manage',
            'student_certificates.download',
            'student_records.audit',
            'finance.view',
            'finance.manage',
            'finance.record_payments',
            'finance.accounting.view',
            'finance.accounting.manage',
            'finance.accounting.post',
            'finance.budgets.view',
            'finance.budgets.manage',
            'finance.budgets.approve',
            'finance.procurement.view',
            'finance.procurement.manage',
            'finance.procurement.approve',
            'finance.inventory.view',
            'finance.inventory.manage',
            'finance.inventory.receive',
            'finance.inventory.adjust',
            'finance.gst.view',
            'finance.gst.manage',
            'timetable.view',
            'timetable.manage',
            'attendance.view',
            'attendance.mark',
            'examinations.view',
            'examinations.manage',
            'external_examiners.view',
            'external_examiners.manage',
            'external_people.manage',
            'examinations.record_marks',
            'examinations.publish',
            'question_bank.view',
            'question_bank.manage',
            'notifications.view',
            'notifications.preferences.manage',
            'notifications.templates.manage',
            'notifications.deliveries.view',
            'notifications.deliveries.manage',
        ];
    }

    /** Grants for faculty-capacity staff (faculty / HOD / dean): view + mark own classes. */
    private function facultyStaffGrants(): array
    {
        return [
            // Faculty need read-only visibility into the subject catalogue
            // for teaching and course context; academic administration remains
            // responsible for programme and subject changes.
            'academic.subjects.view',
            'timetable.view',
            'attendance.view',
            'attendance.mark',
            'examinations.view',
            'mentoring.view',
            'notifications.view',
            'notifications.preferences.manage',
        ];
    }

    /** Programme coordinators manage curriculum mappings, not the global subject master. */
    private function programmeCoordinatorGrants(): array
    {
        return [
            'academic.programmes.view',
            'academic.subjects.view',
            'academic.syllabi.view',
            'academic.elective_groups.view',
            'academic.elective_groups.manage',
            'academic.programme_curriculum.view',
            'academic.programme_curriculum.manage',
            'academic.sessions.view',
            'timetable.view',
            'attendance.view',
            'examinations.view',
            'notifications.view',
            'notifications.preferences.manage',
        ];
    }

    /** Course / subject coordinators manage assigned-subject academic coordination. */
    private function courseCoordinatorGrants(): array
    {
        return [
            'academic.subjects.view',
            'academic.syllabi.view',
            'academic.syllabi.manage',
            'academic.subject_coordination.view',
            'academic.subject_coordination.manage',
            'timetable.view',
            'attendance.view',
            'examinations.view',
            'notifications.view',
            'notifications.preferences.manage',
        ];
    }

    /** Directors have school-level academic oversight without institution-wide administration. */
    private function directorOfSchoolGrants(): array
    {
        return [
            'academic_units.view',
            'academic.programmes.view',
            'academic.subjects.view',
            'academic.syllabi.view',
            'academic.elective_groups.view',
            'academic.school_overview.view',
            'academic.school_programmes.view',
            'students.view',
            'mentoring.view',
            'timetable.view',
            'attendance.view',
            'examinations.view',
            'notifications.view',
            'notifications.preferences.manage',
        ];
    }

    /** Grants for registrars: visibility without marking. */
    private function registrarGrants(): array
    {
        return [
            'students.view',
            'mentoring.view',
            'timetable.view',
            'attendance.view',
            'examinations.view',
            'external_examiners.view',
            'notifications.view',
            'notifications.preferences.manage',
        ];
    }

    /** Grants for examination officers: full examination lifecycle. */
    private function examinationOfficerGrants(): array
    {
        return [
            'students.view',
            'examinations.view',
            'examinations.manage',
            'external_examiners.view',
            'external_examiners.manage',
            'examinations.record_marks',
            'examinations.publish',
            'question_bank.view',
            'question_bank.manage',
            'notifications.view',
            'notifications.preferences.manage',
        ];
    }

    /** Grants for finance officers: view finance and record payments only. */
    private function financeOfficerGrants(): array
    {
        return [
            'finance.view',
            'external_examiners.view',
            'finance.record_payments',
            'finance.accounting.view',
            'finance.accounting.manage',
            'finance.accounting.post',
            'finance.budgets.view',
            'finance.budgets.manage',
            'finance.budgets.approve',
            'finance.procurement.view',
            'finance.procurement.manage',
            'finance.procurement.approve',
            'finance.inventory.view',
            'finance.inventory.manage',
            'finance.inventory.receive',
            'finance.inventory.adjust',
            'finance.gst.view',
            'finance.gst.manage',
            'notifications.view',
            'notifications.preferences.manage',
        ];
    }

    /** Grants for HR officers: view institution users only. */
    private function hrOfficerGrants(): array
    {
        return [
            'institution_users.view',
            'notifications.view',
            'notifications.preferences.manage',
        ];
    }

    /** Grants for librarians: view institution users only (no library-specific permissions exist yet). */
    private function librarianGrants(): array
    {
        return [
            'institution_users.view',
            'notifications.view',
            'notifications.preferences.manage',
        ];
    }

    /** Grants for parent/guardian: no staff permissions yet (pending parent-specific permissions). */
    private function parentGuardianGrants(): array
    {
        return [];
    }

    public function run(): void
    {
        foreach ($this->catalogue() as $permission) {
            DB::table('permissions')->updateOrInsert(
                ['code' => $permission['code']],
                [
                    'name' => $permission['name'],
                    'module' => $permission['module'],
                    'description' => $permission['description'],
                    'status' => 'active',
                    'is_system' => true,
                    'updated_at' => now(),
                    'created_at' => now(),
                ]
            );
        }

        $grantMap = [
            'institution_admin' => $this->institutionAdminGrants(),
            'student' => ['student.dashboard.view', 'notifications.view', 'notifications.preferences.manage'],
            'faculty' => $this->facultyStaffGrants(),
            'hod' => $this->facultyStaffGrants(),
            'dean' => $this->facultyStaffGrants(),
            'director_of_school' => $this->directorOfSchoolGrants(),
            'programme_coordinator' => $this->programmeCoordinatorGrants(),
            'course_coordinator' => $this->courseCoordinatorGrants(),
            'registrar' => $this->registrarGrants(),
            'examination_officer' => $this->examinationOfficerGrants(),
            'admissions_officer' => [
                'admissions.intakes.view',
                'admissions.applications.view',
                'admissions.applications.import',
                'admissions.forms.view',
                'admissions.merit.publish',
                'admissions.payments.adjust',
                'admissions.payments.adjust.approve',
                'notifications.view',
                'notifications.preferences.manage',
            ],
            'finance_officer' => $this->financeOfficerGrants(),
            'hr_officer' => $this->hrOfficerGrants(),
            'librarian' => $this->librarianGrants(),
            'parent_guardian' => $this->parentGuardianGrants(),
            'external_examiner' => ['external_examiners.portal'],
        ];

        foreach ($grantMap as $roleCode => $grants) {
            $role = DB::table('roles')->where('code', $roleCode)->first();

            if (! $role) {
                continue;
            }

            $permissionIds = DB::table('permissions')
                ->whereIn('code', $grants)
                ->pluck('id');

            foreach ($permissionIds as $permissionId) {
                DB::table('role_permission')->updateOrInsert(
                    ['role_id' => $role->id, 'permission_id' => $permissionId],
                    ['updated_at' => now(), 'created_at' => now()]
                );
            }
        }
    }
}
