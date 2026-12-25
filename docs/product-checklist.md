# OolaEdNerve — Product Scope, Module and Feature Checklist

**Document type:** Canonical product requirements and delivery-status register  
**Product:** OolaEdNerve — AI-ready Higher Education ERP  
**Owner:** Oola Systems  
**Status baseline:** 25 December 2026  
**Scope:** Web application, Mobile application and the EdNerve API platform, including user-facing workflows, backend capabilities, integrations and planned institutional extensions.

---

## 1. Purpose and authority

This document is the product-level source of truth for the functional scope of OolaEdNerve. It consolidates the supplied product checklist, tabular development checklist, architecture, design, security, planning, README, quality/operations and testing-audit material into one structured register.

It is intended to:
- define the complete product scope for the Web and Mobile applications;
- provide a feature-by-feature implementation and verification register;
- preserve implemented, partially implemented, planned and explicitly deferred capabilities;
- guide navigation, product design, API development, testing and release planning;
- prevent features from being considered complete merely because a page, route, migration or test exists.

The API is included as a **first-class product component and separately managed deliverable**, alongside Web and Mobile. It is not a separate end-user workspace: it is the institution-scoped application platform that exposes the business capabilities, contracts, workflows, integrations and security controls consumed by Web, Mobile and approved external systems. API functionality, operability and release readiness are therefore tracked in Part D, while detailed architecture and test cases remain in `architecture.md`, `security.md` and `api-unit-test.md`.

### 1.1 Status legend

| Status | Meaning |
|---|---|
| 100% [L] | Reported implemented and locally verified; production deployment/UAT may still be open. |
| 90–99% [L]/[~] | Main capability exists; identified edge cases, workflow or UAT remain. |
| 50–89% [~] | Partially delivered or important integration/verification remains. |
| 1–49% [~] | Foundation or limited capability exists; substantial work remains. |
| 0% [ ] | Not implemented or no reliable implementation evidence. |
| 0% [D] | Explicitly deferred from current delivery scope. |
| [P] | Production verified with recorded evidence. Use only when current production evidence exists. |
| [?] | Current repository/runtime status must be inspected before making a claim. |

**Percentages are indicative feature-delivery estimates, not audited measurements.** They must not be averaged to claim overall product completion. A local test pass does not prove production deployment. Status must be updated with commit, test run, environment and UAT evidence.

### 1.2 Definition of done

A feature may be marked complete only when all applicable criteria are satisfied:

1. User journey and acceptance criteria are documented.
2. Web and/or mobile UI supports loading, empty, validation, success, failure and permission-denied states.
3. API validation, authorization, tenant isolation and business rules are enforced server-side.
4. Data persistence, transactionality, audit and notifications are correct where applicable.
5. Automated tests cover normal, boundary, failure and unauthorized cases.
6. UI is responsive, accessible and consistent with the design system.
7. Cross-module effects and reporting are reconciled.
8. Production deployment and institution UAT are separately evidenced before `[P]` is assigned.

---

# PART A — WEB APPLICATION

The Web application is the primary institution administration and staff workspace, as well as the initial student/applicant self-service delivery surface. Navigation is role- and permission-driven. Modules below define product capability; they do not imply every user sees every module.

## 2. Web application — Platform and institution administration

| # | Name | Description | Status (%) | Remark |
|---:|---|---|---:|---|
| 1 | Platform dashboard | Cross-institution operational overview for authorised Oola platform users. | 95% [L] | Core dashboard reported implemented; production parity and operational data need verification. |
| 2 | Institution directory | Search, view and manage institution records. | 95% [L] | Core directory and institution profile reported implemented. |
| 3 | Institution onboarding | Provision a university/college with initial configuration and administrator. | 90% [~] | Verify complete transactional onboarding, retry and rollback behaviour. |
| 4 | Institution profile | Manage institution identity, address, contacts, branding and official details. | 95% [L] | Core profile management present. |
| 5 | Institution settings | Configure academic, financial, admission and operational defaults. | 90% [~] | Verify each setting's consumer and validation. |
| 6 | Organisation hierarchy | Manage faculties, schools, departments, offices and other divisions. | 100% [L] | Core hierarchy implemented; organisation units remain within one institution. |
| 7 | Institution user lifecycle | Create, invite/activate, edit, deactivate and manage institution users. | 95% [L] | Verify invitation and account lifecycle in production. |
| 8 | Role catalogue | Maintain institution role definitions and descriptions. | 95% [L] | Existing RBAC catalogue must remain authoritative. |
| 9 | Role assignment | Assign roles and applicable organisation-unit scope to users. | 95% [L] | Confirm least privilege and effective-permission refresh. |
| 10 | Permission administration | Review effective permissions and authorised role capabilities. | 90% [~] | Complete route-to-permission audit and negative tests. |
| 11 | System health dashboard | Display service/database/queue and application health where available. | 80% [~] | Confirm actual monitored signals and avoid displaying fabricated health values. |
| 12 | Audit log viewer | Search and inspect authorised institution/platform audit events. | 90% [~] | Verify event completeness, filters, actor attribution and access scope. |
| 13 | Institution operational reports | Show institution-level operational summaries. | 50% [~] | Shared MIS/report registry remains a broader gap. |

## 3. Web application — Security and access

| # | Name | Description | Status (%) | Remark |
|---:|---|---|---:|---|
| 1 | Account security workspace | Central page for MFA, sessions, alerts and security activity. | 85% [L] | Reported UI/API and frontend tests; production UAT remains. |
| 2 | TOTP MFA enrolment | Enrol an authenticator and confirm setup. | 90% [L] | Server-side enrolment and confirmation reported implemented. |
| 3 | MFA recovery codes | Generate, regenerate and use one-time recovery codes. | 90% [L] | Verify secure display, one-time use and recovery audit. |
| 4 | MFA disable/reset | Allow authorised disable/reset with appropriate verification. | 85% [L] | Confirm recovery and administrator-assisted flows. |
| 5 | Privileged-action MFA | Require step-up MFA for configured high-impact operations. | 90% [L] | `mfa.privileged` enforcement and tests reported; audit all sensitive routes. |
| 6 | Active session listing | Show current and other active device sessions. | 90% [L] | Device metadata and current-session indication reported. |
| 7 | Session revocation | Revoke one or multiple active sessions. | 90% [L] | Audit and token revocation tests reported. |
| 8 | Security alerts | List, acknowledge and track security alerts. | 90% [L] | Verify notification delivery and role scope. |
| 9 | Audit integrity verification | Verify hash chain/checkpoint integrity and surface failures. | 85% [L] | Tamper detection/checkpoint work reported; independent operational verification remains. |
| 10 | Access-denied and expired-session UX | Handle 401/403, expired tokens and restricted actions consistently. | 85% [~] | Verify all modules use common behaviour. |

## 4. Web application — Admissions

Admissions is a flagship product module. Public applicant journeys, authenticated applicant workspace and institution-side admissions administration must remain distinct, while sharing the same design system and API contracts.

| # | Name | Description | Status (%) | Remark |
|---:|---|---|---:|---|
| 1 | Admissions dashboard | Intake, application, review and decision overview. | 90% [L] | Core dashboard and administration surfaces reported implemented. |
| 2 | Admission intake management | Configure admission cycles, dates, application windows and status. | 100% [L] | Core workflows reported live/implemented; confirm current production configuration. |
| 3 | Programme capacity | Configure programme/seat capacity and applicable categories. | 95% [L] | Verify capacity reconciliation with final selection. |
| 4 | Eligibility rule configuration | Define programme-specific eligibility requirements. | 90% [L] | Final end-to-end UAT and institution-specific rules remain. |
| 5 | Qualifying route management | Configure qualifying routes and programme-specific subjects. | 100% [L] | CRUD, validation, tenant isolation and authorization reported tested. |
| 6 | Applicant registration | Create an applicant account with institution context. | 95% [L] | Account-based registration implemented; production email journey remains. |
| 7 | Email verification | Verify applicant email and handle expired/resent links. | 85% [~] | Production delivery and expired-link UAT remain. |
| 8 | Applicant activation/password setup | Activate account and set initial password. | 90% [L] | Verify delivery, expiry and retry. |
| 9 | Applicant password recovery | Secure password reset and recovery. | 85% [~] | Verify production email and complete page/API regression. |
| 10 | Applicant login/session | Authenticate applicant and manage session lifecycle. | 90% [L] | End-to-end browser/API UAT remains. |
| 11 | Applicant workspace | Display application progress, tasks, notices and profile. | 90% [L] | Verify ownership and all lifecycle states. |
| 12 | Applicant profile | Capture personal, contact and demographic details. | 90% [L] | Confirm validation and document-derived values are reviewable. |
| 13 | Application creation | Create an application for an available intake/programme. | 95% [L] | Complete full applicant journey regression. |
| 14 | Application draft/save | Save and resume an incomplete application. | 95% [L] | Verify persistence, concurrency and expiry behaviour. |
| 15 | Qualification details | Capture previous qualification and board/university information. | 90% [L] | Validate institution-specific qualification variants. |
| 16 | Subject-wise marks | Capture qualifying subjects and marks/grades. | 90% [L] | Validate route-specific subjects and numeric precision. |
| 17 | Document upload | Upload PDF and image documents with type/size validation. | 85% [~] | Applicant upload UI and validation exist; durable storage, metadata linkage, authenticated retrieval and cross-role access require completion and regression. |
| 18 | Document replacement | Replace a previously uploaded document while retaining correct audit/history. | 75% [~] | Replacement flow exists in part; verify persisted file versions, stale-file cleanup, audit and final-submission linkage. |
| 19 | AI/OCR extraction | Extract details from marksheets and supporting documents. | 85% [~] | Accuracy, page-level retry and fallback require representative UAT. |
| 20 | OCR review and pre-population | Present extracted DOB, marks and profile fields for applicant confirmation before saving. | 85% [~] | AI must not silently overwrite applicant-confirmed values. |
| 21 | Application validation/submission | Validate mandatory fields, documents and eligibility before final submission. | 90% [L] | End-to-end UAT remains. |
| 22 | Application tracking (public) | Read-only status lookup using application number and DOB. | 100% [L] | POST-based lookup, institution scope and minimal response reported tested; production security smoke test remains. |
| 23 | Application review queue | Filter, assign and review submitted applications. | 90% [L] | Complete role and workflow UAT. |
| 24 | Document verification | Verify, reject or request corrected applicant documents. | 90% [L] | Verify state transitions, comments and audit. |
| 25 | Application decision history | Maintain decision/status timeline with actor and reason. | 90% [L] | Verify event coverage and immutable history. |
| 26 | Eligibility assessment | Evaluate application against configured eligibility rules. | 90% [L] | Validate edge cases and overrides. |
| 27 | Merit preparation | Prepare merit data for eligible applicants. | 90% [~] | Product-owner UAT of complete calculation remains. |
| 28 | Merit calculation | Calculate scores using approved institutional rules. | 90% [~] | Verify formulas, rounding and source marks. |
| 29 | Merit import preview | Upload and preview merit data before committing. | 90% [L] | Dry-run, duplicate detection and invalid-row handling reported tested. |
| 30 | Merit import/export | Commit validated imports and export reconciliation data. | 90% [L] | Final institution UAT remains. |
| 31 | Tie-breaking rules | Apply configured tie-break priorities. | 95% [L] | Focused tests reported; confirm policy configuration in UAT. |
| 32 | Selection and waitlist | Finalise selected/waitlisted candidates against capacity. | 95% [L] | Verify reservation/category and capacity rules. |
| 33 | Merit approval | Submit and approve merit lists with separation of duties. | 90% [~] | Product-owner approval workflow verification remains. |
| 34 | Merit publication | Publish approved merit/selection results to permitted audiences. | 90% [~] | Verify publication gates and public data minimisation. |
| 35 | Counselling and offers | Manage counselling rounds, offers and candidate responses. | 50% [?] | Verify current repository implementation before estimating completion. |
| 36 | Applicant acceptance | Capture offer acceptance/decline and deadlines. | 50% [?] | Confirm current workflow and notifications. |
| 37 | Applicant-to-student enrolment | Convert accepted applicant into student identity/enrolment. | 100% [L] | Transactional, retry-safe linkage and PRN allocation reported locally verified. |
| 38 | PRN allocation | Generate institution-configured student identifiers. | 100% [L] | Mapping-dependent; missing mappings must fail safely without partial enrolment. |
| 39 | Anonymous submission retirement | Prevent legacy anonymous application creation. | 100% [L] | Retired path reported returning `ACCOUNT_REQUIRED`; verify deployed behaviour. |

## 4A. Cross-module priority — File storage, profile images and generated documents

**Priority:** P0 — complete before starting External & Visiting Faculty Management. This is a shared platform capability required by Admissions, Students, Examinations, Finance, External Examiner Management and future Visiting Faculty workflows.

**Storage policy:** use Laravel's `public` disk (`storage/app/public`, exposed through `public/storage`) only for assets explicitly approved for public delivery, such as institution logos/branding and user profile photos where institutional policy permits. Applicant identity/qualification documents, certificates, marksheets, examiner/faculty evidence and other personal or academic records must use private storage (for example `storage/app/private` or a dedicated private disk) and be delivered only through authenticated, tenant-scoped, permission-checked API endpoints or short-lived authorized downloads. Do not expose sensitive documents through a public symlink or guessable public URLs.

| # | Capability | Product acceptance requirements | Status | Remarks / next action |
|---:|---|---|---:|---|
| 1 | Institution branding assets | Upload, replace, preview and remove institution logo and approved branding assets; institution-scoped settings; display logo consistently in ERP shell, login/portal and approved generated documents. | 0% [?] | Audit current institution settings and asset fields; define logo variants, dimensions, validation and fallback branding. |
| 2 | User profile photos | Upload, crop/preview, replace and remove profile photo; store public-safe image variants; show consistently in profile, user menus and permitted staff/student views. | 0% [?] | Confirm existing profile-photo fields and upload endpoints; enforce image-only MIME/content validation, size limits and tenant ownership. |
| 3 | Applicant document persistence | Persist each application document with institution, applicant, application, document type, disk/path, MIME, size, checksum, uploader and timestamps. | 0% [?] | Audit current upload implementation; ensure file bytes and DB metadata are committed consistently and survive logout/redeployment. |
| 4 | Applicant document review and replacement | Applicant can view/replace permitted documents after login; authorised University Admin and Examination Officer can preview/download according to permissions; preserve versions, verification state, reviewer comments and audit. | 0% [?] | Define permission matrix and state transitions; replacement must not silently erase previously reviewed evidence. |
| 5 | Student document access | Reuse the same document service for converted students; student self-service access is limited to own permitted files; staff access is permission-scoped. | 0% [?] | Reconcile with existing Student Document Vault and avoid creating a second document repository. |
| 6 | Generated marksheets and certificates | Generate PDF marksheets, transcripts and certificates from approved records/templates; store immutable versioned output privately; retain issuer, issue date, template version, verification identifier and revocation/reissue history. | 0% [?] | Reuse existing certificate issuance where possible; marksheet generation and archival must link to approved result snapshots. |
| 7 | Secure preview/download | Authenticated preview/download with tenant isolation, record-level authorization, access audit, safe content disposition and expiring links where needed. | 0% [?] | No direct public URLs for private files; verify IDOR and cross-tenant negative tests. |
| 8 | Retention, cleanup and recovery | Retain superseded versions per policy; safely clean abandoned temporary uploads; define backup/restore, retention and deletion/legal-hold rules. | 0% [?] | Avoid deleting files still referenced by applications, audit history or issued credentials. |
| 9 | Storage operations and validation | Configure storage disks and symlink, production permissions, upload limits, MIME/content checks, checksum, optional malware scanning, logging and failure recovery. | 0% [?] | Verify local XAMPP and MilesWeb deployment separately; do not assume symlink or filesystem permissions are identical. |

**Delivery sequence:** (1) repository/API/database audit and document classification; (2) storage disks, path conventions and metadata/version model; (3) institution logo and profile photo; (4) applicant uploads, authenticated preview/download and replacement; (5) student vault integration; (6) generated marksheets/certificates; (7) retention, audit, migration/backfill and deployment verification.

**Definition of done:** files persist across sessions and deployments; every record is institution-scoped; private documents cannot be fetched without authentication and record-level permission; profile images and logos render in approved ERP locations; replacement/version history is auditable; generated documents are reproducible from approved source snapshots; API/Web tests cover success, invalid files, unauthorized access, IDOR, tenant isolation, replacement and storage failures; and a complete applicant-to-admission-to-student document journey passes UAT.

## 5. Web application — Academic core

