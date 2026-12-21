# OolaEdNerve — Detailed Product Module & Feature Checklist

**Status date:** 18 December 2026 (updated with latest reported Finance and Applicant Portal progress)  
**Scope:** Product modules and user-facing/business capabilities only. This checklist intentionally excludes engineering phases, Git/source-control tasks, deployment procedures and defect-management tasks.

## How to read this checklist

- **Status (%)** is an approximate feature-delivery estimate based on the available project progress history; it is not a fresh source-code or production audit.
- `[P]` = reported/verified in production; `[L]` = implemented and locally verified; `[~]` = partially delivered or awaiting important verification; `[D]` = deferred; `[ ]` = not implemented.
- A 100% local implementation status does not automatically mean production readiness. Remarks identify remaining verification where known.
- Deferred features are listed to preserve the wider product roadmap; they are not necessarily part of the current pilot commitment.

## 1. Platform & Institution Administration

| # | Features | Status (%age) | Remarks |
|---:|---|---:|---|
| 1 | Platform dashboard | 95% | [L] Core administration dashboard is present; confirm production parity. |
| 2 | Institution directory and institution profile | 95% | [L] Institution records and profile management are implemented. |
| 3 | Institution configuration and settings | 95% | [L] Core configuration screens and APIs are present; verify all settings in production. |
| 4 | Institution user management | 95% | [L] User administration is implemented; verify lifecycle and access restrictions. |
| 5 | Role catalogue | 95% | [L] Institution role catalogue is available; platform team maintains role definitions. |
| 6 | Role assignments | 95% | [L] Institution administrators can assign roles; verify least-privilege enforcement. |
| 7 | Organisation units and institutional hierarchy | 95% | [L] Core organisation hierarchy is implemented. |
| 8 | System health and operational overview | 90% | [L] Core health/overview capability exists; operational checks remain. |
| 9 | Audit logs and institution-level administration | 90% | [L] Audit and administration surfaces exist; confirm coverage and production behaviour. |

## 2. Security & Access

| # | Features | Status (%age) | Remarks |
|---:|---|---:|---|
| 1 | Account security settings | 80% | [L] Security page with MFA enrolment, sessions, alerts, and audit integrity; recovery code regeneration added; frontend tests cover all sections (17 tests). |
| 2 | TOTP authenticator enrolment and recovery | 85% | [L] Enrolment, confirm, disable, and recovery code regeneration implemented with server-side enforcement and frontend tests. |
| 3 | MFA enforcement for privileged actions | 85% | [L] `mfa.privileged` middleware enforced on all sensitive write routes; server-side verification via MfaTest (8 tests); token revocation audited. |
| 4 | Active session listing | 85% | [L] Token listing with current device flag; frontend tests cover listing and metadata. |
| 5 | Session revocation | 80% | [L] Single and bulk session revocation with audit logging; frontend tests verify revocation. |
| 6 | Security alerts and acknowledgement | 85% | [L] Alert listing, acknowledgement, and unacknowledged count; frontend tests cover all flows. |
| 7 | Privileged access policy and role restrictions | 85% | [L] Role-based access controls verified; institution isolation enforced; MFA gate on privileged endpoints tested. |
| 8 | Security audit trail | 85% | [L] Audit chain verification, checkpoint signatures, and tamper detection; token revocation events audited. |

## 3. Academic Core

| # | Features | Status (%age) | Remarks |
|---:|---|---:|---|
| 1 | Academic session management | 100% | [L] Core academic session workflows are implemented and locally verified. |
| 2 | Faculties, schools and departments | 100% | [L] Academic organisation hierarchy is implemented. |
| 3 | Academic units and organisational mapping | 100% | [L] Core unit mapping is implemented. |
| 4 | Programme catalogue | 100% | [L] Programme management is implemented. |
| 5 | Subject catalogue | 100% | [L] Subject management is implemented. |
| 6 | Programme-subject mapping and prerequisites | 100% | [L] Programme subject mapping is implemented. |
| 7 | Curriculum and syllabus management | 100% | [L] Core curriculum and syllabus workflows are implemented. |
| 8 | Curriculum versioning | 100% | [L] Version controls are present; production verification remains partial. |
| 9 | Curriculum review, approval and publication | 100% | [L] Draft/review/approval/publication lifecycle is implemented. |
| 10 | Sections and batches | 95% | [L] Core management is implemented; known refresh/reactivation gaps remain. |
| 11 | Course registration and electives | 95% | [L] Core workflows are present; verify edge cases and lifecycle transitions. |
| 12 | Academic calendar | 95% | [L] Core calendar capability is present; remaining lifecycle checks remain. |
| 13 | Faculty workload | 95% | [L] Core workload capability is present; verify calculations and operational use. |
| 14 | Lesson plans | 95% | [L] Core lesson-plan capability is present; remaining usability checks remain. |

