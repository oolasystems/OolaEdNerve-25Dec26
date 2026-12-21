# OolaEdNerve — Product and Experience Design Specification

**Document ID:** OEN-DES-001  
**Version:** 2.0  
**Status:** Consolidated product and experience design baseline  
**Owner:** Oola Systems  
**Product:** OolaEdNerve — Higher Education ERP  
**Scope:** Web application and Mobile application  
**Last consolidated:** 20 December 2026  
**Review cadence:** At each major release and at least quarterly

---

## Document control

| Item | Description |
|---|---|
| Purpose | Define the product experience, personas, workspaces, navigation, functional journeys, interaction patterns, visual system, accessibility and cross-platform acceptance criteria. |
| Audience | Product owner, product/design team, business analysts, institution stakeholders, frontend/mobile developers, QA and implementation partners. |
| Design status | This document describes intended product behavior and experience. It does not certify that every feature is implemented. |
| Source of truth | Approved product requirements and institutional policies define business behavior; current source code and API contracts define what is implemented. |
| Related documents | `product-checklist.md`, `architecture.md`, `security.md`, `plan.md`, `api-unit-test.md`, `web-unit-test.md`, `mobile-unit-test.md`, `quality-and-operations.md`, and the documentation index. |

## 1. Product vision and design intent

OolaEdNerve is a modular, AI-ready Higher Education ERP for universities and colleges. It brings institutional administration and academic, student, admissions, finance and campus workflows into a coherent digital experience.

The product should make complex institutional processes understandable and efficient for each user group. It should reduce duplicate data entry, make the status of work visible, provide reliable self-service, and preserve accountability for important academic and financial decisions.

The design direction is **one connected product with role-appropriate workspaces**, not a collection of unrelated screens. Web and Mobile share the same product language, domain concepts and business outcomes while adapting navigation and interaction to their respective devices.

### 1.1 Product experience objectives

1. Make the next useful action easy to find.
2. Keep student and parent journeys simple, clear and task-oriented.
3. Give institutional staff efficient, information-rich workspaces for complex operations.
4. Present consistent data, labels, status meanings and calculations across all clients.
5. Make approvals, changes, payments and submissions transparent and traceable.
6. Reduce user error through validation, clear instructions and confirmation for consequential actions.
7. Support institutional configuration without making the experience inconsistent or confusing.
8. Make AI assistance explainable, reviewable and subordinate to authorized human decisions.
9. Meet responsive, accessibility, privacy and usability expectations for modern applications.

## 2. Product design principles

| # | Principle | Design requirement |
|---:|---|---|
| 1 | User- and task-centered | Organize the interface around user goals and common tasks, not database tables or internal software terminology. |
| 2 | Role-appropriate workspace | Present a coherent workspace for each persona; permissions determine available functions within it. |
| 3 | Progressive disclosure | Show essential information first and expose advanced details when needed. |
| 4 | Consistent language | Use the same labels for academic sessions, programmes, fee heads, statuses and actions across Web and Mobile. |
| 5 | Clear workflow state | Every workflow should communicate current status, responsible actor, next action and relevant history. |
| 6 | Safe consequential actions | Payments, refunds, approvals, publication, deletion and privileged changes require appropriate confirmation and feedback. |
| 7 | Accessibility by default | Support keyboard, assistive technology, readable contrast, scalable text and predictable focus. |
| 8 | Responsive by design | Adapt layouts and controls to device size; do not simply shrink desktop screens onto phones. |
| 9 | Data transparency | Distinguish assessed, paid, adjusted and outstanding amounts; distinguish draft, submitted, approved and published records. |
| 10 | Human accountability | AI-generated values and recommendations remain reviewable suggestions until accepted by an authorized user. |
| 11 | Reuse with purpose | Reuse design-system components where they fit; do not force a generic component onto a specialized workflow. |
| 12 | Institutional flexibility | Allow approved institutional policy differences without fragmenting the core user experience. |

## 3. Personas and workspaces

Workspaces are user experiences, not necessarily separate applications or separate role layouts. A user may have multiple roles or permissions. The interface should avoid duplicating the entire workspace for every role.