| # | Name | Description | Status (%) | Remark |
|---:|---|---|---:|---|
| 1 | Academic sessions | Create, edit, activate and close academic sessions. | 100% [L] | Core workflows locally verified; production state separate. |
| 2 | Faculties/schools/departments | Manage academic hierarchy. | 100% [L] | Core hierarchy implemented. |
| 3 | Programme catalogue | Manage programmes, duration and academic attributes. | 100% [L] | Core CRUD reported verified. |
| 4 | Subject catalogue | Manage subjects, codes, credits and categories. | 100% [L] | Import/export and subject metadata reported exercised. |
| 5 | Programme-subject mapping | Map subjects to programme/semester/curriculum. | 100% [L] | Core mapping implemented; preserve existing API/data compatibility. |
| 6 | Prerequisites and components | Define subject prerequisites and components. | 100% [L] | Core capability reported verified. |
| 7 | Curriculum and syllabus | Create and manage curriculum/syllabus content. | 100% [L] | Core capability implemented. |
| 8 | Curriculum versioning | Maintain versioned curriculum changes. | 95% [L] | Verify production history and effective dates. |
| 9 | Syllabus review/approval | Submit, review, request changes and approve syllabus versions. | 90% [~] | Separation-of-duties self-approval denial verified; independent approver UAT remains. |
| 10 | Elective groups | Configure elective groups and offered subjects. | 85% [~] | Reactivation lifecycle gap was observed in production E2E; verify fix. |
| 11 | Sections and batches | Create sections/batches and manage allocations. | 90% [~] | Production E2E observed stale list after create; verify cache/refresh correction. |
| 12 | Course registration | Manage student subject/course registration. | 75% [~] | Write/auto-register journey needs end-to-end verification. |
| 13 | Academic calendar | Manage academic events and session-linked calendar. | 95% [L] | Core capability reported; production lifecycle checks remain. |
| 14 | Faculty workload | Allocate teaching load and periods. | 100% [L] | Core CRUD and status transitions reported exercised. |
| 15 | Lesson plans | Manage planned, in-progress, completed and deferred lesson plans. | 100% [L] | Empty-status validation defect fixed in repository; verify deployed build. |

## 6. Web application — Student records and lifecycle

| # | Name | Description | Status (%) | Remark |
|---:|---|---|---:|---|
| 1 | Student directory | Search/filter institution students. | 100% [L] | Core list and tenant scope reported implemented. |
| 2 | Student profile | Maintain student identity and demographic record. | 100% [L] | Core profile implemented. |
| 3 | Student enrolment | Maintain programme/session enrolment. | 100% [L] | Core enrolment lifecycle implemented. |
| 4 | Student lifecycle | Manage active, suspended, graduated and other approved states. | 100% [L] | Verify institution-specific transition rules. |
| 5 | Student 360 | Consolidated view of academic, attendance, examination and student data. | 100% [L] | Core view reported implemented. |
| 6 | Student history and audit | Inspect record changes and material student events. | 100% [L] | Scoped audit implemented/reported. |
| 7 | Student document vault | Upload, review and store student documents privately. | 100% [L] | MIME/size, review lifecycle, RBAC and cross-tenant tests reported. |
| 8 | Document download | Authorised download of private student documents. | 100% [L] | Authenticated endpoint and download audit reported. |
| 9 | Certificate issuance | Issue bonafide, transcript, transfer, migration and character certificates. | 100% [L] | PDF issuance and institution-scoped numbering reported. |
| 10 | Certificate download/revocation | Secure download and reasoned revocation. | 100% [L] | RBAC and audit reported. |
| 11 | SGPA/CGPA | Calculate credit-weighted GPA from published subject results. | 100% [L] | Tests cover weighting and supplementary latest-attempt replacement. |
| 12 | Student self-service workspace | Student-facing dashboard and self-service access to personal academic services. | 65% [~] | Existing student portal surfaces were observed; comprehensive navigation and workflow UAT remain. |
| 13 | Alumni lifecycle | Alumni profile and post-graduation services. | 0% [D] | Deferred beyond current pilot. |

## 7. Web application — Finance

Finance must use one authoritative fee ledger and allocation model. Student and administrator views must show the same fee-head/session figures, with role-appropriate detail. Outstanding must never be inferred from paid amount alone.

| # | Name | Description | Status (%) | Remark |
|---:|---|---|---:|---|
| 1 | Finance dashboard | Institution finance overview and key balances. | 90% [L] | Verify reconciliation with ledger/report sources. |
| 2 | Fee heads/categories | Define institution fee heads and categories. | 100% [L] | Core setup reported implemented. |
| 3 | Fee structures | Configure programme/session/category fee structures. | 100% [L] | Core setup and allocation reported implemented. |
| 4 | Fee allocation | Assess and assign fee obligations to students. | 100% [L] | Validate allocation idempotency and effective dates. |
| 5 | Student ledger | Show assessed, paid, adjusted and outstanding amounts. | 90% [~] | Reconcile student/admin screens against authoritative due and payment allocations. |
| 6 | Fee-head outstanding breakup | Display outstanding amount per fee head and academic session. | 90% [~] | Settlement restoration dry-run showed ₹64,000 original assessment, ₹30,000 paid and ₹34,000 outstanding; ensure applied data and both UIs reconcile. |
| 7 | Payment allocation | Allocate payments to the correct due/fee heads. | 90% [~] | Verify partial payment, overpayment, reversal and allocation order. |
| 8 | Manual payment recording | Record approved offline/manual payments. | 100% [L] | Core workflow reported implemented; reconcile ledger and receipt. |
| 9 | Receipt generation | Generate and view payment receipts. | 100% [L] | Verify numbering, cancellation and print output. |
| 10 | Razorpay integration | Create/verify orders and process webhooks for fee payments. | 90% [~] | Integration reported complete; test-mode card/UPI, duplicate, cancel, failure and reconciliation UAT remain. |
| 11 | Student fee adjustment request | Student/applicant submits adjustment request with reason and amount. | 100% [L] | Product-owner testing reported; verify latest browser flow. |
| 12 | Adjustment approval | Finance officer reviews, approves or rejects requests. | 100% [L] | MFA-gated approval and audit reported tested. |
| 13 | Lump-sum settlement | Adjust payable amount and restore fee-head dues from snapshot/original assessment. | 100% [L] | Dry-run for supplied records reconciled ₹64,000 assessed, ₹30,000 paid and ₹34,000 outstanding; apply only after reviewing every row and backup. |
| 14 | Adjustment audit/history | Record original, adjusted and revised payable, reason, approver and history. | 100% [L] | Reported product-owner tested. |
| 15 | Adjustment notifications | Notify student and officers of adjustment decisions. | 100% [P] | Production delivery reported verified; retain delivery history. |
| 16 | Refund requests | Request full or partial refunds with refundable-balance validation. | 90% [~] | API/UI foundation reported; confirm student entry point and browser UAT. |
| 17 | Refund approval/processing | Separate approval and MFA-gated refund processing. | 90% [~] | Verify gateway/manual refund reconciliation and audit. |
| 18 | Accounting chart of accounts | Maintain ledger accounts and account hierarchy. | 85% [~] | Finance Phase 1 foundation delivered; financial statements, reconciliation, journal reversal and period reopen added. Verify complete accounting rules. |
| 19 | General ledger journals | Post balanced double-entry journals with references. | 85% [~] | Verify debit/credit equality, posting, reversal and period controls. Journal reversal added. |
| 20 | Financial periods | Open/close periods and prevent invalid postings. | 85% [~] | Validate migration and period lifecycle. Period reopen added. |
| 21 | Budget management | Create budgets, revisions, allocations and variance monitoring. | 85% [~] | Phase 1 foundation; verify controls and reports. Budget revision and variance added. |
| 22 | Supplier management | Maintain supplier profiles and tax/payment details. | 60% [~] | Phase 2 foundation; migration/build/UAT confirmation required. |
| 23 | Purchase requisitions | Raise, review and approve requisitions with maker-checker. | 60% [~] | Verify permission boundaries and approval separation. |
| 24 | Purchase orders | Create and approve purchase orders. | 60% [~] | Verify vendor, line-item, tax and status rules. |
| 25 | Goods receipt (GRN) | Record full/partial receipt against purchase orders. | 60% [~] | Validate quantity variance and duplicate receipt prevention. |
| 26 | Inventory items/warehouses | Maintain stock catalogue and warehouse locations. | 60% [~] | Phase 2 foundation; verify stock model and tenant isolation. |
| 27 | Stock movements/adjustments | Record receipts, issues and approved adjustments. | 75% [~] | Negative-stock protection reported; verify valuation and audit. Stock issue, return and transfer added. |
| 28 | Inventory valuation/transfers | Value stock and support transfers/returns/issues. | 50% [~] | Advanced stock operations added; verify valuation and audit. |
| 29 | GST configuration | Configure tax codes, rates and applicability. | 60% [~] | Foundation reported; validate current statutory rules with qualified owner. GST returns added. |
| 30 | GST calculations and summaries | Calculate tax and provide transaction summaries. | 60% [~] | Validate inclusive/exclusive tax and rounding. GST returns summary added. |
| 31 | GST returns/e-invoicing/e-way bills | Support statutory returns and applicable electronic documents. | 40% [~] | GSTR-1/GSTR-2B/GSTR-3B summary added; e-invoicing/e-way bill scope requires authoritative requirements. |
| 32 | Finance reporting/reconciliation | Reconcile collections, receipts, refunds, ledgers and accounting. | 70% [~] | Reconciliation report and financial statements added. Shared report/export coverage remains. |

## 8. Web application — Timetable and attendance

| # | Name | Description | Status (%) | Remark |
|---:|---|---|---:|---|
| 1 | Timetable configuration | Configure timetable parameters and periods. | 100% [L] | Core capability reported implemented. |
| 2 | Timetable scheduling | Create and manage timetable entries. | 100% [L] | Verify conflict and holiday edge cases. |
| 3 | Faculty timetable | View staff-specific teaching schedules. | 100% [L] | Core view reported implemented. |
| 4 | Class registers | Open class/period registers. | 100% [L] | Core register capability reported. |
| 5 | Attendance marking | Record student attendance per period/session. | 100% [L] | Verify bulk marking and correction audit. |
| 6 | Attendance summaries | Summarise attendance by student/class/subject. | 100% [L] | Core reports exist; validate edge cases. |
| 7 | Examination eligibility | Apply attendance criteria to examination eligibility. | 95% [L] | Holiday-aware and institution policy verification remains. |

## 9. Web application — Question bank and paper setting

| # | Name | Description | Status (%) | Remark |
|---:|---|---|---:|---|
| 1 | Question bank | Create, edit, classify and search questions. | 100% [L] | Core authoring and management reported implemented. |
| 2 | Question categorisation | Organise questions by subject/topic/type/difficulty. | 100% [L] | Core capability reported implemented. |
| 3 | Paper templates | Configure paper structure and templates. | 90% [L] | Verify template edge cases. |
| 4 | Paper authoring | Assemble questions into examination papers. | 90% [L] | Core workflow present. |
| 5 | Paper review and approval | Review and approve papers with role separation. | 90% [L] | Verify self-approval prevention and audit. |
| 6 | Confidential-paper access | Restrict confidential paper access and downloads. | 80% [~] | Access restriction and audit reported; complete manual UAT. |
| 7 | Print/export watermark | Add draft/confidential watermark to printed/exported papers. | 85% [~] | CSS watermark reported; verify rendered output and print bypass. |

## 10. Web application — Examination and grading

| # | Name | Description | Status (%) | Remark |
|---:|---|---|---:|---|
| 1 | Examination setup | Configure examinations and assessment structure. | 85% [~] | Core surfaces reported; verify production parity. |
| 2 | Examination scheduling | Schedule examinations and validate conflicts. | 85% [~] | Verify conflict rules and permissions. |
| 3 | Hall tickets | Generate and publish hall tickets. | 85% [~] | Complete end-to-end regression. |
| 4 | Marks entry | Enter and validate assessment marks. | 85% [~] | Verify institutional schemes and role scope. |
| 5 | Grading | Apply configured grading scales and calculations. | 85% [~] | Validate all institutional grading variants. |
| 6 | Result processing | Process marks, grades and result snapshots. | 85% [~] | Verify moderation and approval transitions. |
| 7 | Result publication | Publish approved results to authorised audiences. | 85% [~] | Confirm student visibility only after release. |
| 8 | Revaluation | Apply for and process revaluation. | 85% [~] | Broader regression and production verification remain. |
| 9 | Supplementary examinations | Manage supplementary exam lifecycle. | 85% [~] | Verify latest-attempt/GPA interaction. |
| 10 | Examination duty roster | Assign staff duties. | 85% [L] | F4/F5 implementation reported locally verified. |
| 11 | Duty swaps and approvals | Request, approve and record duty swaps. | 85% [L] | Production deployment confirmation remains. |
| 12 | Examination notifications | Send examination/result notices. | 80% [~] | Verify delivery and acknowledgement. |
| 13 | Advanced moderation | Support advanced moderation and examination controls. | 0% [ ] | Remaining F6/moderation scope is open. |

## 11. Web application — Student mentoring and guardian assignment

| # | Name | Description | Status (%) | Remark |
|---:|---|---|---:|---|
| 1 | Mentor assignment | Assign students to mentors with institution scope. | 90% [~] | Core workflow/dashboard reported verified; signed-in UAT remains. |
| 2 | Mentor reassignment | Reassign students with reason and audit. | 90% [~] | Verify permissions and history. |
| 3 | Guardian contact management | Maintain verified guardian contact relationships. | 90% [~] | Consent and relationship validation need UAT. |
| 4 | Mentor meetings | Schedule and record mentor meetings. | 90% [~] | Verify lifecycle and privacy. |
| 5 | Follow-ups/interventions | Record follow-up tasks and interventions. | 90% [~] | Verify ownership and completion states. |
| 6 | Attendance/result alerts | Notify authorised guardians/mentors of approved events. | 90% [~] | Verify delivery, consent and acknowledgement. |
| 7 | Mentoring reports | Provide authorised mentoring summaries. | 90% [~] | UAT and data reconciliation remain. |

## 12. Web application — External Examiner Management

**Current delivery status (25 December 2026): partially implemented; not end-to-end complete.** The latest implementation history reports an institution-side examiner directory/profile and assignment foundation, plus partial invitation/portal/profile and online form/document workflow work. Some phase patches were prepared, but full repository quality gates and institution UAT have not been evidenced. Staff-side document preview/download, complete external examiner task execution, post-examination verification and Finance settlement remain open. Do not mark this module complete until the end-to-end acceptance criteria below pass.

| # | Name | Description | Status (%) | Remark |
|---:|---|---|---:|---|
| 1 | Examiner directory and profile | Maintain identity, institution/department affiliation, qualifications, subject expertise, contact details, availability and status. | 50% [~] | API model/controller and Web management surface are present; verify full CRUD, validation, document handling and UAT. |
| 2 | Nomination, empanelment and approval | Nominate, verify eligibility, declare conflicts, approve and maintain appointment history. | 20% [~] | Foundation/workflow work exists; maker-checker approval, eligibility and conflict controls remain to be verified/completed. |
| 3 | Examination assignment and scheduling | Assign examiners to practical/project/viva/paper assessments; prevent conflicts and over-allocation; maintain schedule and history. | 45% [~] | Assignment foundation is implemented; complete lifecycle, conflict checks, scheduling rules and audit need regression. |
| 4 | Invitation and acceptance | Send secure invitations; accept/decline; manage expiry, reminders and replacement. | 30% [~] | Invitation response and portal foundation work exists; verify account/profile synchronization, expiry, retry and full lifecycle. |
| 5 | External examiner login and workspace | Provision/activate a dedicated role and show only the examiner's own assignments, deadlines, documents and tasks. | 25% [~] | Portal/profile foundation was prepared; complete assignment workspace, least-privilege access and staff-side preview/download remain. |
| 6 | Examination attendance and joint verification | Record attendance/absentees and joint internal/external verification, with controlled corrections. | 10% [~] | Form/document workflow foundation only; end-to-end configurable attendance and joint verification are not verified. |
| 7 | Marks statement and verification | Freeze submitted marks, generate versioned statements, capture required signatures and external verification acknowledgement. | 0% [ ] | Integrate with approved marks/result snapshots; post-signature changes must trigger re-verification. |
| 8 | Post-examination document pack | Generate/upload attendance report, marks statement, duty certificate and examiner feedback/scrutiny report. | 20% [~] | Upload/form foundation exists; generated, versioned, institution-branded and approved document pack remains incomplete. |
| 9 | Honorarium and TA/DA claims | Calculate configured rates, capture travel/allowances, attach evidence and submit claims. | 20% [~] | Basic claim/status foundation exists; rate engine, supporting documents and full approval workflow remain. |
| 10 | Approval and Finance settlement | HoD/Exam Cell/authorised approver review; Accounts verification; duplicate-safe payable/payment posting and payment status. | 0% [ ] | Integrate with Finance; enforce maker-checker and no self-approval. |
| 11 | Examiner reports and audit | Report workload, assignment status, pending documents, claims and payment; preserve immutable audit history. | 0% [ ] | Complete after workflow and Finance integration. |