## 4. Admissions

| # | Features | Status (%age) | Remarks |
|---:|---|---:|---|
| 1 | Intakes, application windows and programme capacity | 100% | [P] Core intake setup is reported live and verified. |
| 2 | Eligibility rules configuration | 90% | [L] Core eligibility and programme-specific qualifying-route workflows are implemented; final end-to-end Admissions UAT remains. |
| 3 | Programme- and route-specific qualifying-subject master | 100% | [L] Backend, database, frontend management and applicant pre-population are implemented; CRUD, tenant isolation, validation and authorization are covered by feature tests. |
| 4 | Applicant registration and identity creation | 95% | [L] Account-based registration and identity creation are implemented; final end-to-end production UAT remains. |
| 5 | Email verification and resend | 85% | [~] Verification and resend workflows are implemented; confirm applicant-specific production delivery and expired-link behaviour during UAT. |
| 6 | Applicant account activation | 90% | [L] Activation workflow is implemented; verify resend and expired-link/recovery edge cases during UAT. |
| 7 | Applicant password setup and reset | 90% | [L] Password setup/reset workflows are implemented; complete applicant-specific delivery and token-lifecycle UAT. |
| 8 | Applicant login and authenticated session | 90% | [L] Core login and authenticated workspace are implemented; final browser/API end-to-end UAT remains. |
| 9 | Applicant workspace and profile | 90% | [L] Applicant workspace/profile workflows are implemented; final ownership and tenant-isolation UAT remains. |
| 10 | Application creation and draft saving | 95% | [L] Application creation and draft saving are implemented; final end-to-end regression remains. |
| 11 | Application submission and validation | 90% | [L] Submission and required-field/document validation are implemented; complete end-to-end UAT remains. |
| 12 | Qualification details and subject-wise marks capture | 90% | [L] Qualification capture and qualifying-route pre-population are implemented; validate representative applicant data during UAT. |
| 13 | Document upload, replacement and persistence | 90% | [L] Image/PDF upload, replacement and persistence workflows are implemented; final end-to-end UAT remains. |
| 14 | Document OCR/extraction and form pre-population | 85% | [~] AI extraction and pre-population are implemented; validate extraction accuracy, review-before-save and fallback behaviour in UAT. |
| 15 | Document verification and return-to-applicant workflow | 90% | [L] Verification and return workflows are implemented; final state-transition and audit UAT remains. |
| 16 | Application review and decision workflow | 90% | [L] Application review and decision workflows are implemented; final role/transition UAT remains. |
| 17 | Application status history and audit | 90% | [L] Application history and audit events are implemented; confirm complete event coverage during end-to-end UAT. |
| 18 | Merit preparation and calculation | 90% | [~] Merit generation, approval and publication are implemented and covered by feature tests; product-owner manual validation of generation, approval and publication remains. |
| 19 | Merit data import/export and reconciliation | 90% | [L] CSV template, dry-run preview, commit, duplicate detection and unverified-applicant rejection are implemented and tested; include in final UAT. |
| 20 | Tie-breaking and selection lists | 95% | [L] Configurable tie-break priorities, selection finalization, selected/waitlisted statuses, reservation/capacity handling and selection UI are implemented and covered by focused tests; final UAT remains. |
| 21 | Applicant-to-student enrolment and PRN allocation | 100% | [L] Transactional applicant-to-student linkage and PRN issuance are implemented and locally verified; include the complete production journey in final UAT. |
| 22 | Public application tracking | 100% | [L] Backend API, frontend status page and feature tests are implemented; institution scoping, case-insensitive application lookup and DOB matching are verified. |
| 23 | Legacy anonymous-submission path and controlled cutover | 100% | [L] Anonymous submission retired with 410 `ACCOUNT_REQUIRED` response; public tracking is read-only (application number + DOB). Cutover behaviour verified by tests. |