| # | Persona | Workspace | Primary goals |
|---:|---|---|---|
| 1 | Oola Systems platform administrator | Platform Operations | Provision institutions, manage platform users, monitor platform-level operations and support institutions. |
| 2 | Institution administrator | Institution Administration | Configure institution, organization units, users, roles, permissions, academic setup and enabled modules. |
| 3 | Admissions officer | Admissions | Configure intake, review applications, verify documents, manage eligibility, merit, counselling and enrolment. |
| 4 | Finance officer / cashier | Finance | Manage fee assessment, student ledger, collections, receipts, adjustments, refunds, accounting and finance operations. |
| 5 | Registrar / examination officer | Examination | Configure examinations, schedules, duties, marks, moderation, grading and result publication. |
| 6 | Faculty / academic staff | Academic Staff | View workload and timetable, record attendance, perform authorized academic tasks and support students. |
| 7 | Applicant | Applicant Portal | Register, verify account, complete application, upload documents, submit and track status. |
| 8 | Student | Student Portal | View academic information, attendance, examinations, fees, receipts, notices and student services. |
| 9 | Parent / guardian | Parent/Guardian Portal | Access only institution-approved information for a verified linked student. |
| 10 | IQAC / quality team | Accreditation & IQAC | Coordinate data, evidence, metrics, quality initiatives, review and accreditation submissions. |
| 11 | Placement officer | Training & Placement | Manage employers, training, placement drives, applications, offers and reports. |
| 12 | External examiner / reviewer | Restricted Reviewer Workspace | Access only assigned examination or accreditation material for an approved period and purpose. |

### 3.1 Workspace rules

- Use shared workspace shells and consistent page patterns.
- A role does not automatically grant access to all functions in its workspace.
- Navigation visibility is based on effective permissions, but the API independently enforces authorization.
- Parent/guardian access is separate from student access and requires a verified relationship and explicit entitlements.
- External reviewers receive narrowly scoped, time-bound access and must not see unrelated institutional records.
- If a user has multiple roles, show the combined authorized capabilities in a clear and non-duplicative way.

## 4. Global information architecture and navigation

### 4.1 Common navigation hierarchy

The conceptual navigation hierarchy is:

**Workspace → Category → Task/List → Record/Detail → Action/History**

The exact visual control differs by device:
- Web: persistent or collapsible sidebar, workspace header, breadcrumbs and page-level navigation.
- Mobile: compact app shell, dashboard/primary destinations, category landing pages and focused detail/action screens.

The mobile experience should be inspired by the supplied school ERP references: simple category cards or lists, recognizable labels, concise task flows and a small number of primary destinations. The design must be adapted to higher-education workflows rather than copied literally.

### 4.2 Global navigation behavior

- Show only modules and actions that are enabled for the institution and authorized for the user.
- Group related tasks under meaningful categories.
- Keep top-level navigation concise; avoid exposing every endpoint or CRUD screen as a top-level item.
- Use consistent icons for the same concepts.
- Display notification or pending counts only when they communicate actionable information.
- Preserve current workspace and context when navigating between related tasks.
- Provide breadcrumbs or clear back navigation on deep pages.
- Deep links must open only after authentication and authorization checks.
- Empty categories should not appear as dead ends.
- A menu item should not be displayed until a usable route, authorization and meaningful loading/empty/error state exist.
- Do not use menu visibility as a substitute for backend access control.

### 4.3 Web navigation pattern

The Web application should use:
1. A workspace-aware application shell.
2. A sidebar with expandable domain categories.
3. A header containing page title/context, institution identity where appropriate, notifications and user menu.
4. Breadcrumbs for nested administration pages.
5. Page-level tabs only where they represent closely related views of the same entity or workflow.
6. A consistent content area with responsive tables, filters, forms, summaries and actions.

### 4.4 Mobile navigation pattern

The Mobile application should use:
1. An authenticated app shell with institution/user context.
2. A role-aware home/dashboard.
3. A limited number of primary destinations appropriate to the persona.
4. Category screens for related tasks.
5. Focused detail and action screens.
6. Predictable back navigation and deep-link handling.
7. Bottom navigation only for stable, frequently used primary destinations; do not overload it with every module.
8. A profile/settings destination for account, privacy and session controls.

The exact primary destinations may differ between student, parent and staff personas. Do not force a universal bottom bar on every persona.

## 5. Student Portal design

The Student Portal is a high-priority self-service workspace. It should present the student's most important information and pending tasks without requiring the student to understand the ERP's internal module structure.

### 5.1 Student home/dashboard

The dashboard may include:
- Student identity and programme/session summary.
- Important announcements and notifications.
- Today's timetable or next class.
- Attendance summary and alerts.
- Upcoming examination events.
- Outstanding fee amount and due-date alert.
- Pending student service requests.
- Quick actions based on enabled features and permissions.

Dashboard cards must show current, authoritative data and link to the relevant detail screen. Avoid showing a financial or academic figure without a clear period, status or source context.

### 5.2 Student category and sub-option catalogue