**Verification caveat:** these percentages are conservative delivery estimates from the latest reported work, not a fresh source audit or passing test report. Run API tests, Web lint/build/tests, tenant/permission tests and a sample-examiner UAT before raising statuses or declaring completion.

## 13. Web application — Training and placement

| # | Name | Description | Status (%) | Remark |
|---:|---|---|---:|---|
| 1 | Company/recruiter directory | Maintain employers and recruiter contacts. | 0% [D] | Deferred unless pilot scope changes. |
| 2 | Placement eligibility | Define programme/CGPA/backlog criteria. | 0% [D] | Deferred. |
| 3 | Internship/job postings | Publish opportunities to eligible students. | 0% [D] | Deferred. |
| 4 | Placement drives | Schedule drives, registrations and candidate selection. | 0% [D] | Deferred. |
| 5 | Offer/joining management | Record offers, acceptance and joining outcomes. | 0% [D] | Deferred. |
| 6 | Training programmes | Manage training sessions and outcomes. | 0% [D] | Deferred. |
| 7 | Placement reports | Report placements, offers and outcomes. | 0% [D] | Deferred. |

## 14. Web application — Notifications and communication

| # | Name | Description | Status (%) | Remark |
|---:|---|---|---:|---|
| 1 | Shared notification service | Provide common event-driven notification capability. | 90% [L] | Used by Finance; broader module coverage remains. |
| 2 | Notification centre | Show user notifications with read/unread state. | 85% [~] | Verify full lifecycle and role scoping. |
| 3 | Notification preferences | Allow permitted channel/category preferences. | 75% [~] | Verify preference enforcement. |
| 4 | Notification templates | Manage approved message templates. | 80% [~] | Verify template ownership and variable escaping. |
| 5 | Delivery history | Track sent, failed and retried notifications. | 85% [~] | Finance delivery history reported; broader coverage remains. |
| 6 | Email verification/recovery | Deliver account verification and password recovery emails. | 75% [~] | Production applicant email delivery remains a known UAT item. |
| 7 | Retry/failure operations | Retry and inspect failed deliveries. | 50% [?] | Confirm current queue/failed-job operations. |
| 8 | SMS/push channels | Provide additional communication channels. | 0% [D] | Provider, consent, cost and operational scope require approval. |

## 15. Web application — Reports, MIS and exports

| # | Name | Description | Status (%) | Remark |
|---:|---|---|---:|---|
| 1 | Report registry | Central catalogue of authorised reports. | 0% [ ] | Not confirmed implemented. |
| 2 | Report permissions | Apply role and institution scope to reports. | 0% [ ] | Must be designed with report registry. |
| 3 | CSV/XLSX exports | Export permitted data with validation and audit. | 50% [~] | Individual module exports exist; shared framework remains. |
| 4 | PDF reports | Generate consistent institutional PDF outputs. | 50% [~] | Some module-specific PDF output exists; shared framework remains. |
| 5 | Institutional MIS dashboard | Provide cross-module KPIs and drill-down. | 0% [ ] | Not implemented. |
| 6 | Scheduled reports | Schedule approved reports for authorised recipients. | 0% [ ] | Requires notification and job controls. |

## 16. Web application — Accreditation and IQAC

This is a planned product module, not a claim of current implementation. Framework definitions must be versioned and checked against current official publications before release.

| # | Name | Description | Status (%) | Remark |
|---:|---|---|---:|---|
| 1 | IQAC dashboard | Central quality workspace and readiness overview. | 0% [ ] | New module. |
| 2 | IQAC roles/ownership | Assign criterion, department and metric owners. | 0% [ ] | Reuse existing RBAC and organisation scope. |
| 3 | Accreditation cycles | Manage cycle, reporting period and submission timeline. | 0% [ ] | Framework-version aware. |
| 4 | Framework registry | Configure NAAC, NBA, NIRF, AISHE and future frameworks. | 0% [ ] | Validate current official models. |
| 5 | Criterion/metric catalogue | Maintain criteria, key indicators and metric definitions. | 0% [ ] | Version formulas and definitions. |
| 6 | ERP data mapping | Map ERP source data to accreditation metrics. | 0% [ ] | Reuse source-of-truth data; avoid duplicate entry. |
| 7 | Quantitative metric collection | Calculate or collect quantitative values. | 0% [ ] | Include source, period and calculation traceability. |
| 8 | Qualitative narratives | Collect institutional responses and narratives. | 0% [ ] | Workflow and approval required. |
| 9 | Departmental submissions | Request, submit, review and return department data. | 0% [ ] | Role-scoped workflow. |
| 10 | Evidence vault | Store evidence with metadata, versions and permissions. | 0% [ ] | Private storage and retention controls. |
| 11 | Evidence-to-metric mapping | Link evidence to framework metrics. | 0% [ ] | Traceable and auditable. |
| 12 | DVV preparation | Prepare evidence and validation packs. | 0% [ ] | Do not claim regulator acceptance. |
| 13 | AI evidence extraction | Extract metadata/text and suggest classification. | 0% [ ] | Human review required. |
| 14 | AI completeness/gap checks | Identify missing evidence and inconsistencies. | 0% [ ] | AI output is advisory only. |
| 15 | Readiness/gap dashboard | Track criterion completeness and gaps. | 0% [ ] | Metrics must be explainable. |
| 16 | SSR preparation | Prepare Self Study Report content and evidence. | 0% [ ] | Framework-specific templates. |
| 17 | AQAR/annual reporting | Prepare annual quality reports. | 0% [ ] | Version-aware. |
| 18 | Quality initiatives/ATR | Track initiatives and action-taken reports. | 0% [ ] | Approval and evidence required. |
| 19 | IQAC meetings/minutes | Record meetings, decisions and action items. | 0% [ ] | Confidentiality and audit. |
| 20 | Reviewer access | Provide time-limited external reviewer access. | 0% [ ] | Strict read-only, scoped and audited. |
| 21 | Accreditation exports | Generate approved reports and submission packages. | 0% [ ] | Validate formats against current framework. |
| 22 | Deadline notifications | Notify owners of due dates and gaps. | 0% [ ] | Shared notification service. |
| 23 | Historical benchmarking | Compare cycles with framework-version awareness. | 0% [ ] | No invalid comparison across changed definitions. |

## 17. Web application — Student and parent/guardian self-service

The current student portal has some observed surfaces. The broader student/parent experience is a major product/navigation workstream and must not be treated as complete merely because one Finance option appears.

| # | Name | Description | Status (%) | Remark |
|---:|---|---|---:|---|
| 1 | Student home/dashboard | Personal overview of tasks, timetable, attendance, results and notices. | 65% [~] | Existing student portal pages load; comprehensive workflow UAT remains. |
| 2 | Student profile | View/update permitted personal details. | 60% [~] | Confirm current fields and approval rules. |
| 3 | Student academic workspace | Programme, curriculum, subject registration and academic progress. | 60% [~] | Existing pages observed; navigation and data consistency need review. |
| 4 | Student timetable | View personal class timetable. | 50% [~] | Verify data and mobile-friendly layout. |
| 5 | Student attendance | View attendance by course/period and summary. | 60% [~] | Existing surface observed; validate calculations. |
| 6 | Student examinations/results | View hall tickets, marks and published results. | 60% [~] | Ensure release-state enforcement. |
| 7 | Student fees and payments | View fee structure, fee-head outstanding breakup, payments and receipts. | 90% [~] | Recent balance correction requires final reconciliation of student/admin screens and live data. |
| 8 | Student documents | Upload/view permitted student documents and status. | 50% [~] | Verify current self-service scope and access. |
| 9 | Student certificates | Request/download eligible certificates. | 40% [~] | Verify current request workflow; institution-side issuance exists. |
| 10 | Student notifications | View notices, alerts and acknowledgements. | 50% [~] | Verify read state and delivery. |
| 11 | Student requests | Submit approved academic/administrative requests and track status. | 0% [D] | Define request catalogue and workflow. |
| 12 | Parent/guardian identity linking | Verify guardian relationship and student-authorised linkage. | 0% [D] | Privacy, consent and authority model required. |
| 13 | Parent dashboard | Parent view of linked children and permitted summaries. | 0% [D] | Must not expose unrelated student records. |
| 14 | Parent attendance/results | View permitted attendance and published result information. | 0% [D] | Consent and release controls required. |
| 15 | Parent fee/payment view | View dues, pay and retrieve receipts where authorised. | 0% [D] | Payment authority and reconciliation required. |
| 16 | Parent communication | Receive notices and communicate through approved channels. | 0% [D] | Consent and institutional policy required. |

## 18. Web application — Other institutional modules and extensions

| # | Name | Description | Status (%) | Remark |
|---:|---|---|---:|---|
| 1 | HR/employee records | Maintain employee profiles and employment lifecycle. | 0% [D] | Deferred. |
| 2 | HR onboarding | Manage employee onboarding and documents. | 0% [D] | Deferred. |
| 3 | Leave and employee attendance | Manage leave, attendance and approvals. | 0% [D] | Deferred. |
| 4 | Employee self-service | Employee profile, leave and payslip access. | 0% [D] | Deferred. |
| 5 | Library catalogue | Manage catalogue, copies and classification. | 0% [D] | Deferred. |
| 6 | Library circulation | Manage issue, return, renewals and fines. | 0% [D] | Deferred. |
| 7 | Hostel management | Manage hostels, rooms, allocation and occupancy. | 0% [D] | Deferred. |
| 8 | Transport management | Manage routes, vehicles, stops and assignments. | 0% [D] | Deferred. |
| 9 | Institutional asset management | Track assets, allocation, maintenance and disposal. | 0% [D] | Distinct from Finance stock inventory. |
| 10 | Public website/CMS | Manage pages, announcements and public content. | 0% [D] | Deferred. |
| 11 | SSO/SAML | Integrate institution identity providers. | 0% [D] | Deferred pending institution demand. |
| 12 | Multilingual UI | Support additional languages and locale formats. | 0% [D] | Deferred. |
| 13 | OpenAPI documentation | Publish versioned API contract documentation. | 0% [?] | Not confirmed; API documentation is platform engineering, not a separate end-user product. |
| 14 | AI-assisted analytics | Provide governed AI insights over approved data. | 0% [D] | Requires privacy, explainability and governance design. |
| 15 | Online assignments and coursework | Publish assignments, deadlines, submission rules, extensions, plagiarism/originality integration and resubmission. | 0% [ ] | LMS capability; assignment records and submissions must be auditable. |
| 16 | Quizzes and formative assessment | Question pools, timed quizzes, attempts, auto/manual grading and feedback. | 0% [ ] | Keep summative examination controls separate. |
| 17 | Feedback and survey management | Student course/faculty feedback, institutional surveys, anonymity options, response analysis and action tracking. | 0% [ ] | Protect respondent identity where policy requires anonymity. |
| 18 | Event management | Proposals, approvals, calendar, registrations, attendance, venues, budgets and post-event reports. | 0% [ ] | Reuse calendar, facilities, finance and communication services. |
| 19 | Classroom and space management | Room inventory, capacity, equipment, availability, allocation and utilisation. | 0% [ ] | Integrate with timetable and facilities. |
| 20 | Faculty profile and expertise | Qualifications, experience, designation, department, publications, skills and verified credentials. | 50% [~] | Faculty foundation exists; complete lifecycle and self-service require verification. |
| 21 | Faculty schedule and availability | Teaching, examination, consultation, leave and availability calendar. | 50% [~] | Reconcile with timetable, workload and leave. |
| 22 | Faculty workload planning | Teaching, research, administrative and examination workload with policy-based limits. | 70% [~] | Existing teaching workload foundation; broader workload categories remain. |
| 23 | Online score card and grade card | Publish approved student score cards, subject results, grades and GPA statements. | 70% [~] | Dependent on examination approval and result publication. |
| 24 | Student ID card lifecycle | Generate branded digital/printable ID cards with QR/barcode, validity and replacement controls. | 0% [?] | Verify existing implementation before estimating. |
| 25 | Parent/guardian portal | Verified relationship, consent, student-linked attendance, fees, results and notices. | 0% [D] | Deferred until relationship verification and consent are implemented. |
| 26 | Student mentoring and counselling | Mentor allocation, appointments, interventions, referrals and progression tracking. | 65% [~] | Mentoring foundation exists; confidential counselling needs separate controls. |
| 27 | Grievance and redressal | Confidential intake, assignment, escalation, hearing, appeal and resolution. | 0% [ ] | Restrict case visibility and preserve statutory evidence. |
| 28 | Alumni management | Alumni profiles, verification, events, mentoring, donations and outcomes. | 0% [D] | Optional institutional module. |
| 29 | Research and grants | Proposals, ethics, projects, grants, utilisation, publications, patents and collaborations. | 0% [D] | Optional institutional module. |
| 30 | Public website and CMS | Manage institutional pages, public notices, news, events and approved documents. | 0% [D] | Separate public publishing from authenticated ERP content. |
| 31 | Internal messaging | Secure direct/group messages, attachments, read status, moderation and retention. | 0% [ ] | Must respect institutional roles and records policy. |
| 32 | Parent/student service requests | Bonafide, transcripts, corrections, leave, certificates and other configurable requests. | 65% [~] | Existing student service-request foundation; expand request catalogue and workflows. |
| 33 | Institutional accreditation and ranking | NAAC, NBA, NIRF, AISHE and other framework-specific data/evidence workflows. | 35% [~] | IQAC foundation exists; validate current official framework definitions. |
| 34 | Comprehensive institutional reporting | Cross-module reports, dashboards, scheduled delivery, exports and drill-down. | 50% [~] | Shared report registry, metric definitions and row-level permissions remain. |

---

# PART B — MOBILE APPLICATION

## 19. Mobile product direction

The mobile application is a first-class companion to the Web application, not a compressed copy of the administrative desktop interface. It should provide simple, task-oriented navigation similar to the supplied school parent-app references: a clear home/profile header, grouped service cards, expandable categories, concise labels, visible status/counts and short task flows.

The target mobile experience must support the relevant user types through permission-aware workspaces:
- Applicant
- Student
- Parent/Guardian (after relationship and consent model is implemented)
- Faculty
- Staff/Employee (when HR scope is approved)
- Institution administrator (selected high-value tasks only)
- Platform administrator (limited operational functions only)

The same account may see different workspaces according to account type and effective permissions. Do not expose all modules to all roles. The mobile application must not become a second, independent authorization system.

### 19.1 Proposed navigation model

**Primary navigation:** Home, My Services, Notifications, Profile (exact tab count and placement to be confirmed in design).

**Service navigation:** grouped, expandable service categories. A category opens a concise list of available tasks. Examples:
- My Academics
- Attendance
- Examinations
- Fees & Payments
- Documents & Certificates
- Communication
- Mentoring
- Transport
- Library
- Hostel
- Requests & Services
- Settings

The visible categories must be based on the user's role, permissions, institution configuration and actual delivered features. A menu entry must not be added as a placeholder unless clearly marked unavailable and intentionally included in a roadmap preview.

## 20. Mobile application — Foundation and shared experience

| # | Name | Description | Status (%) | Remark |
|---:|---|---|---:|---|
| 1 | Expo application foundation | Maintain the React Native/Expo app with the repository's supported SDK. | 15% [~] | Scaffold extended with auth foundation, API service layer, secure token storage, login screen and student dashboard. |
| 2 | Authentication | Secure sign-in using the shared Laravel API. | 30% [~] | Login screen with email/password and MFA challenge; auth service; AuthProvider; logout. End-to-end flow not yet verified against live API. |
| 3 | Account recovery | Secure password recovery and verification continuation. | 0% [ ] | Must reuse API security controls. |
| 4 | Secure token storage | Store session credentials using platform-secure storage. | 100% [L] | expo-secure-store implementation for token get/set/clear/exists. |
| 5 | Role-aware workspace | Select applicant/student/parent/faculty/staff workspace from server identity and permissions. | 10% [~] | Auth guard in _layout redirects unauthenticated users to login; authenticated users see dashboard. Backend remains authoritative via /auth/me. |
| 6 | Profile header | Show profile identity, avatar and permitted account context. | 20% [~] | Welcome message with user name and institution on dashboard header. |
| 7 | Service-category navigation | Display simple grouped service cards and expandable categories. | 25% [~] | Service cards for Academics, Attendance, Examinations, Fees & Payments, Documents and Profile on dashboard. |
| 8 | Permission-aware menu | Show only services permitted and available to the signed-in user. | 0% [ ] | UI filtering is not authorization. |
| 9 | Notification centre | Display in-app notifications and unread counts. | 0% [ ] | Reuse shared notification API. |
| 10 | Push notifications | Register device token and receive authorised push notifications. | 0% [ ] | Requires secure token lifecycle, consent and provider setup. |
| 11 | Deep links | Open a specific authorised application page from notification/link. | 0% [ ] | Validate authentication and resource access after navigation. |
| 12 | Offline/error states | Handle network loss, retry and stale data safely. | 0% [ ] | Never queue sensitive mutations without an explicit safe design. |
| 13 | Accessibility | Support screen readers, scalable text and touch targets. | 0% [ ] | Android and iOS testing required. |
| 14 | Device/session management | Show/revoke sessions and manage trusted device state where supported. | 0% [ ] | Align with API session controls. |
| 15 | App settings | Configure permitted preferences, privacy and notification settings. | 0% [ ] | Institution and platform policy apply. |

