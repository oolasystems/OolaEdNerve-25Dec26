<?php

namespace App\Services;

/**
 * Canonical registry of notification categories and default templates.
 * Institutions can override templates in `notification_templates` while
 * inheriting safe defaults here.
 */
final class NotificationCatalog
{
    /**
     * @return array<int, array{key:string, label:string, description:string, default_channels:array{in_app:bool, email:bool}}>
     */
    public static function categories(): array
    {
        return [
            [
                'key' => 'admissions',
                'label' => 'Admissions & Applications',
                'description' => 'Application submission, document reviews, clarifications, admission decisions and enrolment updates.',
                'default_channels' => ['in_app' => true, 'email' => true],
            ],
            [
                'key' => 'academic',
                'label' => 'Academic & Syllabus',
                'description' => 'Syllabus submissions, review feedback, approvals and curriculum publication notices.',
                'default_channels' => ['in_app' => true, 'email' => true],
            ],
            [
                'key' => 'examinations',
                'label' => 'Examinations & Duty Roster',
                'description' => 'Examination duty assignments, published rosters, swap requests and result publications.',
                'default_channels' => ['in_app' => true, 'email' => true],
            ],
            [
                'key' => 'timetable_attendance',
                'label' => 'Timetable & Attendance',
                'description' => 'Timetable updates, leave request decisions and low-attendance threshold alerts.',
                'default_channels' => ['in_app' => true, 'email' => true],
            ],
            [
                'key' => 'mentoring',
                'label' => 'Student Mentoring',
                'description' => 'Mentor assignments, meeting follow-ups and student intervention notifications.',
                'default_channels' => ['in_app' => true, 'email' => true],
            ],
            [
                'key' => 'finance',
                'label' => 'Finance & Fees',
                'description' => 'Fee assessments, payment confirmations and receipt notices.',
                'default_channels' => ['in_app' => true, 'email' => true],
            ],
            [
                'key' => 'administration',
                'label' => 'Institution Administration',
                'description' => 'User onboarding, role assignments and security alerts.',
                'default_channels' => ['in_app' => true, 'email' => true],
            ],
        ];
    }

    /**
     * @return array<int, string>
     */
    public static function categoryKeys(): array
    {
        return array_column(self::categories(), 'key');
    }

    public static function isValidCategory(string $category): bool
    {
        return in_array($category, self::categoryKeys(), true);
    }