| # | Category | Candidate sub-options | Design notes |
|---:|---|---|---|
| 1 | Home | Dashboard, announcements, pending actions | Personalized summary and quick actions. |
| 2 | Academics | My programme, registered courses/subjects, timetable, academic calendar, curriculum/syllabus, course structure | Show current academic session consistently. |
| 3 | Attendance | Attendance overview, subject-wise attendance, daily/period details, attendance alerts, approved leave requests | Distinguish conducted, attended and percentage values. |
| 4 | Examination | Exam schedule, exam form/status, hall ticket, seating information where available, results, grade history, revaluation, supplementary/summer examination information | Show only published or student-visible information. |
| 5 | Finance | Fee dues and outstanding balance, fee statement, fee-head breakup, pay fees, online payment history, offline payment history, receipts, adjustment request/status | The same balance and fee-head breakdown must be shown in student and admin views. |
| 6 | Communication | Notifications, announcements, messages, institutional circulars | Provide read/unread and relevant action states. |
| 7 | Student Services | Certificates, document requests, bonafide/other approved services, mentoring, grievance/help requests, campus services | Availability depends on institution policy and implementation. |
| 8 | Training & Placement | Training calendar, placement drives, eligible opportunities, applications, interview schedule, offers and placement status | Show only where enabled and the student is eligible. |
| 9 | Profile & Settings | Personal details, contact details, profile documents, password, MFA/security, active sessions, privacy preferences | Sensitive changes require verification where applicable. |

### 5.3 Student finance experience

The Finance area must make the student's liability understandable.

A fee statement should show, for each fee head and academic session:
- Fee head name.
- Original or assessed amount.
- Approved concession/adjustment/credit, where applicable.
- Revised payable amount.
- Amount paid/allocated.
- Outstanding amount.
- Due date and status.

The core presentation rule is:

**Outstanding amount is not the paid amount.**

The interface must use the authoritative backend calculation. Student Fees & Payments and the institution's Student Ledger must show the same fee-head breakdown, session identity, status and totals. A partially paid fee must show the remaining balance; a fully paid fee must show zero outstanding. The UI must not manufacture a zero balance because a field is absent or use the paid amount as a fallback for outstanding.

For partial payment:
- Show payment history in a clear table/list.
- Show remaining balance and its fee-head breakdown.
- Offer a balance-payment action when policy and payment status permit.
- Preserve previous receipts and payment references.
- Prevent duplicate payment attempts and explain pending gateway status.

### 5.4 Student service requests

Requests should use a consistent lifecycle:
- Draft, if supported.
- Submitted.
- Under review.
- Returned for clarification.
- Approved or rejected.
- Fulfilled/closed.

Show request number, date, category, status, next action and history. Provide a clear reason when a request is returned or rejected, subject to policy.

## 6. Parent/Guardian Portal design

The Parent/Guardian Portal is a distinct, restricted experience. It must not simply mirror the student's account.

Potential categories:

| # | Category | Candidate sub-options | Access considerations |
|---:|---|---|---|
| 1 | Home | Linked student summary, alerts, pending actions | Show only students with verified active relationships. |
| 2 | Payment Info | Fee statement, outstanding dues, online payment history, offline payment history, receipts, admission fee receipts where relevant | Payment authority and payer identity must be clear. |
| 3 | Academics | Timetable, programme/session, approved academic summary | Apply institution-approved disclosure policy. |
| 4 | Attendance & Leave | Attendance summary, absence notifications, leave requests/status | Do not disclose unrelated student information. |
| 5 | Examination | Exam schedule, hall ticket where permitted, published results, notices | Respect result publication and student privacy rules. |
| 6 | Communication | Notifications, announcements, messages | Separate guardian notification preferences. |
| 7 | Transportation | Route, pickup/drop details, transport notices | Only if transport module is enabled and relationship is authorized. |
| 8 | Student Information | Approved profile and contact information | Minimize sensitive personal data. |
| 9 | Health Record | Only explicitly approved information | Requires legal basis, consent and institution policy; disabled by default unless approved. |
| 10 | eWallet | Balance, transactions and configuration | Only if institution enables this capability and payment authority is defined. |
| 11 | Services | Certificates, requests and downloads where guardian action is permitted | Permission and workflow-specific controls. |
| 12 | Profile & Settings | Guardian profile, linked-student management, security and preferences | Relationship verification and revocation must be supported. |

### 6.1 Relationship and consent experience

- Relationship must be verified before data is shown.
- A guardian may have access to one or more linked students only where explicitly approved.
- Each category and action has its own entitlement.
- Relationship changes, consent withdrawal and access revocation must take effect promptly.
- Guardian access must be logged and reviewable.
- Do not assume that a parent may pay, request refunds, change student data or submit leave requests merely because the parent can view a fee statement.

## 7. Institution Administration and staff workspace design

Admin interfaces support complex operational tasks and may use denser layouts than student-facing screens. They must nevertheless remain consistent, accessible and predictable.

### 7.1 Institution Administration