## 21. Mobile application — Applicant services

| # | Name | Description | Status (%) | Remark |
|---:|---|---|---:|---|
| 1 | Admission landing | Show institution-branded admission information and entry points. | 0% [ ] | Web public portal remains primary until mobile scope is delivered. |
| 2 | Applicant registration | Register an applicant account. | 0% [ ] | Reuse account-based API workflow. |
| 3 | Email verification | Verify email and continue activation. | 0% [ ] | Secure deep-link handling required. |
| 4 | Applicant login | Authenticate and open applicant workspace. | 0% [ ] | API contract exists in web journey; mobile implementation not confirmed. |
| 5 | Applicant dashboard | Show application progress, tasks and notices. | 0% [ ] | Mobile-first task summary. |
| 6 | Applicant profile | Capture and review applicant details. | 0% [ ] | Reuse backend validation. |
| 7 | Application form | Create/save/submit application with mobile-friendly steps. | 0% [ ] | Preserve server-side state machine. |
| 8 | Qualification and marks | Capture qualification and subject-wise marks. | 0% [ ] | Validate numeric precision and qualifying routes. |
| 9 | Document capture/upload | Select or capture PDF/image documents and upload securely. | 0% [ ] | Permissions, file limits and upload retry required. |
| 10 | OCR review | Review AI-extracted data before saving. | 0% [ ] | Human confirmation mandatory. |
| 11 | Application tracking | View own application status and history. | 0% [ ] | Authenticated view; public tracking remains a separate limited flow. |
| 12 | Merit/offer notifications | Receive approved merit, counselling and offer notices. | 0% [ ] | Do not expose unpublished results. |

## 22. Mobile application — Student services

| # | Name | Description | Status (%) | Remark |
|---:|---|---|---:|---|
| 1 | Student home | Personal summary of academic, attendance, examination, finance and notices. | 0% [ ] | Target student workspace. |
| 2 | Student profile | View permitted profile and contact information. | 0% [ ] | Editing subject to institution policy. |
| 3 | My programme | View programme, semester, section and academic session. | 0% [ ] | Consistent session naming across web/mobile. |
| 4 | Curriculum and subjects | View curriculum, registered subjects and course details. | 0% [ ] | Read-only initial delivery. |
| 5 | Subject registration | Register/select subjects where institution enables it. | 0% [ ] | Depends on verified academic registration API. |
| 6 | Timetable | View daily/weekly timetable and class details. | 0% [ ] | Include timezone/date and holiday handling. |
| 7 | Attendance | View subject-wise attendance and summary. | 0% [ ] | Values must reconcile with web. |
| 8 | Examination schedule | View examination timetable and instructions. | 0% [ ] | Only published schedule. |
| 9 | Hall ticket | View/download eligible hall ticket. | 0% [ ] | Secure document delivery. |
| 10 | Results and grades | View published marks, grades, SGPA and CGPA. | 0% [ ] | Respect publication state and attempt rules. |
| 11 | Revaluation request | Apply for revaluation and track status. | 0% [ ] | Confirm API and payment requirements. |
| 12 | Supplementary examination | View eligibility and apply where enabled. | 0% [ ] | Depends on examination workflow. |
| 13 | Fees & Payments | View fee assessment, paid amount and outstanding balance. | 0% [ ] | Must use authoritative fee ledger; show fee-head breakup. |
| 14 | Pay fees | Initiate approved online payment and verify result. | 0% [ ] | Razorpay flow requires idempotency and verified callback. |
| 15 | Payment history | View online/offline payment history. | 0% [ ] | Role-scoped and reconciled. |
| 16 | Receipts | View/download payment receipts. | 0% [ ] | Secure file access. |
| 17 | Documents | View/upload permitted student documents and review status. | 0% [ ] | Private storage and audit. |
| 18 | Certificates | Request/view/download eligible certificates. | 0% [ ] | Institution-side issuance and student request scope must be confirmed. |
| 19 | Notifications/alerts | View academic, attendance, examination and finance alerts. | 0% [ ] | Consent and notification preferences. |
| 20 | Student requests | Submit permitted requests and track progress. | 0% [D] | Define catalogue and workflow first. |
| 21 | Mentoring | View mentor details, meetings and follow-ups. | 0% [ ] | Depends on signed-in UAT and privacy design. |
| 22 | Library services | Search, view loans, due dates and renewals. | 0% [D] | Full library module deferred. |
| 23 | Transport services | View route, stop, vehicle and transport notices. | 0% [D] | Transport module deferred. |
| 24 | Hostel services | View room/hostel details and permitted requests. | 0% [D] | Hostel module deferred. |
| 25 | eWallet | View balance and transactions if an institution-approved wallet is introduced. | 0% [D] | Not part of current confirmed scope; requires finance/legal design. |

## 23. Mobile application — Parent/guardian services

| # | Name | Description | Status (%) | Remark |
|---:|---|---|---:|---|
| 1 | Guardian registration/linking | Verify guardian identity and relationship to student. | 0% [D] | Relationship and consent model required first. |
| 2 | Linked student selector | Switch between only those students the guardian is authorised to access. | 0% [D] | Server must validate each linked relationship. |
| 3 | Parent home | Summarise permitted information for linked students. | 0% [D] | Inspired by supplied school parent-app navigation references. |
| 4 | Student information | View permitted profile and programme details. | 0% [D] | Minimise exposed PII. |
| 5 | Attendance | View attendance and approved alerts. | 0% [D] | Consent and role scope. |
| 6 | Examination/results | View published schedule, hall tickets and results where permitted. | 0% [D] | Release-state enforcement. |
| 7 | Payment information | View fee bills, dues and payment status. | 0% [D] | Same ledger source as student/admin. |
| 8 | Online payment | Pay fees on behalf of linked student where authorised. | 0% [D] | Payer identity and receipt attribution required. |
| 9 | Online payment history | View verified online transaction history. | 0% [D] | Reconcile with gateway and ledger. |
| 10 | Offline payment history | View institution-recorded offline payments. | 0% [D] | Read-only and audited. |
| 11 | School/tuition fee receipts | View/download authorised receipts. | 0% [D] | Do not expose other students' receipts. |
| 12 | Admission fee receipts | View admission-related receipts where applicable. | 0% [D] | Distinguish admission and recurring fees. |
| 13 | Transport | View route, vehicle, stop and transport notices. | 0% [D] | Requires transport module. |
| 14 | Homework/learning tasks | View homework or tasks if the academic product scope includes them. | 0% [D] | Not currently confirmed in ERP scope; assess before adding. |
| 15 | Communication | Receive institution notices and communicate through approved channels. | 0% [D] | Consent, moderation and retention rules. |
| 16 | Committees/prefects/activities | View relevant student activity information. | 0% [D] | Optional institutional extension. |
| 17 | Enrolments/services | Access approved institution service workflows. | 0% [D] | Define services before navigation exposure. |
| 18 | Health record | View only explicitly authorised health information. | 0% [D] | Sensitive data; requires strong consent and access policy. |
| 19 | eWallet | View wallet details and approved transactions. | 0% [D] | Optional; not confirmed in current product scope. |
| 20 | Settings | Manage guardian profile and communication preferences. | 0% [D] | Must not allow relationship/authority escalation. |

## 24. Mobile application — Faculty and staff services

| # | Name | Description | Status (%) | Remark |
|---:|---|---|---:|---|
| 1 | Faculty home | Role-specific overview of classes, tasks and notices. | 0% [D] | Prioritise high-frequency tasks after student app foundation. |
| 2 | My timetable | View assigned teaching timetable. | 0% [D] | Reuse timetable API. |
| 3 | Class register | Open assigned class registers. | 0% [D] | Permission and session checks required. |
| 4 | Attendance marking | Mark attendance for assigned classes. | 0% [D] | Offline writes only if conflict-safe design is approved. |
| 5 | Student list | View students in authorised classes/sections. | 0% [D] | Strict organisation scope. |
| 6 | Mentoring tasks | View assigned mentees and follow-ups. | 0% [D] | Sensitive notes must be restricted. |
| 7 | Lesson plans | View/update permitted lesson plan status. | 0% [D] | Reuse existing workflow. |
| 8 | Examination duties | View assigned duties and request swaps. | 0% [D] | Depends on verified examination APIs. |
| 9 | Notifications | Receive timetable, examination and institutional notices. | 0% [D] | Shared notification service. |
| 10 | Staff profile/settings | View profile and manage permitted preferences. | 0% [D] | HR self-service deferred. |

## 25. Mobile application — Institution administration (selected tasks)

| # | Name | Description | Status (%) | Remark |
|---:|---|---|---:|---|
| 1 | Admin dashboard | Show concise operational indicators and alerts. | 0% [D] | Mobile is not intended to duplicate all desktop administration. |
| 2 | Approval inbox | Review pending approvals for permitted modules. | 0% [D] | Explicit permission, MFA and audit required. |
| 3 | Admissions status | Monitor intake/application/merit status. | 0% [D] | Avoid high-risk bulk decisions on mobile initially. |
| 4 | Finance approvals | Review permitted fee adjustments/refunds. | 0% [D] | MFA/step-up and maker-checker required. |
| 5 | Notifications | Receive and acknowledge critical institutional alerts. | 0% [D] | Role-scoped. |
| 6 | User/role lookup | View limited user/role information where permitted. | 0% [D] | Avoid broad administration until mobile security is mature. |
| 7 | Audit alerts | View security and operational alert summaries. | 0% [D] | Detailed audit investigation remains Web-first. |

---

# PART C — SHARED PRODUCT RULES AND NAVIGATION

## 26. Web and Mobile navigation principles

1. **Role-based workspaces, not role-specific duplicated applications.** Workspaces are composed from account type, effective permissions and institution configuration.
2. **Simple service-oriented navigation.** Group related tasks into clear categories; use short labels and expandable groups where that improves discoverability.
3. **No dead menu items.** A visible option must route to a working, authorised feature or be clearly marked as planned and intentionally exposed.
4. **Permission-driven visibility.** Menus are generated from effective permissions and available module capabilities. The backend still authorizes every request.
5. **Consistent naming.** Use the same module/task names, academic-session display and financial terminology on Web and Mobile.
6. **Progressive disclosure.** Put frequent tasks first; place less-used administrative functions under relevant categories.
7. **Responsive Web parity.** Web must remain usable on desktop/tablet/mobile browsers; native Mobile adds device-specific capabilities rather than redefining business rules.
8. **User context.** Display the current institution and permitted organisation scope; never allow client-side institution switching under Design A.
9. **Accessible interaction.** Keyboard support on Web; screen-reader labels, scalable text and accessible touch targets on Mobile.
10. **Navigation telemetry.** Future analytics may measure menu use, but must not collect unnecessary personal data.

### 26.1 Suggested student service categories

| Category | Candidate sub-options | Availability rule |
|---|---|---|
| My Academics | My Programme, Curriculum, Subjects, Subject Registration, Timetable | Show only when the relevant academic service is enabled and permitted. |
| Attendance | Attendance Summary, Subject-wise Attendance | Show when attendance data is available. |
| Examinations | Exam Schedule, Hall Ticket, Results, Revaluation, Supplementary | Respect publication and eligibility states. |
| Fees & Payments | Fee Details, Outstanding Dues, Pay Fees, Payment History, Receipts, Adjustment Requests | Use authoritative ledger and payment APIs. |
| Documents & Certificates | My Documents, Upload Document, Certificate Requests, Issued Certificates | Respect document permissions and lifecycle. |
| Mentoring | Mentor Details, Meetings, Follow-ups | Show only for assigned/authorised students. |
| Communication | Notices, Notifications, Acknowledgements | Use shared notification service. |
| Requests & Services | Institutional requests and service applications | Show only implemented services. |
| Profile & Settings | Profile, Security, MFA, Sessions, Preferences | Use shared account/security capabilities. |

### 26.2 Suggested parent/guardian categories

| Category | Candidate sub-options | Availability rule |
|---|---|---|
| Student Overview | Linked Students, Student Info | Require verified guardian relationship and consent. |
| Academics | Programme, Timetable, Attendance, Results | Only permitted published data. |
| Payment Info | View Bill, Outstanding Dues, Online Payment, Online Payment History, Offline Payment History, Fee Receipts | Must reconcile to the same fee ledger as Web/student views. |
| Transport | Route, Stop, Vehicle, Transport Notices | Requires transport module and linked student assignment. |
| Communication | Notices, Alerts, Acknowledgements | Guardian preferences and consent. |
| Services | Approved institution services | Only delivered services. |
| Settings | Guardian Profile, Linked Accounts, Notification Preferences | No self-service privilege escalation. |

The supplied school-app screenshots are navigation inspiration only. They do not establish that OolaEdNerve already has transport, homework, eWallet, health, committee, prefect or other school-specific modules. Such capabilities remain deferred or require explicit product approval.

## 27. Shared business and data rules

### 27.1 Tenancy and identity
- One tenant equals one university or college.
- Organisation units are divisions inside that institution, not tenants.
- Institution users belong to one institution under the active Design A model.
- Do not introduce a tenant-user pivot or multi-institution switching without a formal architecture decision.
- Derive institution scope from authenticated server context, not client-supplied identifiers.

### 27.2 Finance balance rules
For every fee head and academic session:
- assessed/revised payable must be distinct from amount paid;
- paid amount must come from valid payment allocations, net of valid reversals/refunds as defined by the ledger;
- outstanding = revised payable/assessed amount after approved adjustments and credits, less valid allocated payments, subject to the authoritative ledger rules;
- outstanding must never be copied from paid amount;
- status must be derived from the outstanding and due-date/payment state;
- student, parent (when available) and institution admin views must reconcile to the same fee-head values;
- a zero balance is valid only when the obligation has actually been settled or cancelled through an approved transaction;
- lump-sum settlement must preserve the fee-head breakup and original assessment snapshot.

### 27.3 Admissions rules
- Applicants must register, verify email, set password and authenticate before creating/editing/submitting applications.
- Public tracking is read-only, rate-limited and uses application number plus DOB through POST; it must not expose private applicant fields.
- AI/OCR extracted values require human review before persistence.
- Merit and selection decisions must be reproducible from approved institutional rules and source data.
- Applicant-to-student enrolment must be transactional and retry-safe.

### 27.4 Security and audit
- Backend authorization is authoritative; hiding UI controls is defence in depth only.
- Enforce institution and organisation-unit scope on list, detail, mutation, export, count, file and background-job paths.
- Use least privilege, MFA for privileged actions, secure session/token lifecycle and audit material changes.
- Sensitive documents remain private and are delivered through authorised endpoints.
- Avoid secrets and unnecessary PII in logs, analytics, notifications and AI prompts.

## 28. Product priorities and dependencies

| Priority | Workstream | Scope | Dependency / exit condition |
|---|---|---|---|
| P0 | Admissions close-out | Applicant email/recovery, OCR accuracy, application submission, merit approval/publication, counselling and enrolment journey. | Complete browser/API UAT with real role boundaries and production email evidence. |
| P0 | Finance reconciliation | Student/admin fee-head outstanding breakup, payment allocation, adjustment, refund and receipts. | All views reconcile to authoritative ledger; verify settlement restore apply and production data. |
| P0 | Security/release verification | MFA, permissions, tenant isolation, audit, secrets and backup/restore. | Security release gate passed with evidence. |
| P1 | Web navigation redesign | Permission-driven role workspaces and simple service categories for admin, student and applicant. | Navigation inventory mapped to implemented routes and permissions; no dead links. |
| P1 | Mobile foundation | Secure authentication, role-aware shell, profile header, service-category navigation, notifications. | API contracts and security design approved; login screen, auth service, secure token storage and student dashboard implemented; 10 unit tests passing. End-to-end browser/API UAT pending. |
| P1 | Student mobile vertical slice | Home, academics, attendance, examinations, fees, documents and notifications. | Each workflow has complete API/UI tests and permission checks. |
| P2 | Parent/guardian model and portal | Verified relationship, consent, linked-student access and parent service navigation. | Data model, consent, privacy and access review approved. |
| P2 | Finance Phase 1/2 completion | Accounting, budget, procurement, stock and GST. | Migration, API, Web tests and business reconciliation/UAT pass. |
| P2 | Reports/MIS | Shared report registry, exports and dashboards. | Report permissions, data definitions and audit implemented. |
| P3 | Accreditation/IQAC | Framework registry, evidence, metrics, SSR/AQAR and AI-assisted quality workflows. | Current official framework definitions and versioning model approved. |
| P3 | Other institutional modules | HR, Library, Hostel, Transport, Assets, External Examiner, Placement. | Product scope, dependencies and institution demand confirmed. |