## 5. Student Records & Lifecycle

| # | Features | Status (%age) | Remarks |
|---:|---|---:|---|
| 1 | Student profile and demographic records | 100% | [L] Core student records are implemented. |
| 2 | Programme and academic-session enrolment | 100% | [L] Enrolment workflows are implemented. |
| 3 | Student lifecycle/status management | 100% | [L] Core lifecycle capability is implemented. |
| 4 | Student 360 view | 100% | [L] Tenant-scoped consolidated student view is implemented. |
| 5 | Student record history and scoped audit | 100% | [L] Record history and audit events are locally verified. |
| 6 | Student document vault | 100% | [L] Private storage, review and authenticated access are implemented and exercised. |
| 7 | Student document download audit | 100% | [L] Authenticated download and audit are implemented. |
| 8 | Student certificate issue | 100% | [L] Certificate issuance is implemented. |
| 9 | Student certificate download and revocation | 100% | [L] Authorised download and revocation are implemented. |
| 10 | SGPA/CGPA aggregation | 100% | [L] Credit-weighted calculation and attempt replacement rules are covered by tests. |
| 11 | Student/alumni self-service portal | 0% | [D] Deferred beyond the current pilot scope. |

## 6. Finance

| # | Features | Status (%age) | Remarks |
|---:|---|---:|---|
| 1 | Fee heads and fee categories | 100% | [L] Core fee setup is implemented. |
| 2 | Fee structures and fee allocation | 100% | [L] Setup/allocation workflows have API and frontend coverage. |
| 3 | Student fee ledger | 100% | [L] Term-wise ledger is implemented. |
| 4 | Fee dues, paid amount and outstanding balance | 100% | [L] Balance views are implemented. |
| 5 | Manual payment recording | 100% | [L] Manual payment workflow is implemented. |
| 6 | Payment receipts | 100% | [L] Receipt generation/view is implemented. |
| 7 | Student fee-adjustment request | 100% | [L] Request and approval workflow reported tested by the product owner. Latest review-table CSS was consolidated and refined to wrap Reason text, compact the Revised Payable column and keep actions together; final browser confirmation of all three action buttons on one row is still required. |
| 8 | Lump-sum settlement proposal | 100% | [L] Tested and verified by the product owner. |
| 9 | Institutional fee-adjustment approval | 100% | [L] Tested and verified by the product owner; latest table layout refinement requires final browser confirmation. |
| 10 | MFA-gated fee-adjustment approval | 100% | [L] Tested and verified by the product owner. |
| 11 | Fee adjustment ledger and audit trail | 100% | [L] Implemented and tested by the product owner; original/adjusted amounts, reasons, approver and audit history verified. |
| 12 | Notifications for fee-adjustment decisions | 100% | [P] Implemented and tested by the product owner; student/officer notifications, delivery history and production email delivery verified. |
| 13 | Refund processing | 90% | [~] Full/partial student-initiated requests, refundable-balance validation, reason-code selection, separate approval, MFA-gated processing, audit and notifications are implemented. Student Fees UI consolidates lump-sum/fee-reduction and refund requests; payment history provides receipt printing instead of a per-receipt refund action. Remaining: browser UAT and full/partial refund regression with synthetic data. |
| 14 | Accounting & General Ledger | 75% | [L] Phase 1 implementation supplied: chart of accounts, financial periods, balanced journals, posting controls and trial balance. API test suite passed per product-owner report; production reconciliation and accounting UAT remain. |
| 15 | Budget Management | 75% | [L] Phase 1 implementation supplied: budget plans, allocations, submission and maker-checker approval. API test suite passed per product-owner report; budget-cycle UAT and variance controls remain. |
| 16 | Procurement & Supplier Management | 65% | [L] Phase 2 implementation supplied: suppliers, purchase requisitions, approval, purchase orders, approval and goods receipt. Run FinanceOperationsTest and verify maker-checker, partial receipt, over-receipt and institution isolation before sign-off. |
| 17 | Stock Inventory Management | 65% | [L] Phase 2 implementation supplied: item/warehouse masters, stock balances, goods-receipt movements and controlled adjustments with negative-stock protection. Run API regression and verify valuation, stock issue/return and reconciliation workflows; those extended workflows remain. |
| 18 | GST Management | 55% | [L] Phase 2 implementation supplied: GST document capture, CGST/SGST/IGST totals and input/output tax summary. GST return generation, statutory validations, credit/debit note treatment, HSN/SAC reporting and official-format reconciliation remain. |
| 19 | Payment gateway integration | 85% | [~] Razorpay order creation, payment verification and webhook handling exist for applicant and student fee payments; frontend tests cover checkout, verification and failure states. Remaining: browser-based test-mode validation of admission-fee card and UPI flows, duplicate/cancel/failure/webhook/receipt/ledger scenarios, and production verification with live credentials and real UPI only after explicit approval. |
| 20 | Finance request-review table usability | 90% | [~] Existing `finance.css` was consolidated rather than layered with repeated overrides. Reason wrapping and compact column sizing are addressed; final browser verification that Approve, Reject and Audit History all fit on one row without horizontal scrolling remains. |