Potential categories:
- Institution Profile and Configuration.
- Organization Units.
- Users, Roles and Permissions.
- Academic Setup.
- Module Configuration.
- Workflow and Approval Configuration.
- Notifications and Templates.
- Reports and Audit.
- Integration Settings.

Show administrative functions only to authorized users. Sensitive settings should explain their impact and record changes in audit history.

### 7.2 Academic Staff

Potential categories:
- My Dashboard.
- My Timetable and Workload.
- Classes and Sections.
- Attendance.
- Courses and Subjects.
- Marks and Assessment, where authorized.
- Mentoring / GFM / TG.
- Student Support.
- Announcements and Tasks.

Staff should see their assigned classes, courses, students and responsibilities without being exposed to institution-wide records unnecessarily.

## 8. Major functional journeys

### 8.1 Applicant journey

1. Open the institution-branded public admissions page.
2. Register an applicant account.
3. Verify email and activate the account.
4. Sign in to the Applicant Portal.
5. Complete personal and contact details.
6. Upload required documents.
7. Where enabled, use OCR/AI to suggest extracted details from marksheets and certificates.
8. Review and confirm extracted values; correct errors manually.
9. Complete qualification details and qualifying subjects.
10. Select the programme and complete the application.
11. Review a validation summary and declaration.
12. Submit the application.
13. Receive confirmation and track status.
14. Respond to clarification/document requests where permitted.
15. View merit, counselling, offer and admission status when published and authorized.

**Design requirements:** Show completion progress, missing requirements, file upload status, field-level validation, save/resume behavior and a clear final submission confirmation. Never imply that AI-extracted values are verified until the applicant or authorized reviewer confirms them.

### 8.2 Institutional admissions journey

1. Configure admission intake, programmes, seats and eligibility.
2. Configure qualifying routes and subject rules.
3. Receive applications.
4. Verify documents and applicant information.
5. Review eligibility and exceptions.
6. Calculate merit using approved, versioned institutional rules.
7. Reconcile imported data and resolve errors.
8. Approve merit list.
9. Publish merit list and communicate outcomes.
10. Manage counselling, quotas, waitlists and seat allocation as applicable.
11. Issue offers and record acceptance.
12. Collect admission fee and complete enrolment/student conversion.

The interface must distinguish draft, calculated, under review, approved and published merit lists. Published lists must show version and publication context.

### 8.3 Fee assessment and payment journey

1. Finance configures fee heads and applicable fee structures.
2. Student fee assessment is generated for the correct programme/session.
3. Approved concessions/adjustments are applied with audit history.
4. Student sees fee-head-wise payable and outstanding breakdown.
5. Student selects eligible dues for payment.
6. Payment is initiated through an approved channel.
7. Confirmed payment is allocated and recorded.
8. Receipt is generated and made available.
9. Student and admin ledgers show the same updated balance.
10. Failed/pending payments are clearly identified and reconciled.

### 8.4 Fee adjustment and refund journey

Use a common, understandable request concept for student-initiated fee changes where appropriate, such as **Fee Adjustment / Refund Request**.

- Student selects request type, relevant fee/payment and amount.
- Student provides a reason from an institution-configured list and supporting details/documents where required.
- The request is submitted and tracked.
- Authorized finance staff review, return, approve or reject it.
- An approved refund is executed through the permitted payment process and recorded against the original payment.
- The student can view the decision, refund reference and receipt/confirmation.
- A request does not itself alter the ledger; only an approved and posted adjustment/refund does.

Avoid presenting an unexplained “Request Refund” action in a receipt list if the intended process is a general student request workflow. Receipt history should primarily support viewing and printing receipts.

### 8.5 Examination and result journey

1. Configure examination type, academic session, programme and assessment components.
2. Configure question paper templates and examination schedules.
3. Assign exam duty and internal/external practical or project-viva examiners where applicable.
4. Capture attendance and marks by authorized staff.
5. Apply configured grading, passing and promotion rules.
6. Support mid-term, re-mid-term, end-semester, re-end-semester and summer-term workflows as approved.
7. Validate, moderate and approve results.
8. Publish results.
9. Allow student access to published results and applicable revaluation/supplementary workflows.
10. Generate marksheets/certificates with approved verification features where implemented.

Rules such as fully promoted, promoted with backlog, year down, mid-term passing thresholds and grade-down rules must be institution-configurable, versioned and approved. Do not present illustrative thresholds as universal policy.

### 8.6 Mentoring and student support journey

- Assign GFM, TG and/or academic mentor according to institution policy.
- Show assigned students and workload to authorized staff.
- Record meetings, interactions, progress and follow-up actions.
- Restrict sensitive notes to authorized roles.
- Provide student-facing appointment/request options where enabled.
- Track unresolved support actions without exposing confidential notes.