## 29. Explicitly out of scope or deferred unless approved

- Multi-institution switching for institution users.
- Replacing the modular monolith with microservices as an MVP prerequisite.
- Full HR/payroll, library, hostel, transport and asset management in the current pilot.
- Full parent/guardian portal before relationship verification and consent design.
- eWallet, health records, homework, committees/prefects and other school-specific functions without a formal scope decision.
- SSO/SAML, multilingual UI and broad AI analytics until prioritised.
- Claims of NAAC/NBA/NIRF/AISHE compliance without validation against current official framework requirements.

## 30. Release evidence register

For every feature promoted to `[P]`, record:
- feature/module and acceptance criteria;
- repository and commit SHA;
- API test command/result and environment;
- Web test/lint/build command/result;
- Mobile test/build/device result when applicable;
- deployed environment/version;
- role/account used (do not include credentials);
- institution and synthetic/test data identifiers where safe;
- screenshots or logs with sensitive information removed;
- known limitations and product-owner/UAT sign-off.

## 31. Product-wide module and feature coverage

This checklist consolidates the supplied:
- product-checklist versions and tabular-checklist;
- architecture and design documents;
- security requirements;
- plan and development guidance;
- README and quality/operations material;
- API and frontend testing audit notes.

Where older documents conflicted, the checklist preserves the more recent reported progress while retaining uncertainty where production or source verification is missing. In particular:
- Finance Phase 1/2 foundation work is reflected as partial pending complete migration/build/test/UAT evidence.
- Razorpay is treated as an existing integration, with end-to-end and production verification still required.
- Student and parent self-service are treated as separate product workstreams; the current limited student portal is not considered a complete service catalogue.
- The mobile repository is treated as a scaffold until native product workflows are verified.
- The school-app references inform navigation simplicity and grouping, not automatic inclusion of every school-specific module.

**This document is a product scope/status baseline, not a certification of production readiness.**


## 32. Product scope enhancement — additional institutional requirements

This section adds requirements supplied by the product owner after the 19 December 2026 baseline. It supplements the existing module tables; it does not replace or renumber their established features. New capabilities are marked 0% until implementation is evidenced. Where an existing feature already covers the capability, the row below clarifies its acceptance scope rather than claiming a second implementation.

### 32.1 Web application — Academic structure and student lifecycle

| # | Name | Description | Status (%) | Remark |
|---:|---|---|---:|---|
| 1 | Course structure and scheme management | Define programme-wise course structures, semester/year mapping, credits, course types, electives, prerequisites and effective academic-scheme versions. | 75% [?] | Existing curriculum and programme-subject mapping provide the foundation; verify complete course-structure views, versioning and print/export. |
| 2 | Promotion and progression rules | Configure progression outcomes including Fully Promoted, Promoted with Backlog and Year Down (YD), based on approved institutional regulations. | 0% [ ] | Rules must be versioned by programme, cohort and applicable regulation; no hard-coded universal thresholds. |
| 3 | Backlog and carry-forward tracking | Track failed/pending courses across semesters and determine eligibility for subsequent registration and examinations. | 0% [ ] | Must reconcile with examination attempts, supplementary exams, GPA and transcript. |
| 4 | Mid-Term assessment | Configure and process Mid-Term examinations with institution-approved passing criteria (including the supplied 30% rule where applicable). | 0% [ ] | Threshold must be configurable and effective-dated; distinguish component pass from overall course pass. |
| 5 | Re-Mid-Term assessment | Schedule and process Re-Mid-Term assessments with supplied 40% passing rule where applicable. | 0% [ ] | Define eligibility, attempt limits, replacement/best/latest score policy and audit. |
| 6 | End-Semester examination | Support EndSem assessment, eligibility, marks, grading, moderation and result publication. | 0% [ ] | Integrate with existing examination module and institution-specific course schemes. |
| 7 | Re-EndSem examination | Support Re-EndSem assessment and the supplied one-grade-down policy where applicable. | 0% [ ] | Policy must be configurable, transparent on student records and validated against approved regulations. |
| 8 | Summer Term | Manage summer-term course offerings, student registration, teaching, assessment and result processing. | 0% [ ] | Include backlog/failed-course eligibility and fee implications. |
| 9 | Academic progression decision register | Record each student's term-wise progression decision, applied rule version, inputs, decision, approver and appeal/correction history. | 0% [ ] | Decisions must be reproducible and auditable; no silent recalculation of published progression. |

### 32.2 Web application — Examination operations and evaluation

| # | Name | Description | Status (%) | Remark |
|---:|---|---|---:|---|
| 1 | Question paper template library | Maintain reusable, versioned question paper templates with sections, marks distribution, duration, instructions, course and assessment mapping. | 90% [~] | Existing paper templates are recorded in Section 9; extend acceptance criteria to template versioning, preview, print and approval. |
| 2 | Examination duty planning | Plan, allocate and publish examination duties by examination, venue, date, session and duty type. | 85% [~] | Existing duty roster and swaps are present; verify invigilator eligibility, conflict checks, acknowledgement and completion. |
| 3 | Internal examiner assignment | Assign approved internal examiners to practical, project and viva assessments. | 0% [ ] | Include expertise, workload, conflict-of-interest declarations and appointment history. |
| 4 | External examiner empanelment and assignment | Maintain external examiner profiles, qualifications, subject expertise, availability, approval and assignment to practical/project/viva examinations. | 0% [ ] | Integrate invitations, accept/decline, attendance, completion, honorarium and TA/DA workflows in External Examiner Management. |
| 5 | Practical examination assessment | Schedule practical examinations and record rubric/marks by authorised internal/external examiners. | 0% [ ] | Include examiner-wise entry, moderation, sign-off and result integration. |
| 6 | Project evaluation and viva voce | Manage project allocation, evaluation criteria, internal/external viva panels, marks and approval. | 0% [ ] | Support panel composition, conflict checks, attendance and signed evaluation records. |
| 7 | Answer-sheet scanning and cloud storage | Scan answer books and store images/PDFs in private cloud/object storage with indexing by institution, exam, course, candidate and barcode/serial. | 0% [ ] | Requires secure upload, encryption, access expiry, retention, chain-of-custody, integrity hashes and audit; never use public object URLs. |
| 8 | Digital answer-book access | Provide authorised evaluators access to assigned scanned answer books with controlled download/view, annotations and evaluation progress. | 0% [ ] | Watermark, time-bound access, access logging and prevention of cross-candidate/tenant access required. |
| 9 | Evaluation and moderation workflow | Support evaluator allocation, marks submission, moderation, discrepancy resolution and final approval. | 0% [ ] | Preserve original marks and every correction/version with reason and approver. |

### 32.3 Web application — Mentoring, training and placement

| # | Name | Description | Status (%) | Remark |
|---:|---|---|---:|---|
| 1 | GFM assignment and monitoring | Assign a Group Faculty Mentor to a defined student group and track meetings, attendance/progress concerns and interventions. | 90% [~] | Existing GFM/TG/Academic Mentor foundation is reported implemented; verify group-level workflows and signed-in UAT. |
| 2 | TG assignment and monitoring | Assign a Teacher Guardian to students and maintain follow-up, communication and student welfare records. | 90% [~] | Existing mentoring foundation; clarify TG-specific scope and visibility. |
| 3 | Academic mentor assignment | Assign academic mentors and track academic guidance, course planning and progress. | 90% [~] | Existing mentor assignment reported; ensure separate mentor types and scoped access. |
| 4 | Training programme catalogue | Plan employability, technical, soft-skill, aptitude, industry and certification programmes. | 0% [ ] | Training and Placement module remains deferred/foundation not verified. |
| 5 | Training registration and attendance | Register eligible students, record sessions/attendance and completion. | 0% [ ] | Include capacity, prerequisites, waitlists and evidence. |
| 6 | Recruiter and company management | Maintain verified employer/recruiter profiles, contacts, agreements and engagement history. | 0% [ ] | Institution-scoped and privacy-controlled. |
| 7 | Placement eligibility | Calculate eligibility using configurable CGPA, attendance, backlog, programme and employer criteria. | 0% [ ] | Rule version and student-visible reason required. |
| 8 | Placement drives and applications | Publish opportunities, collect applications, shortlist candidates and manage aptitude/interview stages. | 0% [ ] | Include employer access boundaries and consent. |
| 9 | Offers, joining and placement outcomes | Track offers, acceptance, joining, compensation bands and verified placement outcomes. | 0% [ ] | Restrict sensitive salary/employer data and provide approved analytics. |

### 32.4 Web application — Finance and budgeting expansion

| # | Name | Description | Status (%) | Remark |
|---:|---|---|---:|---|
| 1 | Purpose-based budgeting | Create budgets for any approved institutional purpose, project, department, event, grant, procurement, research or operational activity. | 70% [~] | Extends existing Budget Management; support configurable budget dimensions and ownership. |
| 2 | Budget approval and revision | Submit, review, approve, revise and version budgets with reason, authority and effective period. | 70% [~] | Verify maker-checker, delegation, audit and immutable approved versions. |
| 3 | Budget allocation and utilisation | Allocate approved amounts to cost centres/accounts and track commitments, actuals and available balance. | 50% [~] | Integrate purchase requisitions, purchase orders, invoices and GL postings. |
| 4 | Budget variance and alerts | Report actual/committed/spent versus approved budget and alert on threshold breaches. | 50% [~] | Thresholds and escalation paths configurable per institution. |

### 32.5 Web application — Academic credentials and trust services

| # | Name | Description | Status (%) | Remark |
|---:|---|---|---:|---|
| 1 | QR-enabled marksheets | Generate PDF marksheets containing a QR code that resolves to a secure verification service. | 0% [ ] | QR must not expose personal/academic data directly; include opaque credential identifier and verification endpoint. |
| 2 | Digitally signed marksheets | Sign issued marksheets/credential payloads using managed institutional signing keys. | 0% [ ] | Define signer identity, signature format, timestamp, certificate chain, key custody, expiry and verification procedure. |
| 3 | Credential issuance lifecycle | Issue, deliver, reissue, supersede, suspend and revoke academic credentials with full provenance. | 0% [ ] | Bind issuance to approved result state and authorised registrar/examination approval. |
| 4 | Digital credential wallet | Provide student-controlled access to issued credentials and controlled presentation/sharing. | 0% [ ] | Evaluate interoperable wallet formats and avoid storing private signing keys in ordinary app storage. |
| 5 | Independent credential verifier | Allow employers, universities and other relying parties to verify authenticity and current status without ERP account access. | 0% [ ] | Privacy-preserving response, rate limiting, consent and anti-enumeration controls required. |
| 6 | Credential privacy and selective disclosure | Disclose only the claims necessary for a verification purpose where supported by the selected credential standard. | 0% [ ] | Define data minimisation and evaluate W3C Verifiable Credentials-compatible mechanisms. |
| 7 | Credential revocation/status | Publish a privacy-aware status mechanism and handle revoked, suspended, superseded or compromised credentials. | 0% [ ] | Define status freshness, reason disclosure, key compromise and reissuance procedures. |

### 32.6 Web application — Bulk data exchange

| # | Name | Description | Status (%) | Remark |
|---:|---|---|---:|---|
| 1 | Standard Excel/CSV import framework | Provide reusable bulk download/upload workflows on eligible master-data and transaction screens. | 50% [~] | Some import/export exists; standardise templates, schema versions, validation and permissions. |
| 2 | Import preview and validation | Validate headers, types, required fields, references, duplicates, tenant scope and business rules before commit. | 50% [~] | No silent partial writes; show row/column errors and downloadable error report. |
| 3 | Transactional bulk commit and rollback | Commit valid batches safely with idempotency, progress and recoverable failure handling. | 0% [ ] | Define all-or-nothing versus explicitly supported partial success per operation. |
| 4 | Bulk export and audit | Export filtered, authorised records with field minimisation and an audit trail. | 50% [~] | Protect PII, financial and examination data; enforce export limits and expiring downloads. |
| 5 | Mobile bulk operation policy | Expose only safe, lightweight import/export or review actions on mobile. | 0% [D] | Complex bulk operations remain Web-first; mobile can download approved reports where useful. |

### 32.7 Mobile application — Additional student/parent and staff journeys

| # | Name | Description | Status (%) | Remark |
|---:|---|---|---:|---|
| 1 | Student academic progression | Show current progression status, backlog, YD/promoted decision and next-term eligibility. | 0% [ ] | Read-only student view with clear institution policy explanation. |
| 2 | Student examination services | Show Mid-Term, Re-Mid-Term, EndSem, Re-EndSem and Summer Term schedules, hall tickets and released results. | 0% [ ] | Surface only assessments applicable to the student's programme/cohort. |
| 3 | Student scanned answer-book access | Request/view authorised scanned answer books where institutional policy permits. | 0% [ ] | Time-bound access, watermark and privacy controls required. |
| 4 | Student credential wallet | View and share issued marksheets/certificates and credential status. | 0% [ ] | Depends on credential issuance, wallet and verifier services. |
| 5 | Parent/guardian academic overview | View authorised attendance, results, progression and notices for linked student(s). | 0% [ ] | Guardian relationship and consent must be verified; student privacy and age policy apply. |
| 6 | Parent/guardian fee services | View assessed fees, fee-head outstanding breakup, payments, receipts and payment status. | 0% [ ] | Use the same authoritative ledger figures as student and admin views. |
| 7 | Parent/guardian communication | Receive notices, alerts and permitted communications from institution. | 0% [ ] | Consent, delivery preferences, retention and role-scoped access. |
| 8 | Faculty examiner services | View assigned practical/project/viva duties and submit permitted evaluation/attendance. | 0% [ ] | Do not expose confidential candidate data outside assignment scope. |
| 9 | GFM/TG/mentor mobile workspace | View assigned students, alerts, follow-ups and permitted interaction records. | 0% [ ] | Staff-only notes remain private and must not be exposed to student/guardian. |

### 32.8 Acceptance rules for academic policies

The following supplied policy labels are product requirements, not universal academic rules. Each institution must configure the applicable policy by programme, cohort, academic year and regulation version:

- **Fully Promoted:** student satisfies all configured progression criteria.
- **Promoted with Backlog:** student may progress while carrying specified failed/pending courses.
- **YD (Year Down):** student does not satisfy progression criteria and must repeat/complete the required academic year according to institutional rules.
- **Mid-Term:** supplied example passing threshold is 30%; configurable and not hard-coded.
- **Re-Mid-Term:** supplied example passing threshold is 40%; configure attempt and score replacement rules.
- **EndSem:** end-semester assessment and result workflow.
- **Re-EndSem:** repeat/reassessment workflow; supplied one-grade-down rule must be configurable and approved before activation.
- **Summer Term:** special term for eligible course completion/backlog/academic recovery, governed by institution rules.

Every calculation must preserve input marks, applied scheme version, rule evaluation, outcome, approver, publication state and correction history. A change to a rule must not silently alter already published results.

### 32.9 Status and delivery note

The additions above are scope-completion requirements. They must not be represented as implemented merely because a related module exists. Existing foundations (course structure, duty roster, GFM/TG/mentor assignment, budget management, question paper templates and bulk import/export) require feature-level gap analysis and acceptance testing. Newly introduced capabilities remain 0% until repository evidence and test/UAT results justify a status change.


---

# PART D — EDNERVE API PLATFORM (FIRST-CLASS PRODUCT COMPONENT)

## 33. API product definition and acceptance

The EdNerve API is a separately versioned, tested and deployable product component within OolaEdNerve. It owns authoritative business rules, persistence, workflow transitions, identity context, institution isolation, permissions, audit and integration boundaries. Web and Mobile clients must not independently implement authoritative financial, eligibility, merit, academic progression, examination or approval calculations.