## 7. Timetable & Attendance

| # | Features | Status (%age) | Remarks |
|---:|---|---:|---|
| 1 | Timetable setup and configuration | 100% | [L] Core timetable workflows are implemented. |
| 2 | Timetable grid and scheduling | 100% | [L] Grid/scheduling capability is implemented. |
| 3 | Faculty timetable | 100% | [L] Faculty timetable view is implemented. |
| 4 | Class registers | 100% | [L] Class register capability is implemented. |
| 5 | Student attendance marking | 100% | [L] Period-level attendance is implemented. |
| 6 | Attendance summaries and reports | 100% | [L] Attendance summaries are implemented. |
| 7 | Attendance integration with examination eligibility | 100% | [L] Core integration is implemented; holiday-aware behaviour needs verification. |

## 8. Question Bank & Paper Setting

| # | Features | Status (%age) | Remarks |
|---:|---|---:|---|
| 1 | Question bank management | 100% | [L] Core question authoring and management are implemented. |
| 2 | Question categorisation and classification | 100% | [L] Categorisation capability is implemented. |
| 3 | Paper templates | 90% | [L] Core templates exist; verify template edge cases. |
| 4 | Question paper authoring | 90% | [L] Core authoring workflow exists. |
| 5 | Paper review and approval | 90% | [L] Approval workflow exists; verify role restrictions. |
| 6 | Confidential-paper access controls | 80% | [L] Confidential flag added to question papers; access restricted to institution admins for confidential papers; audit logging on paper access; manual UAT remains. |
| 7 | Print/export watermark controls | 85% | [L] CSS-based watermark (DRAFT/CONFIDENTIAL) implemented on question paper print page with on-screen toggle; manual UAT remains. |

## 9. Examination & Grading

| # | Features | Status (%age) | Remarks |
|---:|---|---:|---|
| 1 | Examination setup | 85% | [L] Core examination workflows are present; production parity needs verification. |
| 2 | Examination scheduling | 85% | [L] Scheduling surfaces exist; verify conflict handling and deployment parity. |
| 3 | Hall ticket generation | 85% | [L] Core hall-ticket capability is present; complete regression remains. |
| 4 | Marks entry | 85% | [L] Core marks-entry workflow exists. |
| 5 | Grading and grade calculation | 85% | [L] Core grading surfaces exist; verify all institutional grading schemes. |
| 6 | Result processing and publication | 85% | [L] Result workflow exists; moderation and final publication checks remain. |
| 7 | Revaluation applications and processing | 85% | [L] Core revaluation workflow is implemented; broader regression remains. |
| 8 | Supplementary examination | 85% | [L] Core workflow is implemented; production verification remains. |
| 9 | Examination duty roster | 85% | [L] F4/F5 features are locally verified. |
| 10 | Duty swaps and approvals | 85% | [L] Core swap workflow is locally verified; production deployment remains to confirm. |
| 11 | Examination notifications | 80% | [~] Notification integration exists; production delivery needs confirmation. |
| 12 | Moderation and advanced examination controls | 0% | [ ] Remaining F6/moderation scope is open. |

## 10. Student Mentoring & Guardian Assignment