### 8.7 Training and placement journey

- Maintain employer and recruiter profiles.
- Publish training programmes and placement drives.
- Configure eligibility and application windows.
- Allow eligible students to apply.
- Manage screening, interviews, offers and acceptance.
- Track internships, training participation and placement outcomes.
- Provide dashboards and exports with institution-scoped access.

### 8.8 Accreditation & IQAC journey

- Select accreditation framework and version.
- Configure criteria, key indicators, metrics, owners and reporting period.
- Map metrics to authoritative ERP data.
- Request departmental data and narratives.
- Collect evidence in a controlled vault.
- Review evidence and resolve gaps.
- Generate readiness views, SSR/AQAR and applicable reports.
- Review, approve and submit.
- Retain evidence provenance, versions, decisions and submission history.

Frameworks such as NAAC, NBA, NIRF and AISHE must be version-aware. Official criteria, formulas, deadlines and templates must be confirmed against current official publications. A readiness indicator must not be represented as an official accreditation score.

## 9. Finance and academic data presentation standards

### 9.1 Finance terminology

| Term | Meaning in the interface |
|---|---|
| Assessed amount | Amount originally assessed for the student/fee head. |
| Approved adjustment/credit | Authorized reduction or credit applied to the assessment. |
| Revised payable | Amount due after approved adjustments. |
| Paid/allocated | Payment amount allocated to the fee head. |
| Outstanding | Remaining amount payable after allocation and valid credits. |
| Receipt | Evidence of a recorded payment; not itself a refund request. |
| Refund request | A request for review; not a completed refund. |
| Refund posted | An approved refund recorded against the original payment/ledger. |

Never label a paid amount as an outstanding amount. Use one canonical balance source across student and admin views.

### 9.2 Academic terminology and labels

- Use a consistent academic session display, e.g. `2026–27`, unless the full official session name is required in a detail view.
- If a full name is shown, use the same convention consistently across Web and Mobile.
- Clearly distinguish programme, course, subject, section, batch and semester/term.
- Distinguish exam schedule, exam attendance, marks, grades and published results.
- Use institution-configured status and grading rules.

### 9.3 Dates, time and numbers

- Use institution-configured locale and timezone.
- Use a consistent date format across a workflow.
- Display currency with the correct currency symbol and locale formatting.
- Use fixed decimal precision for monetary values.
- Avoid rounding inconsistencies between summary cards, tables and receipts.
- Show the reporting period/session for aggregated academic and financial figures.

## 10. Forms, tables and interaction patterns

### 10.1 Forms

- Group related fields into meaningful sections.
- Mark required fields and explain conditional requirements.
- Use field-level validation and a concise form-level summary for long forms.
- Preserve entered data after recoverable errors.
- Use sensible defaults only when safe and explainable.
- Provide help text for complex academic/financial fields.
- Use appropriate input types, masks and constraints.
- Prevent duplicate submissions during processing.
- For long workflows, show save/resume and completion progress where supported.
- For bulk upload, show template download, accepted formats, size limits, validation results and row-level error download.

### 10.2 Tables and lists

- Use clear column headings and consistent alignment.
- Align monetary amounts and numeric measures consistently.
- Provide search, filters, sorting and pagination where useful.
- Keep row actions discoverable but avoid overcrowding.
- Provide responsive behavior: horizontal scroll, condensed columns or alternate cards where appropriate.
- Preserve context when opening a record.
- Distinguish no records, no matching results, loading and failed retrieval.
- Provide export only where authorized and audit sensitive exports.

### 10.3 Dialogs and confirmations

Use dialogs for focused, short decisions such as:
- Confirming a consequential action.
- Capturing a small amount of additional information.
- Selecting a reason and amount for a refund/adjustment request.
- Confirming irreversible or high-impact changes.

Long multi-step workflows should use a dedicated page or guided flow rather than an oversized dialog. Dialogs must have clear titles, labels, cancel/confirm actions, focus management and keyboard support.

### 10.4 Status and feedback

Every workflow should provide:
- Current status.
- Last updated/ submitted date where relevant.
- Responsible actor or next step where appropriate.
- Clear success, warning and error feedback.
- A history/audit view for consequential actions.
- Retry or recovery guidance for recoverable failures.

Do not rely on color alone to communicate status.

## 11. Visual design system

### 11.1 Design language

OolaEdNerve should use a clean, professional, institution-friendly visual language. The interface should feel calm and dependable rather than decorative or overly dense.

Recorded preferences:
- Rectangular buttons with slight corner rounding.
- Neutral or transparent backgrounds for standard actions.
- Visible borders and clear focus states.
- Consistent spacing, typography and alignment.
- Use color primarily to communicate hierarchy, state and emphasis.