| # | API product capability | Product acceptance requirements | Status |
|---:|---|---|---:|
| 1 | Versioned API contract | Document stable resource schemas, validation, response/error formats, pagination, filtering, sorting and compatibility policy. | [?] |
| 2 | Authentication and session APIs | Login, logout, current identity, token/session lifecycle, password setup/recovery and applicant authentication. | [~] |
| 3 | Institution context and tenancy | Resolve institution context on every protected request; enforce Design A (one tenant per institution) and organisation-unit scoping. | [~] |
| 4 | Authorisation enforcement | Enforce role/permission checks server-side for every endpoint and consequential action; deny by default. | [~] |
| 5 | Validation and domain errors | Consistent field errors, domain conflict errors, safe messages and stable error codes. | [?] |
| 6 | Audit and traceability | Record actor, institution, action, target, timestamp, correlation and before/after data where appropriate; protect audit integrity. | [~] |
| 7 | Idempotency and concurrency | Protect payment callbacks, bulk operations, approvals, allocation and other retryable writes from duplicate effects. | [?] |
| 8 | API documentation and discoverability | Maintain OpenAPI/Swagger or equivalent machine-readable contract, auth guidance and example requests. | [?] |
| 9 | Rate limiting and abuse protection | Apply endpoint-sensitive limits to login, applicant registration, verification, extraction, public tracking and public credential verification. | [~] |
| 10 | Health and readiness | Separate liveness from readiness; expose safe dependency status for database, queue, storage and critical integrations. | [~] |
| 11 | Observability | Structured logs, request/correlation IDs, metrics, exception reporting and actionable operational diagnostics without leaking secrets/PII. | [?] |
| 12 | Background processing | Queue long-running OCR, bulk imports, exports, notifications and report generation with retry/dead-letter visibility. | [?] |
| 13 | File and document service | Secure upload/download, MIME and content validation, size limits, malware scanning integration, access checks, retention and signed/expiring links. | [~] |
| 14 | Data lifecycle | Institution-aware retention, archival, correction, deletion/anonymisation and legal-hold rules. | [?] |
| 15 | Integration governance | Authenticated integrations, scoped credentials, webhook signatures, replay protection, retries and delivery logs. | [~] |
| 16 | Deployment and release safety | Environment configuration, secret management, migration safety, rollback/forward-fix, backup/restore and release evidence. | [?] |
| 17 | Performance and scale | Query/index review, pagination, N+1 prevention, caching policy, load targets and performance regression tests. | [?] |
| 18 | API client compatibility | Contract tests for Web/Mobile clients and deprecation policy for breaking changes. | [?] |
| 19 | Data import/export APIs | Reusable templates, validation, preview, staged commit, row errors, job progress and export controls. | [~] |
| 20 | API security assurance | Authentication, authorisation, tenant escape, mass assignment, injection, SSRF, file upload, replay and sensitive-data tests. | [~] |

**Status caution:** The supplied `ednerve-api` archive is a source snapshot. Its controllers, models, migrations, routes and services demonstrate implementation evidence, not proof that every workflow is complete, deployed, secure or production-verified. All API statuses above require fresh test and runtime evidence before promotion to complete/production.

## 34. API domain capability register — current source snapshot

The uploaded API source snapshot contains route/controller/model/migration foundations for the following domains. The presence of an endpoint or table is not feature-level completion. Each domain must be reconciled against UI workflows and the API test inventory.

| # | API domain | Evidence observed in supplied source snapshot | Required product-level verification |
|---:|---|---|---|
| 1 | Platform and institution administration | Institution, platform user/role/assignment/settings, school, academic unit and user controllers/models. | Institution onboarding transaction, hierarchy integrity, scoped admin operations, effective permissions and platform/institution separation. |
| 2 | Identity, access and account security | Auth, role, permission, user-role assignment, MFA, security alert/audit and activation components. | Full login/recovery/MFA/session lifecycle, step-up controls, least privilege, tenant boundary and negative authorisation coverage. |
| 3 | Admissions and applicant portal | Applicant registration/auth/password, public admission, application form, document extraction, qualifying routes, eligibility, merit, counselling, offers and payment endpoints. | Full applicant-to-enrolment workflow, OCR human review, payment reconciliation, merit approval/publication and production email. |
| 4 | Academic core | Academic sessions/units/sections/calendar, subjects, programmes, programme subjects, syllabus, prerequisites, electives and curriculum PDF import. | Versioned curriculum approval/publish, cohort applicability, course registration, academic calendar and data migration/import reconciliation. |
| 5 | Faculty and workload | Faculty and faculty workload controllers/models. | Faculty lifecycle, department assignment, workload rules, workload approval, timetable/exam linkage and staff self-service. |
| 6 | Timetable and attendance | Timetable, attendance, lesson-plan controllers/models. | Conflict validation, timetable publication, attendance correction/approval, leave impact and student/guardian visibility. |
| 7 | Student records and services | Student, student portal, leave, student records/artifacts, student service requests and identifier/PRN support. | Admission-to-student conversion, profile/document lifecycle, enrolment, status changes, certificates, service requests and alumni hand-off. |
| 8 | Examination and results | Exam scheduling, infrastructure, duty, duty swap, question bank, paper templates/approval, assessment schemes, ordinance, marks, results and revaluation. | Complete exam cycle, confidential paper handling, examiner assignment, evaluation, moderation, progression, publication and result correction audit. |
| 9 | Academic credentials | Credential issuance/verification controllers and credential/key services. | Signed credential issuance, key rotation/custody, revocation/status, QR privacy, verifier abuse controls and student wallet. |
| 10 | Finance | Fee heads/structures/dues/payments/refunds, finance accounts, periods, journals, budgets, finance operations and Razorpay webhook. | Reconciled student ledger, refund approval/posting, GL, period close, budget commitments, procurement/inventory/GST integration and webhook idempotency. |
| 11 | Notifications and communication | Notification, delivery, preference and template controllers/models plus domain events. | Channel adapters, delivery retry/failure handling, templates, consent/preferences, queue monitoring and audit. |
| 12 | Bulk data services | Bulk data registry, file service, definitions and import model/controller. | Schema versioning, preview, row-level validation, safe commit/rollback, deduplication, resumability and export governance. |
| 13 | Audit and operational health | Audit log, checkpoint/verify commands, system health controller and security audit services. | Operational dashboards, alerting, immutable evidence, restore drills and incident response runbooks. |

## 35. Missing and expansion modules — Web, Mobile and API scope

The following domains are added to avoid treating a higher-education ERP as complete while important institutional operations remain absent. These are product-scope additions, not claims that corresponding implementations already exist. The initial delivery remains a modular monolith; each domain should have a clear boundary and may be considered for future service extraction only after the architecture readiness criteria are met.

### 35.1 Human resources, employee lifecycle and payroll

| # | Capability | Required scope | Status |
|---:|---|---|---:|
| 1 | Employee master | Employee identity, employment type, department, designation, reporting line, joining/exit and service history. | 0% [ ] |
| 2 | Recruitment and hiring | Requisitions, approvals, vacancy publication, applications, shortlisting, interviews and offer/onboarding. | 0% [ ] |
| 3 | Employee onboarding/offboarding | Document collection, policy acknowledgement, asset/account provisioning checklist and clearance. | 0% [ ] |
| 4 | Attendance and leave | Staff attendance, shifts, leave types, balances, applications, approvals and holiday calendars. | 0% [ ] |
| 5 | Payroll processing | Salary structures, earnings, deductions, arrears, payroll runs, payslips and statutory configuration applicable to jurisdiction. | 0% [ ] |
| 6 | Employee benefits and reimbursements | Benefits, claims, approvals, supporting documents and finance posting. | 0% [ ] |
| 7 | Performance and appraisal | Goals, review cycles, competency evaluation, feedback and approval. | 0% [ ] |
| 8 | Training and development | Staff training catalogue, nominations, attendance, certification and development plans. | 0% [ ] |
| 9 | Employee self-service | Profile, payslips, leave, attendance, requests, notices and approved documents. | 0% [ ] |
| 10 | HR analytics and compliance | Headcount, vacancies, turnover, leave/payroll summaries and access-controlled statutory reports. | 0% [ ] |

### 35.2 Library and knowledge resource management

| # | Capability | Required scope | Status |
|---:|---|---|---:|
| 1 | Library catalogue | Books, journals, periodicals, e-resources, editions, copies, classification and metadata. | 0% [ ] |
| 2 | Acquisition and vendors | Recommendations, purchase requests, orders, receipt, invoices and accessioning linked to procurement. | 0% [ ] |
| 3 | Circulation | Member eligibility, issue, return, renewal, reservations, fines and lost/damaged items. | 0% [ ] |
| 4 | Digital library | Licensed e-books, journals, repositories and access entitlements; do not store unlicensed content. | 0% [ ] |
| 5 | Library membership | Student/staff membership, borrowing limits, blocks and clearance. | 0% [ ] |
| 6 | Library analytics | Circulation, overdue, collection utilisation and acquisition reports. | 0% [ ] |

### 35.3 Hostel and residential life

| # | Capability | Required scope | Status |
|---:|---|---|---:|
| 1 | Hostel and room inventory | Hostels, blocks, floors, rooms, beds, facilities, occupancy and maintenance status. | 0% [ ] |
| 2 | Applications and allocation | Eligibility, applications, priority rules, waitlists, allotment and acceptance. | 0% [ ] |
| 3 | Fees and deposits | Hostel/mess charges, deposits, concessions, collection, refunds and finance ledger integration. | 0% [ ] |
| 4 | Resident services | Check-in/out, visitor records, complaints, leave/outpass and emergency contacts. | 0% [ ] |
| 5 | Mess management | Meal plans, subscriptions, attendance/usage and vendor/stock linkage. | 0% [ ] |
| 6 | Hostel safety and administration | Warden workflows, incident records, emergency notices and restricted access to sensitive records. | 0% [ ] |

### 35.4 Transport and fleet management

| # | Capability | Required scope | Status |
|---:|---|---|---:|
| 1 | Fleet and vehicle register | Vehicle details, ownership/lease, permits, insurance, fitness, service and compliance dates. | 0% [ ] |
| 2 | Routes and stops | Route planning, stops, timings, capacity, service calendar and route versioning. | 0% [ ] |
| 3 | Student/staff transport allocation | Applications, eligibility, route/seat assignment, changes and cancellations. | 0% [ ] |
| 4 | Transport billing | Route/period-based charges, concessions, payments and finance reconciliation. | 0% [ ] |
| 5 | Driver and trip operations | Driver assignment, trip logs, attendance, incidents and vehicle inspection. | 0% [ ] |
| 6 | Safety and tracking integration | Optional GPS/alert integrations with consent, data minimisation and retention controls. | 0% [ ] |

### 35.5 Assets, facilities and maintenance

| # | Capability | Required scope | Status |
|---:|---|---|---:|
| 1 | Asset register | Asset category, tag, serial, location, custodian, acquisition, warranty and lifecycle status. | 0% [ ] |
| 2 | Asset allocation and movement | Issue/return, transfer, handover, physical verification and disposal approvals. | 0% [ ] |
| 3 | Depreciation and accounting linkage | Configurable depreciation policy, asset capitalisation and GL reconciliation. | 0% [ ] |
| 4 | Facilities and space register | Buildings, rooms, labs, classrooms, capacity, equipment and utilisation. | 0% [ ] |
| 5 | Maintenance requests | Work orders, priority, assignment, SLA, materials, cost and completion evidence. | 0% [ ] |
| 6 | Preventive maintenance | Recurring schedules, inspections, reminders and compliance history. | 0% [ ] |

### 35.6 Research, innovation and grants

| # | Capability | Required scope | Status |
|---:|---|---|---:|
| 1 | Research project lifecycle | Proposal, review, approval, milestones, deliverables, closure and repository links. | 0% [ ] |
| 2 | Grants and sponsored projects | Funding agency, grant budget, disbursements, utilisation, reporting and audit. | 0% [ ] |
| 3 | Ethics and compliance | Ethics submissions, committee decisions, renewals and controlled evidence. | 0% [ ] |
| 4 | Publications and patents | Publication metadata, author affiliations, patent disclosures and verification. | 0% [ ] |
| 5 | Research collaboration | MoUs, collaborators, industry projects, agreements and access controls. | 0% [ ] |
| 6 | Research analytics | Funding, outputs, impact and accreditation-ready evidence exports. | 0% [ ] |

### 35.7 Alumni and institutional advancement

| # | Capability | Required scope | Status |
|---:|---|---|---:|
| 1 | Alumni identity and cohort | Verified alumni profiles, graduation history, consent and communication preferences. | 0% [ ] |
| 2 | Alumni engagement | Events, reunions, mentoring, networking and volunteering. | 0% [ ] |
| 3 | Donations and fundraising | Campaigns, pledges, receipts, restrictions and finance reconciliation. | 0% [ ] |
| 4 | Alumni career network | Employer/opportunity sharing and opt-in mentorship. | 0% [ ] |
| 5 | Alumni outcomes | Employment, higher study and contribution surveys with verified provenance. | 0% [ ] |

### 35.8 Student welfare, grievance and discipline

| # | Capability | Required scope | Status |
|---:|---|---|---:|
| 1 | Grievance and case intake | Confidential submission, category, attachments, acknowledgement and tracking. | 0% [ ] |
| 2 | Committee and case workflow | Assignment, conflict-of-interest controls, hearing, action, appeal and closure. | 0% [ ] |
| 3 | Anti-ragging and safeguarding | Institution-configured reporting, restricted case access, escalation and statutory evidence. | 0% [ ] |
| 4 | Disciplinary proceedings | Notice, response, hearing, decision, appeal and controlled record retention. | 0% [ ] |
| 5 | Student counselling and wellbeing | Appointment/referral, minimal necessary records, confidentiality and emergency escalation. | 0% [ ] |
| 6 | Student clubs and activities | Clubs, societies, events, registrations, attendance, approvals and participation records. | 0% [ ] |

### 35.9 Institutional governance and committee management

| # | Capability | Required scope | Status |
|---:|---|---|---:|
| 1 | Committee register | Statutory/standing committees, membership, terms, tenure and responsibilities. | 0% [ ] |
| 2 | Meeting management | Calendar, agenda, attendance, minutes, resolutions and action items. | 0% [ ] |
| 3 | Policy and circular management | Draft, review, approve, publish, version, acknowledge and archive policies. | 0% [ ] |
| 4 | Delegation and approval matrix | Institution-defined authority limits, substitutions, maker-checker and escalation. | 0% [ ] |
| 5 | Compliance calendar | Statutory/accreditation deadlines, owners, evidence and reminders. | 0% [ ] |

### 35.10 Learning management and digital learning integration

| # | Capability | Required scope | Status |
|---:|---|---|---:|
| 1 | Course learning spaces | Course-linked learning spaces, enrolment synchronisation and role-aware access. | 0% [ ] |
| 2 | Learning content and resources | Links/files, versioning, accessibility and licensed content controls. | 0% [ ] |
| 3 | Assignments and submissions | Assignment instructions, deadlines, submissions, feedback and extensions. | 0% [ ] |
| 4 | Online assessment integration | Integrate approved assessment tools; preserve assessment identity and result provenance. | 0% [ ] |
| 5 | Learning analytics | Participation and completion indicators with transparent definitions and privacy controls. | 0% [ ] |
| 6 | Interoperability | Evaluate standards such as LTI/OneRoster where appropriate; avoid proprietary lock-in. | 0% [ ] |

### 35.11 Additional institutional domains — API, Web and Mobile

| # | Name | Description | Status (%) | Remark |
|---:|---|---|---:|---|
| 1 | LMS and assignments API | Course spaces, content metadata, assignment lifecycle, submissions, grading and feedback contracts for Web/Mobile clients. | 0% [ ] | Planned. |
| 2 | Feedback and surveys API | Survey templates, anonymity policy, response submission and aggregate reporting. | 0% [ ] | Planned. |
| 3 | Event management API | Event proposals, approvals, registration, attendance, venue and budget integration. | 0% [ ] | Planned. |
| 4 | HR and payroll API | Employee master, recruitment, leave, attendance, payroll, payslips and statutory reports. | 0% [D] | Deferred optional module. |
| 5 | Library API | Catalogue, acquisition, circulation, reservations, fines and digital entitlements. | 0% [D] | Deferred optional module. |
| 6 | Hostel API | Inventory, applications, allocation, resident services, mess and billing. | 0% [D] | Deferred optional module. |
| 7 | Transport API | Fleet, routes, stops, allocation, billing, trip and safety services. | 0% [D] | Deferred optional module. |
| 8 | Facilities and assets API | Room/facility inventory, asset lifecycle, maintenance and utilisation. | 0% [D] | Deferred optional module. |
| 9 | Research and grants API | Project, ethics, grant, utilisation, publication and patent services. | 0% [D] | Deferred optional module. |
| 10 | Alumni API | Verified alumni identity, engagement, events, donations and outcomes. | 0% [D] | Deferred optional module. |
| 11 | Grievance and discipline API | Confidential cases, assignment, hearings, decisions, appeals and retention. | 0% [ ] | Planned; sensitive-case security is mandatory. |
| 12 | Governance and committees API | Committee membership, meetings, agendas, minutes, resolutions and actions. | 0% [ ] | Planned. |
| 13 | Parent/guardian services API | Verified relationships, consent, delegated access and student-scoped read access. | 0% [D] | Deferred until identity/consent design is approved. |
| 14 | ID cards and credentials API | Card generation, QR verification, expiry, reissue and revocation. | [?] | Inspect current card capabilities before implementation claims. |
| 15 | Internal messaging API | Conversation membership, message delivery, attachments, read state and moderation. | 0% [ ] | Planned. |