| # | Features | Status (%age) | Remarks |
|---:|---|---:|---|
| 1 | Mentor assignment | 90% | [~] Core workflow and dashboard are verified; signed-in responsive UAT remains. |
| 2 | Mentor reassignment | 90% | [~] Core reassignment workflow is present; UAT remains. |
| 3 | Guardian contact management | 90% | [~] Core guardian-contact capability is present; UAT remains. |
| 4 | Mentor meetings and meeting records | 90% | [~] Core records are present; signed-in UAT remains. |
| 5 | Follow-ups and interventions | 90% | [~] Core follow-up/intervention records are present; UAT remains. |
| 6 | Attendance and result alerts | 90% | [~] Alert capability is present; verify delivery and acknowledgement. |
| 7 | Mentoring reports | 90% | [~] Reports are present; UAT and data reconciliation remain. |

## 11. External Examiner Management

| # | Features | Status (%age) | Remarks |
|---:|---|---:|---|
| 1 | Examiner directory and profiles | 0% | [ ] New module; not implemented. |
| 2 | Examiner selection and approval | 0% | [ ] New module; not implemented. |
| 3 | Examiner assignment and scheduling | 0% | [ ] New module; not implemented. |
| 4 | Honorarium and TA/DA management | 0% | [ ] New module; not implemented. |
| 5 | Examiner billing and payment tracking | 0% | [ ] New module; not implemented. |
| 6 | Examiner reports | 0% | [ ] New module; not implemented. |

## 12. Training & Placement Management

| # | Features | Status (%age) | Remarks |
|---:|---|---:|---|
| 1 | Company and recruiter directory | 0% | [D] Deferred unless required by the pilot. |
| 2 | Placement eligibility rules | 0% | [D] Deferred. |
| 3 | Internship and job postings | 0% | [D] Deferred. |
| 4 | Placement drives and candidate selection | 0% | [D] Deferred. |
| 5 | Offer and joining management | 0% | [D] Deferred. |
| 6 | Training programmes and placement reports | 0% | [D] Deferred. |

## 13. Notifications & Communication

| # | Features | Status (%age) | Remarks |
|---:|---|---:|---|
| 1 | Shared notification service | 90% | [L] Shared service is used by Finance adjustment/refund notifications; broader product-wide delivery verification remains. |
| 2 | In-app notification centre | 85% | [~] Notification centre is present; verify read/unread and delivery lifecycle. |
| 3 | Notification preferences | 85% | [~] Preferences surface/API exist; verify all channels and role scopes. |
| 4 | Notification templates | 85% | [~] Template capability exists; verify rendering and tenant branding. |
| 5 | Notification delivery history | 95% | [L] Finance notification delivery history is implemented and product-owner tested; broader module coverage remains. |
| 6 | Transactional email: account verification | 60% | [~] Production credential email delivery is currently failing. |
| 7 | Transactional email: password setup/reset | 60% | [~] Production delivery failure blocks reliable activation; SMTP/queue/provider diagnosis remains. |
| 8 | Transactional email: admission and finance events | 85% | [~] Finance event notifications and production email delivery are verified by the product owner; applicant/admissions event coverage still requires UAT. |
| 9 | Delivery retries and failure handling | 60% | [~] Confirm retry policy, queue monitoring and dead-letter/failure handling. |

## 14. Reports & MIS

| # | Features | Status (%age) | Remarks |
|---:|---|---:|---|
| 1 | Shared report registry | 0% | [ ] Shared reporting capability not implemented. |
| 2 | CSV exports | 0% | [ ] Not implemented as a shared product capability. |
| 3 | PDF exports | 0% | [ ] Not implemented as a shared product capability. |
| 4 | Institutional MIS dashboards | 0% | [ ] Not implemented. |
| 5 | NAAC-style reporting packs | 0% | [ ] Not implemented. |

## 15. Student & Parent Portals

| # | Features | Status (%age) | Remarks |
|---:|---|---:|---|
| 1 | Dedicated student self-service portal | 0% | [D] Deferred beyond the approved pilot slice. |
| 2 | Parent/guardian portal | 0% | [D] Deferred. |
| 3 | Parent access to attendance, results and fee information | 0% | [D] Deferred. |

## 16. Mobile Application

| # | Features | Status (%age) | Remarks |
|---:|---|---:|---|
| 1 | Expo mobile application foundation | 5% | [D] Expo scaffold only; product functionality deferred. |
| 2 | Student mobile workflows | 0% | [D] Deferred. |
| 3 | Staff/faculty mobile workflows | 0% | [D] Deferred. |
| 4 | Push notifications and mobile device sessions | 0% | [D] Deferred. |