### 11.2 Design tokens

Maintain centralized tokens for:
- Brand and semantic colors.
- Text and background colors.
- Borders, dividers and focus rings.
- Typography scale, weights and line heights.
- Spacing scale.
- Border radius.
- Elevation/shadows.
- Breakpoints and responsive layout.
- Component dimensions and interaction states.

Do not hard-code arbitrary colors or spacing repeatedly in individual pages. Theme variants must preserve contrast and semantic meaning.

### 11.3 Component strategy

Use shared components for common patterns:
- Application shell, sidebar, header and breadcrumbs.
- Buttons, links, icon buttons and menus.
- Form fields, inputs, selects, checkboxes and date controls.
- Cards, tabs, badges and status indicators.
- Tables, pagination, filters and search.
- Dialogs, drawers, tooltips and notifications.
- Empty, loading, error and access-denied states.

Specialized domain components may be used for fee breakdowns, mark entry, result grids, merit reconciliation, accreditation evidence and other complex tasks.

### 11.4 Existing web design-system audit observations

The supplied audit snapshot recorded:
- 217 shared Button usages and 179 native button usages.
- 288 FormField usages and 187 shared Input usages.
- 120 native select usages.
- 23 DataTable usages and 42 native table usages.

These are inventory counts, not defect counts. Native HTML controls and semantic tables are acceptable where they provide better accessibility, browser behavior or specialized functionality. The goal is consistency and maintainability, not mechanical replacement.

Design-system adoption should prioritize:
1. New screens and new workflows.
2. High-traffic student and staff journeys.
3. Forms with inconsistent labels/errors.
4. Repeated interaction patterns with visual or accessibility defects.
5. Legacy controls only when there is a measurable benefit to refactoring.

### 11.5 Responsive behavior

Test at minimum:
- Small mobile: 320px and 375px.
- Large mobile: 414px.
- Tablet: 768px and 1024px.
- Desktop: 1280px and 1440px or wider.

Avoid horizontal page overflow. Wide data tables may scroll within their own region. Buttons and long labels must wrap or adapt without overlapping. Keep primary actions visible and reachable.

### 11.6 Progressive Web App experience

The PWA is the installable mobile-capable experience of the existing React + Vite Web application. It must feel application-like when installed while preserving the complete desktop web experience. Installation is optional; users must be able to complete supported workflows in a normal browser without installing the PWA.

**Install and launch**
- Use OolaEdNerve branding consistently across browser tab, install prompt, Home Screen icon, splash/launch background and standalone window.
- Provide a contextual install explanation and install action only when the browser exposes a valid install opportunity. Do not repeatedly interrupt users or imply that installation is mandatory.
- Support standalone navigation, safe-area insets, status-bar/theme colors and correct start URL. Deep links must route to the intended page and then re-check authentication and resource authorization.
- Provide a helpful fallback when installation is unavailable, especially on iOS/iPadOS where the user may need to use the browser's Add to Home Screen action.

**Mobile interaction and responsive adaptation**
- Adapt navigation to a compact, role-aware mobile shell (for example, bottom navigation for a small set of frequent destinations plus an accessible menu for the remaining permitted modules). Do not expose more than the user's effective permissions or delivered features.
- Preserve the existing desktop navigation and information density at larger breakpoints. Do not simply scale desktop tables or sidebars down.
- Use single-column forms where practical, appropriate input modes, clear field labels, sticky primary actions only where they do not obscure content, and adequate touch targets.
- Respect device safe areas, virtual keyboard behavior, orientation changes, text zoom and browser viewport changes.
- Present camera and file-picker actions as optional alternatives to standard file selection. Explain permissions at the point of need and provide manual upload fallback.

**Connectivity and offline communication**
- Show an understandable connection state when it affects task completion. Distinguish online, offline, syncing, pending, stale and failed states using text/icon plus color.
- Mark cached content with its last-updated time and explain that it may be stale. Do not display cached sensitive records as if they were live.
- Clearly distinguish locally queued work from server-confirmed work. Show operation status, retry and discard options; never show a success receipt or final submission state before the API confirms it.
- Default to read-only offline access for explicitly approved low-risk content. High-impact transactions and approvals require online confirmation unless an approved workflow-specific design states otherwise.

**Notifications and trust**
- Ask for notification permission only after explaining the benefit and obtaining an explicit user action. Offer in-app notification preferences and a clear opt-out.
- Notification text must be privacy-safe on lock screens and shared devices. Opening a notification must authenticate and authorize again.
- Avoid deceptive install prompts, hidden background collection, unnecessary location access and unexpected camera/microphone use.