## 36. Cross-domain capabilities and product-wide requirements

| # | Capability | Required scope | Status |
|---:|---|---|---:|
| 1 | Workflow and approvals engine | Configurable request/review/approve/reject/return/escalate flows, delegation, SLA and maker-checker. | [?] |
| 2 | Forms and configurable fields | Versioned forms, validation, conditional fields, controlled publication and data migration. | [~] |
| 3 | Document management | Classification, metadata, versioning, retention, access, watermarking and legal hold. | [~] |
| 4 | Search and global lookup | Permission-aware search across permitted people, records, documents and transactions. | [?] |
| 5 | Task and work queue | Assigned work, due dates, reminders, escalation, bulk triage and audit. | [?] |
| 6 | Calendar and event services | Institution, academic, exam, HR, committee and personal calendars with scoped visibility. | [~] |
| 7 | Template and communication centre | Versioned email/SMS/push/in-app templates, preview, localisation and delivery tracking. | [~] |
| 8 | Multi-channel integrations | Institution-configured SMS, email, push, payment, identity, video-conference and storage providers. | [?] |
| 9 | Localisation | Configurable language, date/time, number/currency formats and institution terminology. | [?] |
| 10 | Accessibility | WCAG 2.2 AA target for critical Web journeys and accessible mobile equivalents. | [?] |
| 11 | Privacy and consent | Purpose limitation, guardian relationship verification, consent, retention and access review. | [?] |
| 12 | Data governance | Data ownership, classification, lineage, quality, correction and export controls. | [?] |
| 13 | Backup and disaster recovery | Automated backups, restore drills, RPO/RTO targets and documented recovery ownership. | [?] |
| 14 | Configuration and feature rollout | Institution-scoped feature flags, staged rollout, compatibility and safe rollback. | [?] |
| 15 | Integration/API portal | External system registration, credentials, scopes, documentation, quotas and audit. | [?] |
| 16 | Analytics and dashboards framework | Shared metric definitions, filters, drill-down, exports and row-level security. | [?] |

## 37. Integration catalogue

Integrations are governed capabilities, not merely outbound HTTP calls. Each requires institution configuration, credential isolation, least privilege, monitoring, retry/idempotency, reconciliation, privacy review and documented failure behaviour.

| Integration | Required capability | Status |
|---|---|---:|
| Payment gateway | Razorpay order, verification, webhook signature, duplicate-event protection, refunds and settlement reconciliation. | [~] |
| Email delivery | Verification, password recovery, transactional and institutional communications, bounce/failure tracking. | [~] |
| SMS provider | OTP/alerts/transactional messages, template compliance, delivery receipts and opt-out where applicable. | 0% [ ] |
| Mobile push | Device registration, notification preferences, invalid-token cleanup and delivery tracking. | 0% [ ] |
| OCR/document AI | Image/PDF extraction, confidence, field provenance, user review, redaction and provider fallback. | [~] |
| Cloud/object storage | Private storage, signed URLs, lifecycle rules, encryption, backup and tenant-safe access. | [?] |
| Identity/SSO | Optional institutional SAML/OIDC integration, provisioning and deprovisioning. | 0% [ ] |
| LMS/virtual classroom | Standards-based course/user synchronisation and deep links. | 0% [ ] |
| Government/academic registries | Approved interfaces for academic identity, credentials and regulatory reporting where available. | 0% [ ] |
| Accounting/banking | Bank statement import, reconciliation and approved accounting export. | 0% [ ] |
| GPS/fleet | Optional vehicle telemetry and route alerts with privacy/retention safeguards. | 0% [ ] |

## 38. Product boundary, packaging and navigation guidance

1. **Web application:** institution administration, academic/finance/exam operations, configuration, approvals, reporting and complex bulk work.
2. **Mobile application:** applicant, student, parent/guardian, faculty/staff and selected administrator journeys; role-specific and privacy-aware.
3. **EdNerve API:** first-class platform component powering Web, Mobile, integrations and partner access. It is not represented as a generic end-user sidebar module.
4. **Institution modules:** each major domain should be independently permissioned, configurable and testable while sharing common identity, audit, workflow, documents and reporting capabilities.
5. **Optional modules:** HR/Payroll, Library, Hostel, Transport, Research, Alumni, LMS and other extensions may be licensed/activated by institution without breaking core workflows.
6. **No artificial microservices:** implement as a modular monolith initially. Domain boundaries and contracts must be maintained so later extraction is possible when operational scale, independent release cadence or ownership justifies it.
7. **No implied implementation:** new scope rows remain planned/unverified until API, Web, Mobile (where applicable), tests, security, deployment and UAT are evidenced.

## 39. Updated source-snapshot reconciliation and delivery rules

The supplied API archive was inspected for route declarations, API controllers, models, services and migration filenames. It shows substantial foundations in platform administration, identity/security, admissions, academic core, faculty/workload, student records, timetable/attendance, examinations, credentials, finance, notifications and bulk data. It does not, in this snapshot, provide a comparable dedicated domain implementation for HR/payroll, Library, Hostel, Transport, Research/Grants, Alumni, grievance/discipline, facilities/assets, governance committees or a full LMS. These are therefore recorded as planned scope, not marked implemented.

Before updating any status, perform a three-way reconciliation:
- **API:** route + controller/service + validation + policy/permission + persistence + tests;
- **Web/Mobile:** navigation + page/screen + API integration + states + role/permission handling + tests;
- **End-to-end:** real workflow, audit, notification, cross-module accounting/data reconciliation and institution UAT.

A database table, model, controller, route, sidebar item or test file alone is not sufficient evidence of a complete feature. Retain the existing status legend and release evidence register. Update the `tabular-checklist.md`, `plan.md`, `architecture.md`, `design.md` and test strategies when a newly approved module materially changes their scope or dependencies.


## 40. Latest API and Web source reconciliation — 23 December 2026

**Reviewed source archives:** `ednerve-api(1).zip` and `ednerve-web(4).zip`, supplied with this checklist. This is a static source review, not a fresh execution against the developer machine or MilesWeb production. No production status `[P]` is newly assigned by this review.

### 40.1 API — current source status

| Area | Latest source evidence | Updated assessment / remaining work |
|---|---|---|
| Platform, institution and organisation administration | Present in API routes/controllers/models/migrations. | Foundation exists. Complete transactional onboarding, scope/permission negative tests and production UAT. |
| Identity, RBAC, MFA and account security | Auth, user/role/permission, session/MFA/security/audit components are present. | Substantial implementation. Re-run the full authorization matrix and verify recovery, activation, session revocation and tenant isolation. |
| Admissions and applicant lifecycle | Registration/authentication, application, document extraction, qualifying routes, eligibility, merit, counselling, offers and payment components are present. | High coverage, but not closed: verify Admit → student account preparation → activation email, duplicate identity protection, applicant recovery/verification and end-to-end enrolment. Production mail delivery remains a UAT dependency. |
| Academic core and bulk data | Academic sessions/units/sections/calendar, programmes/subjects/curriculum and reusable bulk-data services are present. | Foundation exists. Verify import preview/commit/rollback, duplicate handling, curriculum approval/versioning and reconciliation. |
| Faculty, timetable, attendance and student records | Controllers and supporting models/migrations are present. | Verify complete staff/student lifecycle, timetable conflicts, attendance correction and service-request journeys. |
| Examination and credentials | Examination scheduling/infrastructure/duty, question bank, paper workflow, assessment, results/revaluation and credential components are present. | Broad implementation. Finish complete exam-cycle regression, confidential-paper controls, moderation, examiner assignment and credential lifecycle/key-custody verification. |
| Finance | Fee, payment/refund, accounting, periods, journals, budgets, finance operations and payment gateway components are present. | Foundation and substantial workflows exist. Reconcile student ledger/refunds/GL, test webhook idempotency and complete procurement, inventory and GST controls. |
| Notifications, audit and operations | Notification/delivery/template, audit/checkpoint, health and security services are present. | Verify production queue execution, retry/failed-job operations, email deliverability, alerting, backup/restore and actionable observability. |
| API contracts, documentation and compatibility | API routes and client-facing endpoints exist; no complete OpenAPI/contract evidence was established in this review. | Keep as an explicit platform work item: publish versioned OpenAPI, stable error/pagination conventions and Web/Mobile contract tests. |

**Source inventory:** 77 API controller files, 131 migration files and 46 backend test files were found in the supplied archive. These counts demonstrate repository breadth only; they do not establish that all tests pass or that all routes are production-ready.

**Test evidence:** Earlier project reports recorded successful API test runs (including a reported 316 passing tests / 2,257 assertions), but this review did not execute the current archive's PHP test suite. Treat that result as historical until rerun against this exact source snapshot and the target database configuration. Do not use `migrate:fresh` on production.

### 40.2 Web — current source status

| Area | Latest source evidence | Updated assessment / remaining work |
|---|---|---|
| Platform administration, institution settings and access | Navigation, pages and shared services exist for platform/institution administration, roles, permissions, security and audit. | Substantial UI coverage. Verify every route against API permissions and institution scope; finish production operational/health UAT. |
| Admissions and applicant/public portals | Institution admissions, public portal and authenticated applicant pages/services/tests are present. | Broad coverage. Close applicant registration, recovery, activation, application submission, document upload/extraction, Admit/account activation and email regressions. |
| Academic, faculty and student services | Academic, attendance, student and related shared-service areas are present. | Verify all CRUD and lifecycle screens against API contracts, empty/error/loading states and role-scoped actions. |
| Examinations | Question bank, paper templates/papers, exam setup/infrastructure, schemes, ordinances, results/duty-related screens are present. | Broad UI coverage. Current bundled build log reports unresolved TypeScript service/type-export errors in examination pages; fix and rerun build before treating this area as release-ready. |
| Finance | Finance configuration, fees, payments/refunds and accounting-related pages are present. | Substantial coverage. Complete refund workflow regression, ledger/GL reconciliation and procurement/inventory/GST integration tests. |
| Notifications and shared UI | Shared notification, API client, form, navigation and design-system components are present. | Verify consistent API error handling, delivery visibility, accessible controls and mobile-responsive behaviour. |
| Test coverage | 42 frontend test files are included in the archive. | Test inventory exists, but the bundled `result-test.txt` reports 34 files / 319 tests with 25 failures (294 passed). A more recent project report recorded 295/300 passing with five failures (two MFA clipboard tests and three Finance refund tests). These reports are inconsistent/stale relative to each other; rerun `npm test` on this exact archive and resolve the current failures. |
| Build and static quality | The archive includes `result-build.txt`. | The bundled build log reports TypeScript errors, including missing `ApplicantProfile` export and missing/mismatched examination service type exports (`ExamKind`, `ExamCentre`, `ExamRoom`, `ExamSession`, `GradingBand`, `Ordinance`, `AssessmentScheme`, question-bank types). Reconcile service contracts and rerun `npm run build` and `npm run lint`. |

**Source inventory:** 108 page `.ts/.tsx` files and 42 frontend test files were found in the supplied Web archive. These are source inventory counts, not proof of workflow completion.

### 40.3 Cross-platform release blockers before declaring the current baseline stable

1. **Web quality gate:** resolve the TypeScript errors in the bundled build log, then run `npm run build`, `npm run lint` and `npm test` against the exact current Web source. Record exact pass/fail totals and retain the logs.
2. **Admissions account lifecycle:** verify that both the Admit action and the separate Prepare Account & Send Activation action safely create/reuse the correct student identity, set `pre_enrolment_user_id`, and send one activation email. Prevent one applicant/application from being linked to another applicant's account.
3. **Production email:** verify the actual recipient, SMTP acceptance and inbox delivery for registration, verification, activation and password recovery. SMTP transport acceptance alone is not delivery confirmation. Check queue workers and failed jobs.
4. **Demo seeder safety:** keep demo data explicitly opt-in. Run only the intended demo seeder with `SEED_DEMO_USERS=true`; do not run the entire `DatabaseSeeder` in production unless every invoked seeder has been reviewed for production safety.
5. **API quality gate:** run the current PHP test suite and authorization/tenant-isolation tests in a safe test database. Record exact counts. Confirm migrations are safe and production-compatible; do not infer production readiness from source presence.
6. **Integration regression:** exercise at least one complete institution journey across API and Web for applicant → admission decision → account activation → student record → fee ledger, plus one examination-to-result journey.

### 40.4 Revised delivery priority — Storage foundation first, then External & Visiting Faculty

**Product-owner priority:** complete the shared file-storage and document-lifecycle capability in Section 4A before starting External & Visiting Faculty Management. This closes an important dependency for applicant admissions, student records, institution branding, generated credentials and external-person workflows.

| Order | Delivery item | Scope / exit criteria |
|---:|---|---|
| 1 | Shared file-storage foundation | Audit existing upload/download code, migrations, models and disk configuration; define public-safe versus private document classes; establish institution-scoped metadata, path conventions, versioning, audit and retention. |
| 2 | Institution branding and profile photos | Upload/replace/remove logo and profile photos; display institution branding consistently in the ERP and approved generated documents; validate image content and access. |
| 3 | Applicant document persistence and staff review | Persist uploaded documents and metadata; applicant can view/replace after login; authorised University Admin and Examination Officer can preview/download; preserve verification and replacement history. |
| 4 | Student document vault integration | Reuse the existing Student Document Vault and secure download authorization; avoid duplicate repositories. |
| 5 | Generated academic documents | Store versioned marksheets, transcripts and certificates privately from approved records/templates; support verification, reissue and revocation history. |
| 6 | Storage security, migration and UAT | Test tenant isolation, IDOR, unauthorized downloads, upload validation, storage failures, retention, backups and local/production filesystem configuration. Complete applicant → admission → student document journey. |
| 7 | External & Visiting Faculty Management | Begin the Academic faculty-engagement module using the now-established shared document service; deliver requirement/approval, profile/KYC, appointment, engagement allocation, session/clock-hour records, attendance linkage, claims and Finance workflow in phases. |

**Storage implementation rules:** keep public-disk content limited to institution logos and approved profile photos. Applicant documents, identity/qualification evidence, generated marksheets/certificates and examiner/faculty documents remain private and are served through authenticated, tenant- and record-scoped endpoints. Never store private academic records at publicly addressable paths merely to satisfy a single-folder convention.

**External Examiner Management remains partially implemented** as described in Section 12. Its remaining examiner workspace, attendance/verification, marks statement, document pack, honorarium, Finance and reports work should be scheduled after the shared storage foundation or alongside later Visiting Faculty phases where common services can be reused; it must not be represented as complete.

**External & Visiting Faculty scope:** CHB/clock-hour faculty, visiting faculty, adjunct professors, Professors of Practice and industry experts. Keep this separate from permanent employee records and from the deferred Training & Placement module. Reuse the external-person identity, secure portal, document service, notifications, audit and Finance primitives, but maintain distinct faculty engagement permissions and workflows.

**Definition of done for the next development item:** the shared storage service is secure and regression-tested before faculty onboarding begins; faculty engagement is institution-scoped; sensitive credentials/bank/KYC data are restricted and masked; approvals are maker-checker; verified teaching hours reconcile with approved allocations and attendance; claims are duplicate-safe and posted through Finance; and API/Web tests plus institution UAT pass. Keep the Laravel modular monolith; do not introduce microservices for this scope.

**Subsequent module order (subject to pilot priorities):** after storage and External & Visiting Faculty, resume the remaining External Examiner workflow and then HR & Employee Lifecycle/Payroll → Library → Hostel → Transport → Research & Grants → Alumni → Grievance/Student Welfare → Governance/Committees → LMS. Training & Placement remains explicitly deferred unless the product owner changes scope.

# PART E — PROGRESSIVE WEB APP (PWA) DELIVERY REGISTER

## 41. PWA product definition and scope

The PWA is an installable, mobile-capable delivery mode of the existing React + Vite + TypeScript `ednerve-web` application. It is not a separate frontend, a replacement for the React Native/Expo application, or an independent authorization layer. It shares Web routes, API contracts, domain behavior, design tokens and Laravel backend enforcement. PWA-specific capability must be tracked separately from responsive web and native mobile completion.