## 17. HR & Employee Lifecycle

| # | Features | Status (%age) | Remarks |
|---:|---|---:|---|
| 1 | Employee records and profiles | 0% | [D] Deferred. |
| 2 | Employee onboarding and lifecycle | 0% | [D] Deferred. |
| 3 | Leave, attendance and HR workflows | 0% | [D] Deferred. |
| 4 | Employee self-service | 0% | [D] Deferred. |

## 18. Library, Hostel, Transport & Inventory

| # | Features | Status (%age) | Remarks |
|---:|---|---:|---|
| 1 | Library catalogue and circulation | 0% | [D] Deferred from the current pilot scope. |
| 2 | Hostel allocation and management | 0% | [D] Deferred. |
| 3 | Transport routes and vehicle management | 0% | [D] Deferred. |
| 4 | Institutional asset inventory and asset lifecycle | 0% | [D] Deferred. Distinct from Finance stock/inventory control, which is included in Finance item 14. |

## 19. Public Website & CMS

| # | Features | Status (%age) | Remarks |
|---:|---|---:|---|
| 1 | Public website content management | 15% | [D] Deprecated/descoped in the pilot plan; only limited foundation exists. |
| 2 | Page, news and announcement management | 0% | [D] Deferred. |

## 20. Integration & Platform Extensions

| # | Features | Status (%age) | Remarks |
|---:|---|---:|---|
| 1 | OpenAPI specification | 0% | [ ] Not implemented. |
| 2 | SSO/SAML integration | 0% | [D] Deferred. |
| 3 | Multi-language support | 0% | [D] Deferred. |
| 4 | AI-assisted admission document extraction | 70% | [~] Scoped AI-assisted admission capability exists; validate supported formats, extraction quality and fallback. |
| 5 | Broader AI services and analytics | 0% | [D] Deferred beyond current scoped AI-assisted admission features. |

## Current validation focus — 18 December 2026

- **Security & Access:** TOTP enrolment/recovery, MFA enforcement, session listing/revocation, security alerts and audit trail are reported implemented. Backend `MfaTest` (8 tests) and frontend `SecurityPage` (17 tests) were reported passing. Recovery-code regeneration and token-revocation audit logging were added. Production UAT and transactional-email delivery verification remain.
- **Admissions:** Merit generation, approval, publication, finalization and CSV import/export have expanded frontend test coverage (19 merit-page tests reported passing). Full applicant-to-enrolment browser UAT remains. Recent Applicant Portal fixes address institution-controlled entrance-exam requirements, blank OCR exam rows, contextual status-based actions and password visibility; browser validation of OCR-to-form population, institution configuration behaviour and all workflow states remains outstanding. A TypeScript scope error was corrected, but the full build must be rerun in the working repository.
- **Finance — completed core:** Fee heads/structures, ledger, manual payments, receipts, fee-adjustment request/approval, MFA gate, adjustment audit and adjustment notifications are reported implemented and tested. Latest fee-adjustment table CSS was refactored into one consolidated rule set; final visual confirmation that Reason wraps and Approve/Reject/Audit History fit on one row without horizontal scrolling is pending.
- **Finance — refunds and student fee UX:** Student fee page consolidates lump-sum settlement/fee reduction and refund requests in one request area. Refund requests capture a receipt, amount, reason category and explanation; API validates reason categories and the refundable balance. Payment history exposes Print receipt instead of Request refund. Fee dues show assessed/paid/balance amounts and the pay action clearly charges the selected outstanding balances, including balances remaining after partial payments. Full/partial refund workflows, separate approval, MFA-gated processing, audit and notifications remain subject to browser UAT and regression with synthetic data.
- **Finance — payment gateway:** Razorpay API integration and frontend checkout tests are present. Browser test-mode validation of admission-fee card and UPI flows, webhook/idempotency handling, receipt and ledger reconciliation remain. Live credentials/UPI production verification is a separate gated activity and must not use real money without approval.
- **Finance — next development:** Accounting, budgets, procurement, stock inventory and GST are not implemented (0%). These are the next Finance development scope, not completed capabilities. Implement foundational accounting/ledger first, then budgets, procurement, inventory and GST.
- **Examinations:** Question-bank confidential-paper access controls and print/export watermark controls are implemented; product-owner manual verification of watermark rendering and confidential access restrictions remains.
- **Accreditation & IQAC:** New product module remains 0% / not implemented until verified against source code and applicable official framework publications.
- **Status discipline:** `[L]` and `[P]` reflect reported implementation/verification evidence; pending manual UAT is not production sign-off. No feature should be marked complete solely because a test was added or a CSS change was supplied.