**Platform differences**
- Test Android Chrome/installed PWA and iOS/iPadOS Home Screen installation separately. Communicate browser-specific limitations without presenting them as product defects or promising native-app parity.
- Maintain a browser support matrix and graceful fallbacks for unsupported install, push, background sync, camera and storage features.

## 12. Accessibility and inclusive design

Target WCAG 2.2 AA as the design objective, subject to verification and applicable institutional requirements.

- Use semantic headings, landmarks, labels and controls.
- Ensure keyboard access and visible focus.
- Maintain sufficient text and non-text contrast.
- Do not use color as the only status indicator.
- Provide accessible names for icon-only controls.
- Associate validation messages with fields.
- Announce dynamic status changes appropriately.
- Manage dialog focus and return focus to the invoking control.
- Support zoom and text scaling without loss of content or functionality.
- Use touch targets appropriate for mobile.
- Provide captions/transcripts for relevant media.
- Test with keyboard navigation and representative screen readers.

## 13. AI-assisted experience design

AI capabilities may assist with:
- Applicant document OCR and extraction.
- Document classification and metadata suggestions.
- Data quality and anomaly identification.
- Accreditation evidence discovery and classification.
- Report and narrative drafting.
- Search and help assistance.

AI experience requirements:
1. Clearly label AI-generated or AI-suggested content.
2. Show source document or source record where possible.
3. Preserve extraction confidence and field provenance where available.
4. Allow authorized users to review, correct, accept or reject suggestions.
5. Never silently overwrite verified records.
6. Never make final admissions, merit, grading, financial, disciplinary or accreditation decisions.
7. Provide manual fallback when AI is unavailable.
8. Explain uncertainty and avoid presenting suggestions as verified facts.
9. Do not expose sensitive data to unapproved AI providers.
10. Record consequential acceptance or override actions where required.

## 14. Web and Mobile consistency

| Design area | Web expectation | Mobile expectation | Shared rule |
|---|---|---|---|
| Terminology | Full labels and richer context | Concise labels where space is limited | Same business meaning and status vocabulary |
| Navigation | Sidebar, header, breadcrumbs | App shell, primary destinations, category screens | Same conceptual information architecture |
| Forms | Multi-column where appropriate | Single-column, touch-friendly | Same validation and business rules |
| Tables | Dense tables with filters and pagination | Focused lists/cards or responsive table | Same values, ordering and status meaning |
| Notifications | Header/notification center | Push plus in-app inbox | Notification does not grant access |
| Documents | Upload, preview and download | Camera/file picker where supported | Same file policy and authorization |
| Payments | Detailed statement and payment flow | Simplified payment flow | Same authoritative balance and payment state |
| Security | Web session and MFA controls | Secure device storage and session controls | Same account and authorization policy |
| Offline behavior | Clear connectivity/error handling | Approved read-only cache where supported | No unauthorized or unsafe offline mutation |

A feature is not considered cross-platform complete merely because a page exists in both clients. Each client must support the required workflow, permissions, validation, error handling and acceptance criteria for its device context. PWA acceptance is assessed separately from responsive browser rendering and separately from native Expo acceptance; a responsive page alone does not establish installability, safe offline behavior or service-worker correctness.

## 15. Content, terminology and localization

- Use plain language and action-oriented labels.
- Avoid internal database or programming terminology in user-facing screens.
- Use consistent names for modules, categories, records and actions.
- Provide helpful empty-state text with a next step where possible.
- Avoid ambiguous labels such as “Process” or “Manage” when a more specific action is available.
- Support institution branding without compromising readability or accessibility.
- Design for future localization; avoid embedding user-facing text in code where localization is expected.
- Keep academic and regulatory terminology configurable where institutions use different terms.

## 16. Error prevention, privacy and trust

- Collect only information needed for the workflow.
- Do not show sensitive personal, financial or academic information in notifications or dashboard previews unless approved.
- Mask or restrict sensitive identifiers where appropriate.
- Confirm high-impact actions and explain consequences.
- Make the difference between request, approval and completed transaction explicit.
- Do not expose internal review notes to applicants, students or guardians unless explicitly approved.
- Show access-denied states without revealing whether another tenant's record exists.
- Provide clear session-expiry and reauthentication behavior.
- Use safe defaults for public tracking, file sharing and guardian access.

Detailed technical controls are defined in `security.md`.

## 17. Design validation and usability testing

### 17.1 Validation methods

- Stakeholder walkthroughs with representative institution users.
- Task-based usability sessions with applicants and students.
- Responsive checks on representative browsers and devices.
- Accessibility review and keyboard-only testing.
- Design-system consistency review.
- Cross-role comparison of shared business facts.
- Error-state and recovery testing.
- UAT against institution-approved policy and data.

### 17.2 Priority journeys for usability validation

