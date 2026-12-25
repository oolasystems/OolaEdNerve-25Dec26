<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureInstitutionUser
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if (
            ! $user ||
            ! $user->isInstitutionUser() ||
            ! $user->institution()->where('status', 'active')->exists()
        ) {
            return response()->json([
                'message' => 'Access denied. An active institution account is required.',
            ], 403);
        }

        // Allow all authenticated institution users for personal notification endpoints
        $path = preg_replace('#^api/#', '', trim($request->path(), '/')) ?? '';
        if ($path === 'notifications' || preg_match('#^notifications/(?!templates\b|deliveries\b|admin\b)#', $path)) {
            return $next($request);
        }

        $permission = $this->permissionFor($request);
        if ($permission !== null && ! $user->isInstitutionAdmin() && ! $user->hasPermission($permission)) {
            return response()->json([
                'message' => 'You do not have permission to access this resource.',
                'required_permission' => $permission,
            ], 403);
        }

        if ($permission === null && ! $user->isInstitutionAdmin()) {
            return response()->json([
                'message' => 'This institution endpoint is restricted to an Institution Administrator.',
            ], 403);
        }

        return $next($request);
    }

    private function permissionFor(Request $request): ?string
    {
        $path = preg_replace('#^api/#', '', trim($request->path(), '/')) ?? '';
        $method = strtoupper($request->method());
        $read = in_array($method, ['GET', 'HEAD'], true);

        if ($path === 'institution') {
            return $read ? 'institution.settings.view' : 'institution.settings.manage';
        }
        if ($path === 'external-portal/me' || $path === 'external-portal/profile') {
            return 'external_examiners.portal';
        }
        if (preg_match('#^external-people/\\d+/verify-profile$#', $path)) {
            return 'external_examiners.manage';
        }
        if (preg_match('#^external-examiner-workspace(?:/|$)#', $path)) {
            return 'external_examiners.portal';
        }
        if (preg_match('#^external-examiner-form-templates(?:/|$)#', $path)) {
            return $read ? 'external_examiners.view' : 'external_examiners.manage';
        }
        if (preg_match('#^external-examiner-form-submissions(?:/|$)#', $path)) {
            return $read ? 'external_examiners.view' : 'external_examiners.manage';
        }
        if (preg_match('#^external-examiner-documents(?:/|$)#', $path)) {
            return $read ? 'external_examiners.view' : 'external_examiners.manage';
        }
        if (preg_match('#^external-examiner-assignments(?:/|$)#', $path)) {
            return $read ? 'external_examiners.view' : 'external_examiners.manage';
        }
        if (preg_match('#^external-examiners(?:/|$)#', $path)) {
            return $read ? 'external_examiners.view' : 'external_examiners.manage';
        }
        if (str_starts_with($path, 'bulk-data/')) {
            $admissionImport = false;
            if (preg_match('#^bulk-data/admission_applicants(?:/|$)#', $path)) {
                $admissionImport = true;
            } elseif (preg_match('#^bulk-data/imports/(\\d+)(?:/(?:preview|confirm))?$#', $path, $matches)) {
                $admissionImport = \App\Models\BulkDataImport::query()
                    ->where('institution_id', $request->user()?->institution_id)
                    ->whereKey((int) $matches[1])
                    ->value('resource_key') === 'admission_applicants';
            } elseif ($read && $request->query('resource') === 'admission_applicants') {
                $admissionImport = true;
            }

            if ($admissionImport) {
                if (preg_match('#^bulk-data/admission_applicants/preview$#', $path) && !$read) {
                    return 'admissions.applications.import';
                }
                if (preg_match('#^bulk-data/imports/\\d+/(?:preview|confirm)$#', $path) && !$read) {
                    return 'admissions.applications.import';
                }
                if (preg_match('#^bulk-data/admission_applicants/(?:export|template)$#', $path) || $read) {
                    return 'admissions.applications.view';
                }
            }

            if (preg_match('#^bulk-data/[^/]+/preview#', $path) || preg_match('#^bulk-data/imports/[^/]+/(?:preview|confirm)#', $path)) {
                return 'bulk_data.import';
            }
            if (preg_match('#^bulk-data/[^/]+/(?:export|template)#', $path)) {
                return 'bulk_data.export';
            }
            return 'bulk_data.view';
        }
        if ($path === 'roles' || str_starts_with($path, 'roles/')) {
            return 'roles.view';
        }
        if ($path === 'users' || str_starts_with($path, 'users/')) {
            return $read ? 'institution_users.view' : 'institution_users.manage';
        }
        if (str_starts_with($path, 'role-assignments')) {
            return $read ? 'role_assignments.view' : 'role_assignments.manage';
        }
        if (preg_match('#^(faculties|schools|academic-units)(/|$)#', $path)) {
            return $read ? 'academic_units.view' : 'academic_units.manage';
        }
        if (preg_match('#^(academic-sessions|academic-calendar)(/|$)#', $path)) {
            return $read ? 'academic.sessions.view' : 'academic.sessions.manage';
        }
        if (preg_match('#^(programmes|programme-courses|programme-subjects)(/|$)#', $path)) {
            return $read ? 'academic.programmes.view' : 'academic.programmes.manage';
        }
        if (preg_match('#^(subjects|subject-categories|subject-components|prerequisites)(/|$)#', $path)) {
            return $read ? 'academic.subjects.view' : 'academic.subjects.manage';
        }
        if (str_starts_with($path, 'syllabi')) {
            return $read ? 'academic.syllabi.view' : 'academic.syllabi.manage';
        }
        if (str_starts_with($path, 'elective-groups')) {
            return $read ? 'academic.elective_groups.view' : 'academic.elective_groups.manage';
        }
        if (str_starts_with($path, 'academic-sections')) {
            return $read ? 'academic.sessions.view' : 'academic.sessions.manage';
        }
        if (str_starts_with($path, 'subject-registrations') || str_starts_with($path, 'course-registrations')) {
            return $read ? 'academic.programmes.view' : 'academic.programmes.manage';
        }
        if (str_starts_with($path, 'admissions/forms')) {
            return $read ? 'admissions.forms.view' : 'admissions.forms.manage';
        }
        if (str_starts_with($path, 'admissions/dashboard')) {
            return 'admissions.reports.view';
        }
        if (str_starts_with($path, 'admissions/merit')) {
            if (str_ends_with($path, '/publish')) {
                return 'admissions.merit.publish';
            }
            if (str_ends_with($path, '/generate')) {
                return 'admissions.selection.manage';
            }
            return $read ? 'admissions.intakes.view' : 'admissions.selection.manage';
        }
        if (str_starts_with($path, 'admissions/eligibility')) {
            return $read ? 'admissions.intakes.view' : 'admissions.eligibility.manage';
        }
        if (str_starts_with($path, 'admissions/intakes')) {
            return $read ? 'admissions.intakes.view' : 'admissions.intakes.manage';
        }
        if (str_starts_with($path, 'admissions/applications')) {
            if (preg_match('#^admissions/applications/[^/]+/(enroll|resend-student-activation)#', $path)) {
                return 'admissions.enrollment.approve';
            }
            if (preg_match('#^admissions/applications/[^/]+/documents#', $path)) {
                return $read ? 'admissions.documents.view' : 'admissions.documents.verify';
            }
            if (preg_match('#^admissions/applications/[^/]+/clarifications#', $path)) {
                return 'admissions.applications.scrutinize';
            }
            return $read ? 'admissions.applications.view' : 'admissions.applications.review';
        }
        if (str_starts_with($path, 'mentoring/')) {
            return $read ? 'mentoring.view' : 'mentoring.manage';
        }
        if (str_starts_with($path, 'students/')) {
            if (preg_match('#^students/[^/]+/(guardians|mentoring-records)(?:/|$)#', $path)) {
                if (str_ends_with($path, '/mentoring-records') && ! $read) {
                    return 'mentoring.view';
                }
                return $read ? 'mentoring.view' : 'mentoring.manage';
            }
            if (preg_match('#^students/[^/]+/ledger#', $path)) {
                return 'finance.view';
            }
            if (preg_match('#^students/[^/]+/payments#', $path)) {
                return 'finance.record_payments';
            }
            if (preg_match('#^students/[^/]+/documents/[^/]+/download$#', $path)) {
                return 'student_documents.download';
            }
            if (preg_match('#^students/[^/]+/certificates/[^/]+/download$#', $path)) {
                return 'student_certificates.download';
            }
            if (preg_match('#^students/[^/]+/documents/[^/]+/verification$#', $path)) {
                return 'student_documents.manage';
            }
            if (preg_match('#^students/[^/]+/documents(?:/|$)#', $path)) {
                return $read ? 'student_documents.view' : 'student_documents.manage';
            }
            if (preg_match('#^students/[^/]+/certificates/[^/]+/revoke$#', $path)) {
                return 'student_certificates.manage';
            }
            if (preg_match('#^students/[^/]+/certificates(?:/|$)#', $path)) {
                return $read ? 'student_certificates.view' : 'student_certificates.manage';
            }
            if (preg_match('#^students/[^/]+/audit-trail$#', $path)) {
                return 'student_records.audit';
            }
            return $read ? 'students.view' : 'students.manage';
        }
        if ($path === 'students') {
            return $read ? 'students.view' : 'students.manage';
        }
        // Accounting and budgeting have their own permission boundaries.
        // Keep these checks ahead of the generic finance rule below so a
        // finance officer is not incorrectly required to hold finance.manage.
        if (preg_match('#^finance/(accounts|periods|journals|trial-balance|financial-statements|reconciliation)(?:/|$)#', $path)) {
            if ($read) {
                return 'finance.accounting.view';
            }
            if (preg_match('#^finance/journals/\d+/post$#', $path)) {
                return 'finance.accounting.post';
            }
            // Closing a financial period is a setup/administrative action;
            // journal posting alone must not grant period-close authority.
            return 'finance.accounting.manage';
        }
        if (preg_match('#^finance/budgets(?:/|$)#', $path)) {
            if ($read) {
                return 'finance.budgets.view';
            }
            if (preg_match('#^finance/budgets/\d+/(?:approve|reject)$#', $path)) {
                return 'finance.budgets.approve';
            }
            return 'finance.budgets.manage';
        }
        if (preg_match('#^finance/procurement/purchase-orders/\\d+/receive$#', $path)) {
            return $read ? 'finance.inventory.view' : 'finance.inventory.receive';
        }
        if (preg_match('#^finance/procurement(?:/|$)#', $path)) {
            if ($read) return 'finance.procurement.view';
            if (preg_match('#^finance/procurement/(?:requisitions|purchase-orders)/\\d+/approve$#', $path)) return 'finance.procurement.approve';
            return 'finance.procurement.manage';
        }
        if (preg_match('#^finance/inventory/(?:items|warehouses|stock)(?:/|$)#', $path)) {
            if ($read) return 'finance.inventory.view';
            return 'finance.inventory.manage';
        }
        if (preg_match('#^finance/inventory/(?:adjustments|.*?/receive)(?:/|$)#', $path)) {
            return $read ? 'finance.inventory.view' : 'finance.inventory.adjust';
        }
        if (preg_match('#^finance/gst(?:/|$)#', $path)) {
            return $read ? 'finance.gst.view' : 'finance.gst.manage';
        }
        if (str_starts_with($path, 'finance/') || $path === 'receipts') {
            if (preg_match('#^finance/[^/]+/payments#', $path)) {
                return 'finance.record_payments';
            }
            return $read ? 'finance.view' : 'finance.manage';
        }
        if (str_starts_with($path, 'timetable')) {
            return $read ? 'timetable.view' : 'timetable.manage';
        }
        if (str_starts_with($path, 'attendance')) {
            if (preg_match('#^attendance/(sheets/[^/]+/(open|showSheet|records)|leave-applications/[^/]+/(document|decision))#', $path)) {
                return 'attendance.mark';
            }
            return $read ? 'attendance.view' : 'attendance.mark';
        }
        if (str_starts_with($path, 'examinations/')) {
            if (preg_match('#^examinations/[^/]+/publish#', $path)) {
                return 'examinations.publish';
            }
            if (preg_match('#^examinations/[^/]+/marks#', $path) && ! $read) {
                return 'examinations.record_marks';
            }
            if (preg_match('#^examinations/[^/]+/(duty-roster|duty-assignments)#', $path)) {
                if (preg_match('#/respond$#', $path)) {
                    return 'examinations.view';
                }
                return 'examinations.manage';
            }
            if (preg_match('#^examinations/[^/]+/duty-availability#', $path)) {
                return 'examinations.view';
            }
            if (preg_match('#^examinations/[^/]+/duty-swaps#', $path)) {
                if (preg_match('#/(approve|reject)$#', $path)) {
                    return 'examinations.manage';
                }
                return 'examinations.view';
            }
            return $read ? 'examinations.view' : 'examinations.manage';
        }
        if ($path === 'examinations') {
            return $read ? 'examinations.view' : 'examinations.manage';
        }
        if (str_starts_with($path, 'question-bank') || str_starts_with($path, 'question-paper-templates')) {
            return $read ? 'question_bank.view' : 'question_bank.manage';
        }
        if (str_starts_with($path, 'credentials')) {
            return $read ? 'examinations.view' : 'examinations.publish';
        }
        // Notifications admin endpoints
        if (str_starts_with($path, 'notifications/templates')) {
            return 'notifications.templates.manage';
        }
        if (preg_match('#^notifications/deliveries/[^/]+/retry$#', $path) && ! $read) {
            return 'notifications.deliveries.manage';
        }
        if (str_starts_with($path, 'notifications/deliveries')) {
            return 'notifications.deliveries.view';
        }

        if (str_starts_with($path, 'visiting-faculty')) {
            if (preg_match('#^visiting-faculty/(appointments|subject-allocations|workload|attendance)/\d+/(approve|submit|verify)$#', $path)) {
                return 'visiting_faculty.manage';
            }
            if (preg_match('#^visiting-faculty/claims/\d+/(submit|verify|approve)$#', $path)) {
                return 'visiting_faculty.manage';
            }
            return $read ? 'visiting_faculty.view' : 'visiting_faculty.manage';
        }

        return null;
    }
}