## Product-wide completion note

The checklist includes both the current pilot scope and deferred modules from the wider OolaEdNerve product vision. Do not calculate a simple average across all rows as a readiness score: module importance, dependencies and pilot scope differ. Pilot sign-off should be based on the specific workflows, role controls, tenant isolation, test evidence and production behaviour approved for the institution.


## 21. Accreditation & Institutional Quality Assurance (IQAC)

**Module purpose:** Provide an integrated institutional quality-assurance and accreditation workspace. Reuse authoritative ERP data from Academics, Admissions, Student Records, Examinations, HR, Finance, Research and other modules instead of maintaining duplicate institutional records.

**Framework principle:** Support configurable, versioned accreditation frameworks and reporting templates. NAAC Binary Accreditation, MBGL, NBA, NIRF, AISHE and any One Nation One Data / Data Capture Format (DCF) requirements must be implemented against the applicable official framework, handbook, metric definitions and effective dates. Do not hard-code unverified criteria or assume that one framework version applies to every institution.

| # | Features | Status (%age) | Remarks |
|---:|---|---:|---|
| 1 | IQAC module, dashboard and institutional quality workspace | 0% | [ ] New module; not implemented. Institution-scoped dashboard for accreditation cycles, framework status, pending data, evidence, deadlines and readiness. |
| 2 | IQAC roles, responsibilities and departmental ownership | 0% | [ ] Define IQAC coordinator, criterion/metric owners, department coordinators, data contributors, reviewers and approvers with least-privilege access. |
| 3 | Accreditation cycle and framework version management | 0% | [ ] Configure accreditation type, cycle, applicable framework/version, effective dates, institution applicability and submission milestones. |
| 4 | NAAC framework configuration | 0% | [ ] Configurable support for applicable NAAC Binary Accreditation, MBGL and other officially published framework structures; version and effective-date aware. |
| 5 | NBA accreditation framework | 0% | [ ] Programme-level NBA criteria, metrics, evidence requirements and accreditation-cycle tracking. |
| 6 | NIRF data and submission management | 0% | [ ] Capture, map, validate and report applicable NIRF parameters using official annual definitions. |
| 7 | AISHE data and reporting support | 0% | [ ] Reuse institutional data and prepare applicable AISHE data returns and exports. |
| 8 | Extensible accreditation framework registry | 0% | [ ] Allow future frameworks and institutional quality standards to be configured without redesigning the core module. |
| 9 | Criterion, key indicator and metric catalogue | 0% | [ ] Versioned hierarchy of criteria, key indicators, metrics, definitions, units, calculation rules, evidence requirements and ownership. |
| 10 | Institutional master-data mapping / single data repository | 0% | [ ] Map each metric to authoritative OolaEdNerve source modules, records, reporting periods and responsible data owners; avoid duplicate master data. |
| 11 | Common data reuse across NAAC, NBA, NIRF and AISHE | 0% | [ ] Reuse common faculty, student, programme, examination, research, finance and infrastructure data while retaining framework-specific definitions and calculations. |
| 12 | Quantitative Metric (QnM) data collection and calculation | 0% | [ ] Configurable formulas, source mapping, reporting periods, aggregation, validation, traceability and recalculation history. |
| 13 | Qualitative Metric (QlM) narrative and response management | 0% | [ ] Draft, review, approve and version institutional descriptions, policies, practices, outcomes and supporting narratives. |
| 14 | Departmental data requests and submission workflows | 0% | [ ] Assign data requests, owners, due dates and review stages; support reminders, returns for correction and escalation. |
| 15 | Evidence/document vault | 0% | [ ] Secure, institution-scoped repository with criterion/metric tagging, metadata, reporting period, ownership, versioning and controlled access. |
| 16 | Evidence-to-metric traceability and DVV preparation | 0% | [ ] Link every reported value and narrative claim to source records and evidence; maintain traceable, date-stamped verification history and exportable evidence indexes. |
| 17 | Evidence integrity, audit trail and retention | 0% | [ ] Record upload, replacement, review, approval, access and export events; preserve versions and integrity metadata. Do not describe storage as tamper-proof unless technically implemented and verified. |
| 18 | AI-assisted evidence extraction and classification | 0% | [ ] Extract metadata and candidate facts from supported documents, suggest criterion/metric mapping and identify missing information; human review required before acceptance. |
| 19 | AI-assisted evidence compliance checks | 0% | [ ] Configurable checks for document type, required fields, reporting period/date, signatures and completeness; flag possible issues for human verification, not automatic final rejection. |
| 20 | Evidence gap detection and compliance validation | 0% | [ ] Detect missing, expired, inconsistent, duplicate or insufficient evidence against the selected framework version and metric requirements. |
| 21 | Accreditation readiness and gap-analysis dashboard | 0% | [ ] Show criterion/metric completion, evidence coverage, data quality, unresolved gaps, ownership and due dates; clearly distinguish estimates from official accreditation scores. |
| 22 | SSR / Self-Study Report preparation | 0% | [ ] Assemble framework-mapped quantitative data, qualitative narratives, tables and evidence references into reviewable, versioned SSR drafts and exports. |
| 23 | AQAR preparation and annual quality reporting | 0% | [ ] Capture annual quality initiatives, outcomes, activities and supporting evidence; generate applicable AQAR outputs using the selected official format. |
| 24 | Institutional quality initiatives and Action Taken Reports (ATR) | 0% | [ ] Track quality-improvement actions, recommendations, owners, timelines, outcomes and closure evidence. |
| 25 | IQAC meetings, minutes and decisions | 0% | [ ] Manage meeting schedules, agendas, attendance, minutes, decisions, action items and linked evidence. |
| 26 | Peer-team / external reviewer evidence access | 0% | [ ] Time-bound, read-only, institution-authorized access to selected reports and evidence, with access logging and revocation. |
| 27 | Accreditation report generation and exports | 0% | [ ] Generate framework-specific reports, dashboards, evidence indexes and supported Excel/CSV/PDF exports with reproducible reporting-period snapshots. |
| 28 | Submission tracking and accreditation lifecycle | 0% | [ ] Track internal review, approval, submission readiness, submission dates, external observations, responses and accreditation outcomes. |
| 29 | Framework change and regulatory update management | 0% | [ ] Maintain framework versions and change-impact mapping; identify affected metrics, evidence, calculations and reports when official requirements change. |
| 30 | Data quality, reconciliation and exception management | 0% | [ ] Reconcile accreditation figures with source ERP records; document approved adjustments, exceptions, calculation versions and sign-offs. |
| 31 | Accreditation notifications and deadline reminders | 0% | [ ] Notify assigned owners and reviewers about data requests, evidence gaps, review queues and approaching deadlines through configured channels. |
| 32 | Accreditation analytics and historical benchmarking | 0% | [ ] Compare institutional performance across cycles and periods using comparable, version-aware metrics; prevent misleading comparisons across changed definitions. |