**Status rule:** all PWA-specific rows below begin as `[?]` or `0% [ ]` until the active repository, target browsers, automated tests and device/UAT evidence establish actual implementation. Existing responsive Web behavior must not be counted as PWA installability.

| # | Capability | Product acceptance requirements | Status | Remarks / future considerations |
|---:|---|---|---:|---|
| 1 | PWA architecture baseline | Confirm PWA is implemented within `ednerve-web`; retain one React/Vite codebase and existing API. | [?] | Inspect repository before selecting dependencies or changing build configuration. |
| 2 | Web App Manifest | Valid manifest with stable name/short name, start URL, scope, standalone display, theme/background colors and suitable orientation. | 0% [ ] | Keep app identity stable across releases. |
| 3 | Application icons | Versioned 192px and 512px icons, maskable icon, favicon and platform-appropriate assets. | 0% [ ] | Use approved OolaEdNerve brand assets; verify safe zones and icon rendering. |
| 4 | Installability | Browser install prompt where supported, contextual install guidance and iOS/iPadOS Add to Home Screen instructions. | 0% [ ] | Do not make installation mandatory or repeatedly prompt. |
| 5 | Standalone launch | Correct launch URL, route restoration, branding, safe-area behavior and browser fallback. | 0% [ ] | Deep links must re-authenticate and re-authorize. |
| 6 | Service-worker lifecycle | Narrow scope, production registration, update detection, waiting-worker UX, activation and recovery. | 0% [ ] | Avoid unexpected reload during data entry. |
| 7 | App-shell precaching | Cache only versioned static shell assets with deterministic invalidation. | 0% [ ] | Never precache private API payloads or documents. |
| 8 | Runtime cache policy | Explicit allowlist by resource class; no broad caching of authenticated responses. | 0% [ ] | Login, tokens, MFA, payments, uploads, downloads and sensitive records excluded. |
| 9 | Offline/connection UX | Online/offline/syncing/stale/failed states, last-updated time, retry and clear messaging. | 0% [ ] | Offline must not be represented as server-confirmed success. |
| 10 | Approved offline read access | Minimal institution-scoped read-only content with TTL, schema version and data classification. | 0% [ ] | Enable only after privacy and threat review; highly sensitive records remain online-only. |
| 11 | Private cache invalidation | Clear private cache on logout, account/institution change, permission refresh, expiry and authorization failure. | 0% [ ] | Shared-device and multi-account testing required. |
| 12 | Offline write queue governance | Per-operation approval, idempotency, expiry, conflict handling, replay authorization, audit and user-visible queue state. | 0% [ ] | Disabled by default; finance, admissions submission, marks/results and approvals online-only unless separately approved. |
| 13 | Synchronization UX | Foreground retry, pending/succeeded/failed states, duplicate prevention and safe discard. | 0% [ ] | Background Sync is optional and cannot be the only sync mechanism. |
| 14 | Responsive mobile shell | Role-aware mobile navigation, touch-friendly controls, safe areas and keyboard-aware forms. | 0% [ ] | Preserve desktop Web experience and existing design system. |
| 15 | Camera and document capture | User-initiated camera/file selection with accessible fallback and existing server validation. | 0% [ ] | File policy and private document authorization remain API-enforced. |
| 16 | Web push notifications | Explicit consent, subscription lifecycle, preferences, revocation and privacy-safe payloads. | 0% [ ] | Push is a prompt only; opening requires fresh authentication and authorization. |
| 17 | Deep links and notification routing | Route to intended workflow, handle expired sessions and verify resource access. | 0% [ ] | Never expose resource data from notification payload alone. |
| 18 | Browser capability fallback | Feature detection for install, push, camera, storage and background sync. | 0% [ ] | Document supported browser/OS matrix and graceful degradation. |
| 19 | PWA security and privacy | HTTPS, CSP review, worker scope, cache poisoning controls, data minimization and retention. | 0% [ ] | No secrets in Vite build variables or browser storage. |
| 20 | Update and rollback | Safe asset versioning, stale-worker recovery, obsolete-cache purge and rollback/disable procedure. | 0% [ ] | Verify Cloudflare Pages cache headers and SPA fallback. |
| 21 | Accessibility | WCAG 2.2 AA target for critical flows, keyboard/screen reader support and touch targets. | 0% [ ] | Test installed and browser modes. |
| 22 | Performance and resilience | Core Web Vitals budgets, lazy loading, offline startup and poor-network behavior. | 0% [ ] | Establish measurable budgets after baseline profiling. |
| 23 | Automated and manual testing | Manifest, service-worker, cache, auth, tenancy, offline, update, browser and regression tests. | 0% [ ] | Add tests to existing Web test strategy; do not infer coverage from build success. |
| 24 | Production verification | HTTPS, install, update, rollback, cache invalidation and user acceptance evidence on target devices. | 0% [ ] | Mark `[P]` only with production evidence and named environment/build. |

## 42. PWA security, tenancy and data rules

1. Laravel remains authoritative for authentication, permissions, institution isolation, validation and all consequential state transitions.
2. One tenant remains one university or college. Browser cache keys and offline records must never permit cross-institution disclosure.
3. Service workers are delivery/cache mechanisms, not security boundaries. Every API request and queued replay must be authorized by the backend.
4. Never store API secrets, passwords, MFA secrets or bearer/refresh tokens in ordinary localStorage or IndexedDB. Browser storage is not a secure vault.
5. Private data must have a documented classification, purpose, TTL, invalidation and purge policy. Default to no offline storage for sensitive personal, financial, academic, examination and admission data.
6. No sensitive mutation may be queued merely because the browser supports Background Sync. Each queued operation requires explicit product, security and domain approval, idempotency and conflict semantics.
7. Web Push payloads must be privacy-safe and must not grant access. Deep links always re-check authentication and authorization.
8. Use HTTPS, restrictive CSP, minimal service-worker scope, reviewed dependencies and safe cache headers. Do not cache API error pages or authentication redirects as application data.
9. Shared-device logout, account changes, institution context changes, permission changes and session expiry must invalidate private client state.
10. Browser-specific capabilities must degrade gracefully; do not claim native Expo parity.

## 43. PWA test and release gates

- [ ] Manifest validates and installability is verified on the supported browser/device matrix.
- [ ] Service worker controls only the intended application scope and precaches only approved static assets.
- [ ] Authenticated API, private documents and sensitive mutations are excluded from broad caching.
- [ ] Logout, session expiry, account changes and permission changes invalidate private cached state.
- [ ] Offline UI clearly distinguishes cached, pending, failed and server-confirmed states.
- [ ] No unsafe offline mutation is enabled; any approved queue passes idempotency, conflict, authorization and audit tests.
- [ ] Service-worker update, refresh safety, cache migration and rollback/disable procedures are tested.
- [ ] Android Chrome, installed Android PWA, iOS/iPadOS Home Screen mode, Safari, tablet and desktop behavior are recorded.
- [ ] Accessibility, performance, security and tenant-isolation tests pass.
- [ ] Production deployment and institution UAT evidence are recorded separately from local verification.

## 44. PWA roadmap and enhancement policy

Deliver in dependency order: (1) repository and browser baseline audit; (2) manifest, icons and installability; (3) service worker and static app-shell caching; (4) responsive mobile shell; (5) safe connectivity and read-only offline support; (6) update/rollback and hardening; (7) optional camera, push and background capabilities; (8) individually approved offline workflows. Advanced capabilities must not delay the secure installable foundation.

The PWA and Expo application may share API contracts, domain types and acceptance semantics, but platform-specific storage, navigation, push and device integration remain separate. Do not create duplicate PWA-specific implementations of domain rules. New paid providers, infrastructure or services require Product Owner approval.

## 45. External & Visiting Faculty — CHB and academic engagement

This capability manages visiting faculty, adjunct professors, Professors of Practice and industry experts engaged for clock-hour, course, module, workshop or other institution-approved academic assignments. It is distinct from External Examiner Management, although both use the shared external-person portal and common document services.

### 45.1 Scope and online workflows

| # | Capability | Product acceptance requirements | Status | Remarks |
|---:|---|---|---:|---|
| 1 | External/visiting faculty directory | Maintain profile, contact, expertise, affiliation, engagement category, availability and status. | 0% [ ] | Do not treat a short-term engagement as a permanent employee record. |
| 2 | Requirement and justification | HoD creates a subject/skill-gap request with syllabus, proposed hours, period, rate basis and justification. | 0% [ ] | Route to Principal/Dean or configured authority for approval. |
| 3 | Credentials and KYC | Collect CV, qualification/experience evidence, PAN and bank details through secure, access-controlled upload. | 0% [ ] | Aadhaar collection must be optional and only where a lawful, necessary institutional process requires it; mask/restrict sensitive identifiers. |
| 4 | Appointment/invitation and acceptance | Generate institution-branded appointment letter with academic period, course, approved hours, rate and terms; capture acceptance. | 0% [ ] | Version and retain issued/accepted documents. |
| 5 | Engagement and workload allocation | Assign faculty to programme, subject, section, batch, academic session and approved hours. | 0% [ ] | Prevent duplicate/overlapping allocations and exceedance of approved hours. |
| 6 | Teaching/session plan | Enter topic-wise teaching plan mapped to syllabus and planned clock hours. | 0% [ ] | HoD review and plan revision history. |
| 7 | Session-wise clock-hour log | Record date, start/end, actual hours, topic, class/batch and evidence; faculty submits and authorised coordinator/HoD verifies. | 0% [ ] | Derive duration; disallow overlapping sessions and unapproved excess hours. |
| 8 | Student attendance linkage | Capture or link student attendance for the session and obtain required faculty/coordinator verification. | 0% [ ] | Reuse existing Attendance service; do not create a conflicting second attendance ledger. |
| 9 | Course file and learning evidence | Upload/link lecture notes, slides, cases, assignments, question papers and evaluation evidence. | 0% [ ] | Apply private storage, versioning, retention and role-scoped access. |
| 10 | Student feedback | Collect configured end-of-module/semester feedback and provide privacy-safe summaries to authorised reviewers. | 0% [ ] | Protect respondent identity where feedback policy requires anonymity. |
| 11 | Consolidated clock-hour statement | Reconcile verified session logs with approved teaching plan, timetable and allocated hours. | 0% [ ] | HoD certifies; exceptions require reason and approval. |
| 12 | Honorarium claim | Generate monthly/semester claim from verified hours and effective-dated rate rules; add approved conveyance/allowances. | 0% [ ] | Prevent claims for unverified or already settled hours. |
| 13 | Approval and Finance settlement | Route claim through HoD/Principal/Accounts as configured; post approved payable and record payment/TDS references. | 0% [ ] | Finance remains authoritative for accounting and payment. |
| 14 | Accreditation and audit reports | Export engagement, credentials, teaching hours, attendance, feedback, claims and payment evidence for authorised NAAC/NBA/audit use. | 0% [ ] | Report source, period, approval and document version; do not imply accreditation compliance automatically. |

### 45.2 Shared external-person portal and roles

- Use invitation-based account activation. Do not provide open public registration for these roles.
- Define distinct least-privilege roles such as `external_examiner` and `visiting_faculty`. Adjunct Professor, Professor of Practice and Industry Expert should normally be engagement categories/profile classifications, not separate roles unless a real permission difference is required.
- A person may hold both roles only through separately approved role assignments and scoped engagements. Do not create a multi-tenant user switcher; preserve the rule that one tenant is one institution.
- External users see only their own profile, active engagements/assignments, required forms, submissions, notices and permitted claim/payment status.
- Institution administrators create and revoke invitations/assignments; backend policies remain authoritative for every endpoint and file download.
- Use MFA or appropriate step-up verification for sensitive actions, short-lived invitation links, account recovery, session revocation and complete access audit.

### 45.3 Common forms and document-template service

Provide versioned institution-configurable templates for requirement notes, profiles, appointment/acceptance letters, session logs, attendance/absentee reports, marks statements, duty certificates, feedback/scrutiny reports, clock-hour statements and honorarium/TA-DA claims. Each template must support configurable fields, required attachments, validation, generated PDF, signatures/acknowledgements, approval routing, effective dates, institution branding and archival.

The online form is the primary data-entry record. Generated PDF is a controlled snapshot of the submitted/approved version, not a separate source of truth. Any material change after signature/approval creates a new version and invalidates affected sign-offs. Support electronic acknowledgement and uploaded/scanned signatures according to each institution's approved policy; do not assume every scanned signature is a legally valid digital signature.

### 45.4 Recommended sidebar placement

Use the existing role- and permission-driven institution sidebar:

| Sidebar area | Expandable group | Menu item | Intended audience |
|---|---|---|---|
| Examination | External Examiner Management | External Examiners | Institution Examination Cell, authorised HoD/Dean and exam administrators. |
| Academic | Faculty Engagement | External & Visiting Faculty | Institution Admin, HoD/Dean, authorised academic/HR/accounts staff. |
| External-person workspace | Role-specific portal navigation after login | My Examination Assignments / My Teaching Engagements / My Documents / My Claims | External Examiner and Visiting Faculty; show only the applicable role's tasks. |

The supplied Web navigation snapshot already contains a separate collapsible **EXTERNAL EXAMINER MANAGEMENT** group inside **Examination**, with the **External Examiners** item. Retain this placement as a separate group, not nested under Examination Operations. Add a new collapsible **FACULTY ENGAGEMENT** group under **Academic**, with **External & Visiting Faculty** as its first item. Keep it separate from the permanent Faculty Workload/Faculty records and from Training & Placement. The external person's portal should be a role-specific workspace, not an institution-admin sidebar entry exposed to every user.

### 45.5 Delivery plan and dependencies

| Phase | Shared foundation / External Examiner deliverables | External & Visiting Faculty deliverables | Exit criteria |
|---:|---|---|---|
| 0 — Baseline and design | Audit current API/Web code, permissions, roles, existing examiner models, routes and tests; define common external-person identity and engagement boundaries. | Confirm CHB/visiting categories, approval authority and institution policy variations. | Approved data model, route map, permission matrix and migration plan; preserve existing examiner data. |
| 1 — Identity and portal | Invitation, activation, role assignment, profile, secure login, own-assignment workspace and access revocation. | Reuse portal; faculty engagement dashboard and profile completion. | Cross-tenant/IDOR tests, role isolation, invitation expiry/replay tests and working external login. |
| 2 — Common forms and documents | Versioned form templates, uploads, generated PDFs, signatures/acknowledgements, notifications and audit. | Requirement note, credentials/KYC, appointment and acceptance forms. | Online forms work end-to-end; access, retention and document-version rules tested. |
| 3 — Examination workflow | Nomination/approval, assignment, schedule, attendance, joint verification, marks statement and post-exam document pack. | — | Examiner can complete assigned workflow online; institution verifies and freezes final records. |
| 4 — Academic engagement and CHB | — | Engagement approval, teaching plan, session log, attendance linkage, course-file evidence and feedback. | Verified hours reconcile with approved allocations and academic attendance. |
| 5 — Claims and Finance | Examiner honorarium/TA-DA claim, approvals and Finance settlement. | Clock-hour statement, honorarium claim, approvals and Finance settlement. | Duplicate-safe Finance posting, maker-checker, payment/TDS references and audit reconciliation. |
| 6 — Reports and rollout | Examiner workload, document completion, claims and payment reports; institution pilot/UAT. | CHB hours, faculty engagement, feedback and accreditation/audit evidence reports; institution pilot/UAT. | API/Web tests, role-based UAT, migration/rollback evidence and production sign-off. |

### 45.6 Key business and security controls

1. Institution-specific templates, rates, approval chains and document checklists; do not hard-code JSPM/SPPU policy as universal.
2. Rate masters must be effective-dated and retain the exact rate/basis applied to each claim.
3. Verified sessions/hours are the source for CHB claims; changes require reason, re-verification and audit.
4. Separate academic verification, claim approval and payment execution. No user may approve their own claim or mark it paid without the authorised Finance action.
5. Prevent duplicate claims, overlapping sessions, over-allocation and duplicate Finance posting using database constraints/idempotency where applicable.
6. Sensitive KYC/bank records require encryption where supported, field masking, restricted access, access logging and retention/deletion policy. Do not expose PAN/Aadhaar/bank details to general academic users.
7. Every assignment, form, document, signature, approval, claim and payment status change must record actor, timestamp, reason and version.
8. Use existing Attendance, Notifications, Document Management, RBAC, Audit and Finance services rather than duplicating ledgers or creating microservices.
9. External users must never gain access to other examiners/faculty, student records or institution-wide reports unless separately authorised for a specific task.
10. Accreditation reports are evidence exports; they do not by themselves certify NAAC/NBA compliance.