1. Applicant registration, verification and application submission.
2. Applicant document upload and correction of extracted details.
3. Admissions application review and merit publication.
4. Student view of outstanding fee breakup and partial/balance payment.
5. Finance officer student ledger and receipt workflow.
6. Student refund/fee-adjustment request and finance approval.
7. Student attendance and timetable.
8. Examination schedule, hall ticket and published results.
9. Faculty attendance and marks entry.
10. Parent/guardian linked-student access and payment information.
11. IQAC evidence upload, review and metric traceability.
12. Mobile notifications and deep-link access.

### 17.3 Acceptance checklist

A screen or workflow is ready for acceptance when:
- [ ] Persona and user goal are identified.
- [ ] Navigation location and entry points are clear.
- [ ] Permission and institution-scope behavior are defined.
- [ ] Labels and terminology are consistent.
- [ ] Loading, empty, error, success and access-denied states exist.
- [ ] Validation and recovery behavior are defined.
- [ ] High-impact actions have confirmation and audit/history behavior.
- [ ] Responsive layouts work at required viewport sizes.
- [ ] Keyboard and assistive-technology behavior is usable.
- [ ] Web and Mobile business meaning is consistent.
- [ ] The UI uses authoritative API data for consequential values.
- [ ] Relevant automated tests and UAT scenarios pass.

## 18. Relationship to modular monolith and future microservices

This is a product and experience design document, not a technical architecture specification. The product is initially delivered as a modular monolith, with future microservices considered only where domain needs justify them.

The user experience should remain coherent if a domain is later deployed independently:
- Keep terminology and user journeys domain-oriented.
- Avoid exposing deployment boundaries to end users.
- Use stable domain concepts and workflow states.
- Make cross-domain transitions understandable, e.g. admission to enrolment or fee payment to receipt.
- Ensure each domain has clear user-facing ownership for its tasks.
- Preserve consistent navigation, design tokens and accessibility across services and clients.

Possible future service-aligned domains include Academic, Admissions, Student Records, Finance, Examination, Attendance, Mentoring, Training & Placement, Accreditation & IQAC, Communication and Reporting. These are product domains and potential future service boundaries, not a requirement to create separate applications now.

## 19. Governance and maintenance

1. Product Owner approves major changes to personas, workflows and navigation.
2. Institution-specific policy changes must be confirmed by the institution and documented.
3. Update `product-checklist.md` when features or acceptance scope change.
4. Update `architecture.md` when technical boundaries, integrations or deployment decisions change.
5. Update `security.md` when privacy, authorization or security behavior changes.
6. Update test documents when new journeys, controls or acceptance tests are introduced.
7. Mark proposed, planned, in-progress, implemented and verified capabilities distinctly.
8. Do not mark a feature complete based solely on a UI screen; verify end-to-end behavior.
9. Maintain a change log for significant design revisions.

## Appendix A — Key design decisions

| ID | Decision | Status |
|---|---|---|
| DES-001 | One coherent product with persona-specific workspaces | Accepted |
| DES-002 | Shared conceptual navigation across Web and Mobile, adapted to device | Accepted |
| DES-003 | Student Portal uses simple task-oriented categories and meaningful sub-options | Accepted |
| DES-004 | Parent/Guardian Portal is separate and relationship/consent controlled | Proposed; policy and implementation approval required |
| DES-005 | Student and admin finance views share the same authoritative outstanding balance and fee-head breakdown | Accepted |
| DES-006 | Student refund/fee adjustment is a tracked request workflow; receipt history focuses on receipt viewing/printing | Accepted as product direction |
| DES-007 | AI extraction is advisory and reviewable | Accepted |
| DES-008 | Accreditation frameworks and metrics are versioned and validated against official sources | Accepted |
| DES-009 | Design system is reused pragmatically; native controls remain acceptable where justified | Accepted |

## Appendix B — Glossary

| Term | Meaning |
|---|---|
| Workspace | A role/persona-oriented area of the product. |
| Category | A group of related tasks within a workspace. |
| Task | A user action or workflow entry point. |
| Fee assessment | The amount assessed as payable for a student and applicable fee period. |
| Outstanding balance | The remaining payable amount after valid allocations and credits. |
| Fee adjustment | An approved change to a fee assessment or payable amount. |
| Refund request | A request to review return of an eligible payment; not itself a completed refund. |
| Merit publication | Formal release of an approved merit list to authorized audiences. |
| Evidence vault | Controlled repository for accreditation and other institution-approved evidence. |
| IQAC | Internal Quality Assurance Cell. |
| GFM / TG | Guardian Faculty Member / Teacher Guardian, subject to institutional terminology. |
| AI suggestion | Machine-generated candidate content that requires appropriate human review. |