### Accreditation module implementation principles

- **ERP as the system of record:** Student, faculty, programme, examination, finance and other operational data must be read from their authoritative OolaEdNerve modules through controlled integrations. Do not create duplicate student, faculty or department master databases.
- **Framework versioning:** Every metric, formula, evidence rule, report and submission snapshot must be associated with the applicable framework version and reporting period.
- **Human accountability:** AI may extract, classify, draft and flag; authorized institutional users remain responsible for validating data, accepting evidence and approving submissions.
- **Evidence traceability:** A reported metric should be traceable to its source data, calculation, reporting period, evidence documents, reviewers and approval history.
- **Tenant isolation:** All records, files, dashboards, exports and reviewer access must remain institution-scoped and enforce backend authorization.
- **No assumed regulatory compliance:** Framework structures, formulas, deadlines and export formats must be validated against current official publications before being marked implemented.

### Suggested delivery sequence

1. Framework registry, versioning, roles and criterion/metric catalogue.
2. ERP master-data mapping, data requests and QnM/QlM collection.
3. Evidence vault, evidence-to-metric links, audit trail and DVV preparation.
4. Validation, gap analysis, readiness dashboard and departmental workflows.
5. SSR/AQAR, accreditation reports, exports and submission lifecycle.
6. AI-assisted extraction/compliance checks, external reviewer access and multi-framework analytics.