    /**
     * @return array<string, array{
     *   key:string,
     *   category:string,
     *   name:string,
     *   channel:string,
     *   subject:string,
     *   title:string,
     *   body:string,
     *   variables:array<int, string>
     * }>
     */
    public static function defaultTemplates(): array
    {
        $items = [
            // Admissions
            [
                'key' => 'admissions.application_submitted',
                'category' => 'admissions',
                'name' => 'Application Submitted',
                'channel' => 'both',
                'subject' => '{{institution_name}}: Application {{application_number}} received',
                'title' => 'Application submitted',
                'body' => 'Application {{application_number}} for {{programme_name}} has been submitted and is queued for review.',
                'variables' => ['recipient_name', 'institution_name', 'application_number', 'programme_name'],
            ],
            [
                'key' => 'admissions.decision_recorded',
                'category' => 'admissions',
                'name' => 'Admission Decision Recorded',
                'channel' => 'both',
                'subject' => '{{institution_name}}: Update on application {{application_number}}',
                'title' => 'Admission status updated: {{status_label}}',
                'body' => 'Dear {{recipient_name}}, your application {{application_number}} for {{programme_name}} has been updated to {{status_label}}.',
                'variables' => ['recipient_name', 'institution_name', 'application_number', 'programme_name', 'status_label'],
            ],
            [
                'key' => 'admissions.clarification_requested',
                'category' => 'admissions',
                'name' => 'Admission Clarification Requested',
                'channel' => 'email',
                'subject' => '{{institution_name}}: Clarification requested for {{application_number}}',
                'title' => 'Clarification requested',
                'body' => 'Dear {{recipient_name}}, the admissions team requested a clarification on application {{application_number}}: {{request_summary}}',
                'variables' => ['recipient_name', 'institution_name', 'application_number', 'request_summary'],
            ],
            [
                'key' => 'admissions.clarification_responded',
                'category' => 'admissions',
                'name' => 'Applicant Responded to Clarification',
                'channel' => 'in_app',
                'subject' => '{{institution_name}}: Clarification response for {{application_number}}',
                'title' => 'Applicant submitted clarification',
                'body' => 'Applicant responded to a clarification request on application {{application_number}}.',
                'variables' => ['recipient_name', 'institution_name', 'application_number'],
            ],
            [
                'key' => 'admissions.document_reviewed',
                'category' => 'admissions',
                'name' => 'Admission Document Reviewed',
                'channel' => 'email',
                'subject' => '{{institution_name}}: Document {{verification_status}} for {{application_number}}',
                'title' => 'Application document {{verification_status}}',
                'body' => 'Dear {{recipient_name}}, your document ({{document_type}}) for application {{application_number}} was marked as {{verification_status}}.',
                'variables' => ['recipient_name', 'institution_name', 'application_number', 'document_type', 'verification_status'],
            ],
            [
                'key' => 'admissions.student_enrolled',
                'category' => 'admissions',
                'name' => 'Admission Enrolment Completed',
                'channel' => 'both',
                'subject' => 'Welcome to {{institution_name}} — Enrolment confirmed',
                'title' => 'Enrolment confirmed ({{registration_number}})',
                'body' => 'Dear {{recipient_name}}, your admission to {{programme_name}} is enrolled. Your registration number is {{registration_number}}.',
                'variables' => ['recipient_name', 'institution_name', 'programme_name', 'registration_number'],
            ],

            [
                'key' => 'admissions.offer_issued',
                'category' => 'admissions',
                'name' => 'Admission Offer Issued',
                'channel' => 'both',
                'subject' => '{{institution_name}}: Admission offer {{offer_number}}',
                'title' => 'Admission offer issued',
                'body' => 'Dear {{recipient_name}}, an admission offer ({{offer_number}}) is available for application {{application_number}}. Please respond by {{response_deadline}} in the applicant portal.',
                'variables' => ['recipient_name', 'institution_name', 'application_number', 'offer_number', 'response_deadline'],
            ],
            [
                'key' => 'admissions.offer_expired',
                'category' => 'admissions',
                'name' => 'Admission Offer Expired',
                'channel' => 'both',
                'subject' => '{{institution_name}}: Admission offer expired for {{application_number}}',
                'title' => 'Admission offer expired',
                'body' => 'Dear {{recipient_name}}, the response deadline for your admission offer has passed. Your application {{application_number}} has returned to the waitlist for possible consideration in a later round.',
                'variables' => ['recipient_name', 'institution_name', 'application_number'],
            ],
            [
                'key' => 'admissions.offer_response_recorded',
                'category' => 'admissions',
                'name' => 'Admission Offer Response Recorded',
                'channel' => 'both',
                'subject' => '{{institution_name}}: Offer response recorded for {{application_number}}',
                'title' => 'Offer response recorded',
                'body' => 'Dear {{recipient_name}}, your response ({{response}}) to the admission offer for application {{application_number}} has been recorded.',
                'variables' => ['recipient_name', 'institution_name', 'application_number', 'response'],
            ],

            // Academic & Syllabus
            [
                'key' => 'academic.syllabus_submitted',
                'category' => 'academic',
                'name' => 'Syllabus Submitted for Review',
                'channel' => 'both',
                'subject' => '{{institution_name}}: Syllabus {{syllabus_version}} submitted for review',
                'title' => 'Syllabus awaiting review: {{subject_name}}',
                'body' => 'Syllabus {{syllabus_title}} ({{syllabus_version}}) for {{subject_name}} was submitted for review.',
                'variables' => ['recipient_name', 'institution_name', 'syllabus_title', 'syllabus_version', 'subject_name'],
            ],
            [
                'key' => 'academic.syllabus_approved',
                'category' => 'academic',
                'name' => 'Syllabus Approved',
                'channel' => 'both',
                'subject' => '{{institution_name}}: Syllabus {{syllabus_version}} approved',
                'title' => 'Syllabus approved: {{subject_name}}',
                'body' => 'Syllabus {{syllabus_title}} ({{syllabus_version}}) for {{subject_name}} has been approved and is ready for publication.',
                'variables' => ['recipient_name', 'institution_name', 'syllabus_title', 'syllabus_version', 'subject_name'],
            ],
            [
                'key' => 'academic.syllabus_changes_requested',
                'category' => 'academic',
                'name' => 'Syllabus Changes Requested',
                'channel' => 'both',
                'subject' => '{{institution_name}}: Revisions requested for syllabus {{syllabus_version}}',
                'title' => 'Syllabus returned for revision',
                'body' => 'Syllabus {{syllabus_title}} ({{syllabus_version}}) for {{subject_name}} has been returned to draft for changes.',
                'variables' => ['recipient_name', 'institution_name', 'syllabus_title', 'syllabus_version', 'subject_name'],
            ],
            [
                'key' => 'academic.syllabus_published',
                'category' => 'academic',
                'name' => 'Syllabus Published',
                'channel' => 'in_app',
                'subject' => '{{institution_name}}: Syllabus {{syllabus_version}} published',
                'title' => 'Syllabus published: {{subject_name}}',
                'body' => 'Syllabus {{syllabus_title}} ({{syllabus_version}}) for {{subject_name}} is now published.',
                'variables' => ['recipient_name', 'institution_name', 'syllabus_title', 'syllabus_version', 'subject_name'],
            ],

            // Examinations
            [
                'key' => 'examinations.duty_assigned',
                'category' => 'examinations',
                'name' => 'Examination Duty Assigned',
                'channel' => 'both',
                'subject' => '{{institution_name}}: Examination duty assigned for {{exam_title}}',
                'title' => 'New examination duty: {{duty_role}}',
                'body' => 'You have been assigned {{duty_role}} duty for {{exam_title}} ({{subject_name}}).',
                'variables' => ['recipient_name', 'institution_name', 'exam_title', 'subject_name', 'duty_role'],
            ],
            [
                'key' => 'examinations.duty_roster_published',
                'category' => 'examinations',
                'name' => 'Examination Duty Roster Published',
                'channel' => 'both',
                'subject' => '{{institution_name}}: Duty roster v{{roster_version}} published for {{exam_title}}',
                'title' => 'Duty roster published: {{exam_title}}',
                'body' => 'Duty roster version {{roster_version}} for {{exam_title}} is now published. Please review and respond to your assignments.',
                'variables' => ['recipient_name', 'institution_name', 'exam_title', 'roster_version'],
            ],
            [
                'key' => 'examinations.duty_response_recorded',
                'category' => 'examinations',
                'name' => 'Examination Duty Response Recorded',
                'channel' => 'in_app',
                'subject' => '{{institution_name}}: Duty {{response}} by {{staff_name}}',
                'title' => 'Duty {{response}}: {{exam_title}}',
                'body' => '{{staff_name}} {{response}} their examination duty for {{exam_title}} ({{subject_name}}).',
                'variables' => ['recipient_name', 'institution_name', 'staff_name', 'response', 'exam_title', 'subject_name'],
            ],
            [
                'key' => 'examinations.duty_swap_requested',
                'category' => 'examinations',
                'name' => 'Examination Duty Swap Requested',
                'channel' => 'both',
                'subject' => '{{institution_name}}: Duty swap request for {{exam_title}}',
                'title' => 'Duty swap requested by {{initiator_name}}',
                'body' => '{{initiator_name}} requested to swap an examination duty assignment with you for {{exam_title}}.',
                'variables' => ['recipient_name', 'institution_name', 'initiator_name', 'exam_title'],
            ],
            [
                'key' => 'examinations.duty_swap_updated',
                'category' => 'examinations',
                'name' => 'Examination Duty Swap Updated',
                'channel' => 'both',
                'subject' => '{{institution_name}}: Duty swap {{swap_status}} for {{exam_title}}',
                'title' => 'Duty swap {{swap_status}}',
                'body' => 'Your examination duty swap request for {{exam_title}} is now {{swap_status}}.',
                'variables' => ['recipient_name', 'institution_name', 'exam_title', 'swap_status'],
            ],
            [
                'key' => 'examinations.results_published',
                'category' => 'examinations',
                'name' => 'Examination Results Published',
                'channel' => 'both',
                'subject' => '{{institution_name}}: Results published for {{exam_title}}',
                'title' => 'Results published: {{exam_title}}',
                'body' => 'Dear {{recipient_name}}, examination results for {{exam_title}} have been published. Visit the student portal to review your result.',
                'variables' => ['recipient_name', 'institution_name', 'exam_title'],
            ],

            // Timetable & Attendance
            [
                'key' => 'timetable_attendance.slot_assigned',
                'category' => 'timetable_attendance',
                'name' => 'Timetable Slot Assigned',
                'channel' => 'both',
                'subject' => '{{institution_name}}: Timetable slot updated for {{subject_name}}',
                'title' => 'Timetable updated: {{subject_name}}',
                'body' => 'A timetable slot for {{subject_name}} ({{day_label}}, Period {{period_no}}) has been assigned to you.',
                'variables' => ['recipient_name', 'institution_name', 'subject_name', 'day_label', 'period_no'],
            ],
            [
                'key' => 'timetable_attendance.leave_submitted',
                'category' => 'timetable_attendance',
                'name' => 'Student Leave Application Submitted',
                'channel' => 'in_app',
                'subject' => '{{institution_name}}: Leave request {{request_number}}',
                'title' => 'New student leave request',
                'body' => '{{student_name}} submitted leave request {{request_number}} ({{from_date}} to {{to_date}}).',
                'variables' => ['recipient_name', 'institution_name', 'student_name', 'request_number', 'from_date', 'to_date'],
            ],
            [
                'key' => 'timetable_attendance.leave_decided',
                'category' => 'timetable_attendance',
                'name' => 'Student Leave Decision Recorded',
                'channel' => 'both',
                'subject' => '{{institution_name}}: Leave request {{request_number}} {{decision}}',
                'title' => 'Leave request {{decision}}',
                'body' => 'Dear {{recipient_name}}, your leave request {{request_number}} ({{from_date}} to {{to_date}}) has been {{decision}}.',
                'variables' => ['recipient_name', 'institution_name', 'request_number', 'from_date', 'to_date', 'decision'],
            ],
            [
                'key' => 'timetable_attendance.low_attendance_alert',
                'category' => 'timetable_attendance',
                'name' => 'Low Attendance Alert',
                'channel' => 'both',
                'subject' => '{{institution_name}}: Attendance alert for {{subject_name}}',
                'title' => 'Low attendance alert ({{attendance_percentage}}%)',
                'body' => 'Attendance for {{student_name}} in {{subject_name}} is currently {{attendance_percentage}}%, which is below the 75% threshold.',
                'variables' => ['recipient_name', 'institution_name', 'student_name', 'subject_name', 'attendance_percentage'],
            ],

            // Mentoring
            [
                'key' => 'mentoring.mentor_assigned',
                'category' => 'mentoring',
                'name' => 'Mentor Assigned',
                'channel' => 'both',
                'subject' => '{{institution_name}}: Mentoring assignment updated',
                'title' => 'Mentoring assignment: {{assignment_type_label}}',
                'body' => '{{mentor_name}} has been assigned as {{assignment_type_label}} for {{student_name}} starting {{starts_on}}.',
                'variables' => ['recipient_name', 'institution_name', 'mentor_name', 'student_name', 'assignment_type_label', 'starts_on'],
            ],
            [
                'key' => 'mentoring.follow_up_reminder',
                'category' => 'mentoring',
                'name' => 'Mentoring Follow-up Logged',
                'channel' => 'in_app',
                'subject' => '{{institution_name}}: Mentoring follow-up for {{student_name}}',
                'title' => 'Mentoring follow-up: {{subject}}',
                'body' => 'A mentoring interaction ({{subject}}) was logged for {{student_name}} with follow-up due {{follow_up_due_on}}.',
                'variables' => ['recipient_name', 'institution_name', 'student_name', 'subject', 'follow_up_due_on'],
            ],
            [
                'key' => 'mentoring.intervention_assigned',
                'category' => 'mentoring',
                'name' => 'Student Intervention Opened',
                'channel' => 'both',
                'subject' => '{{institution_name}}: Student intervention assigned ({{severity}})',
                'title' => 'Intervention assigned: {{title}}',
                'body' => 'Intervention "{{title}}" ({{severity}} severity) for {{student_name}} has been assigned for review.',
                'variables' => ['recipient_name', 'institution_name', 'title', 'severity', 'student_name'],
            ],

            // Finance
            [
                'key' => 'finance.fee_dues_assessed',
                'category' => 'finance',
                'name' => 'Fee Dues Assessed',
                'channel' => 'both',
                'subject' => '{{institution_name}}: Fee dues assessed',
                'title' => 'Fee dues prepared ({{amount}})',
                'body' => 'Dear {{recipient_name}}, fee dues totalling {{amount}} have been assessed on your student ledger.',
                'variables' => ['recipient_name', 'institution_name', 'amount'],
            ],
            [
                'key' => 'finance.fee_adjustment_requested',
                'category' => 'finance',
                'name' => 'Fee Adjustment Approval Requested',
                'channel' => 'both',
                'subject' => '{{institution_name}}: Fee adjustment approval required for {{application_number}}',
                'title' => 'Fee adjustment requires approval',
                'body' => 'A fee adjustment of {{amount}} for application {{application_number}} requires review. Reason: {{reason}}',
                'variables' => ['recipient_name', 'institution_name', 'application_number', 'amount', 'reason'],
            ],
            [
                'key' => 'finance.fee_adjustment_approved',
                'category' => 'finance',
                'name' => 'Fee Adjustment Approved',
                'channel' => 'both',
                'subject' => '{{institution_name}}: Fee adjustment approved for {{application_number}}',
                'title' => 'Fee adjustment approved',
                'body' => 'The fee adjustment for application {{application_number}} has been approved. Revised payable amount: {{amount}}. Reference: {{approval_reference}}.',
                'variables' => ['recipient_name', 'institution_name', 'application_number', 'amount', 'approval_reference'],
            ],
            [
                'key' => 'finance.fee_adjustment_rejected',
                'category' => 'finance',
                'name' => 'Fee Adjustment Rejected',
                'channel' => 'both',
                'subject' => '{{institution_name}}: Fee adjustment request rejected for {{application_number}}',
                'title' => 'Fee adjustment request rejected',
                'body' => 'The fee adjustment request for application {{application_number}} was rejected. Requested payable amount: {{amount}}. Reason: {{reason}}',
                'variables' => ['recipient_name', 'institution_name', 'application_number', 'amount', 'reason'],
            ],
            [
                'key' => 'finance.payment_received',
                'category' => 'finance',
                'name' => 'Fee Payment Receipt Issued',
                'channel' => 'both',
                'subject' => '{{institution_name}}: Payment receipt {{receipt_number}}',
                'title' => 'Fee payment received ({{receipt_number}})',
                'body' => 'Dear {{recipient_name}}, a fee payment of {{amount}} has been recorded under receipt {{receipt_number}}.',
                'variables' => ['recipient_name', 'institution_name', 'amount', 'receipt_number'],
            ],

            [
                'key' => 'finance.refund_requested', 'category' => 'finance', 'name' => 'Fee Refund Approval Required',
                'channel' => 'both', 'subject' => '{{institution_name}}: Refund {{refund_number}} requires approval',
                'title' => 'Fee refund approval required',
                'body' => 'Refund request {{refund_number}} for {{amount}} requires review. Reason: {{reason}}.',
                'variables' => ['recipient_name', 'institution_name', 'refund_number', 'amount', 'reason'],
            ],
            [
                'key' => 'finance.refund_approved', 'category' => 'finance', 'name' => 'Fee Refund Approved',
                'channel' => 'both', 'subject' => '{{institution_name}}: Refund {{refund_number}} approved',
                'title' => 'Fee refund approved',
                'body' => 'Your refund request {{refund_number}} for {{amount}} has been approved and is awaiting processing.',
                'variables' => ['recipient_name', 'institution_name', 'refund_number', 'amount'],
            ],
            [
                'key' => 'finance.refund_rejected', 'category' => 'finance', 'name' => 'Fee Refund Rejected',
                'channel' => 'both', 'subject' => '{{institution_name}}: Refund {{refund_number}} rejected',
                'title' => 'Fee refund request rejected',
                'body' => 'Your refund request {{refund_number}} for {{amount}} was rejected. Reason: {{reason}}.',
                'variables' => ['recipient_name', 'institution_name', 'refund_number', 'amount', 'reason'],
            ],
            [
                'key' => 'finance.refund_processed', 'category' => 'finance', 'name' => 'Fee Refund Processed',
                'channel' => 'both', 'subject' => '{{institution_name}}: Refund {{refund_number}} processed',
                'title' => 'Fee refund processed',
                'body' => 'Your refund {{refund_number}} for {{amount}} has been processed.',
                'variables' => ['recipient_name', 'institution_name', 'refund_number', 'amount'],
            ],

            // Institution Administration
            [
                'key' => 'administration.user_created',
                'category' => 'administration',
                'name' => 'Institution Account Provisioned',
                'channel' => 'both',
                'subject' => 'Welcome to {{institution_name}} on OolaEdNerve',
                'title' => 'Your institution account is ready',
                'body' => 'Hello {{recipient_name}}, your user account at {{institution_name}} has been provisioned.',
                'variables' => ['recipient_name', 'institution_name'],
            ],
            [
                'key' => 'administration.role_assigned',
                'category' => 'administration',
                'name' => 'Role Assignment Updated',
                'channel' => 'both',
                'subject' => '{{institution_name}}: Role assignment updated',
                'title' => 'Role assigned: {{role_name}}',
                'body' => 'Your {{role_name}} role assignment at {{institution_name}} is now active.',
                'variables' => ['recipient_name', 'institution_name', 'role_name'],
            ],
            [
                'key' => 'administration.security_alert',
                'category' => 'administration',
                'name' => 'Security Alert Recorded',
                'channel' => 'both',
                'subject' => '[{{institution_code}}] Security alert: {{severity}}',
                'title' => 'Security alert ({{severity}})',
                'body' => '{{alert_message}}',
                'variables' => ['recipient_name', 'institution_name', 'institution_code', 'severity', 'alert_message'],
            ],
        ];

        $map = [];
        foreach ($items as $item) {
            $map[$item['key']] = $item;
        }

        return $map;
    }

    public static function findDefaultTemplate(string $key): ?array
    {
        return self::defaultTemplates()[$key] ?? null;
    }
}
