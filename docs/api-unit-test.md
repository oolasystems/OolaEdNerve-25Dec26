# OolaEdNerve API — Complete Unit, Feature, Integration and Service-Readiness Test Strategy

**Document:** `api-unit-test.md`  
**Version:** 3.0  
**Source inventory:** `tests.zip` supplied 19 December 2026 (archive entries dated 18 December 2026)  
**Framework:** Laravel automated tests / PHPUnit (verify exact versions and configuration in the current repository)  
**Status:** Historical source inventory plus forward-looking test strategy; not a current test execution report  
**Canonical location:** `ednerve-api/docs/api-unit-test.md`

## Document integrity and completeness

This revision deliberately retains the full earlier test inventory and its individual method register as an appendix. The earlier shortened revision was not a replacement for the original inventory: it reorganised the material but omitted much of the detailed register. This version corrects that by preserving the original catalogue, directory listing, test-method descriptions, coverage observations, run commands and evidence register.

**Inventory baseline from the supplied archive:**
- 41 PHP test files containing test methods: 39 Feature classes and 2 Unit classes.
- 349 explicit `test_*` method declarations were reported by the source inventory scan.
- The original Markdown method register contains 211 individually named method entries. Therefore, 138 of the 349 counted declarations are not individually described in that Markdown register. Their test files are still included in the complete 41-file inventory. Do not interpret the 211-entry register as a complete method-level enumeration.
- The archive also contains `tests/Feature/PHASE_2_5_TEST_CASES.md`, which is a test-plan note, not a PHP test class.

The source archive is not available as executable PHP source in this document update. Accordingly, this revision preserves the supplied inventory rather than inventing the missing method names. To make the method register 100% complete, regenerate it from the exact `tests/` directory at the target commit.

## 1. Purpose and relationship to architecture

This document defines how the Laravel API is tested at unit, feature/API, integration, contract, workflow, security, performance and reliability levels. It also records the test scripts found in the supplied source snapshot.

The module names in the forward-looking catalogue match the OolaEdNerve architecture module catalogue. Test ownership follows business domains rather than screens, routes or individual controllers.

**Current architecture:** Laravel API-first modular monolith with a shared relational database.  
**Future direction:** selective extraction of mature bounded contexts into independently deployable microservices only when measurable business and operational benefits justify the added distributed-systems complexity.

A module heading or test class does not imply that a microservice currently exists. The immediate objective is to enforce modular boundaries inside the monolith and maintain evidence for safe future extraction.

## 2. Architecture-aligned module catalogue

The following module names are the target grouping for new test work. The complete historical 41-file inventory is retained in Appendix A, with an explicit mapping below so that no existing test script is silently dropped.

| Architecture module | Existing test scripts mapped to the module | Inventory status / additional focus |
|---|---|---|
| 1. Platform & Institution Administration | `PlatformAdministrationTest.php`, `BulkDataManagementTest.php` (shared engine) | Institution provisioning/configuration, organization hierarchy, platform controls, shared import/export registry. |
| 2. Identity, Roles & Security | `AccountActivationTest.php`, `MfaTest.php`, `SecurityAndInstitutionIsolationTest.php`, `SecurityHeadersTest.php`, `SecurityIntegrityTest.php`, `SecurityMonitoringTest.php` | Authentication, roles, permissions, MFA, sessions, institution isolation, audit integrity and security monitoring. Applicant registration is mapped to Admissions for its domain lifecycle; shared authentication primitives remain here. |
| 3. Academic Core | `AcademicCoreTest.php`, `CourseStructureTest.php`, `SubjectCategoryTest.php`, `SyllabusTest.php` | Academic sessions, programmes, subjects, curriculum, course structures, syllabus and versioning. |
| 4. Admissions | `AdmissionDemoDataTest.php`, `AdmissionsTest.php`, `AdmissionMeritTest.php`, `AdmissionWorkflowPermissionSeederTest.php`, `ApplicantApplicationSubmissionTest.php`, `ApplicantDocumentExtractionTest.php`, `ApplicantPortalWorkflowTest.php`, `ApplicantRegistrationTest.php`, `AdmissionSeatCapacityAllocatorTest.php` (Unit) | Applicant lifecycle, eligibility, documents/OCR, merit, counselling/offers, admission decisions and enrolment hand-off. |
| 5. Student Records & Enrolment | `StudentAcademicRecordsTest.php`, `StudentIdentifierServiceTest.php`, `StudentPortalTest.php`, `StudentRecordArtifactsTest.php` | Student identity, enrolment, official records, student self-service and record artefacts. |
| 6. Finance | `FinanceStructureTest.php`, `FinanceAccountingTest.php`, `FinanceOperationsTest.php` | Fee assessment, dues, payments, allocations, receipts, adjustments, refunds, GL, budgets, procurement, inventory and GST. |
| 7. Timetable & Attendance | `AttendanceTest.php` | Timetable access, slots, attendance, faculty ownership, leave/correction and eligibility inputs. |
| 8. Examination & Results | `ExaminationTest.php`, `ExaminationAuthorizationTest.php`, `ExamSchedulingTest.php`, `ExamDutyTest.php`, `QuestionBankTest.php`, `QuestionPaperApprovalTest.php`, `CredentialsTest.php` | Examination lifecycle, question papers, duty, marks, moderation, grading, results and credentials. |
| 9. Mentoring & Guardian Assignment | `StudentMentoringTest.php` | Mentor/GFM/TG assignment, workload, guardian relationships, meetings and privacy. |
| 10. Communication & Notifications | `NotificationTest.php` | Notification templates, preferences, delivery logs, deduplication, retries and channel integration. |
| 11. Reports & MIS | No dedicated test class found in the supplied archive | Add reporting/dashboard, aggregation, exports, snapshots, freshness and authorization tests. |
| 12. Accreditation & IQAC | No dedicated test class found in the supplied archive | Add framework/version, criteria, metrics, evidence provenance, SSR/AQAR and approval tests. |
| 13. Training & Placement | No dedicated test class found in the supplied archive | Add employer, drives, eligibility, applications, interviews, offers and placement reporting tests. |
| 14. Shared File & Document Services | Shared behaviour currently exercised by `ApplicantDocumentExtractionTest.php` and `StudentRecordArtifactsTest.php`; primary business ownership remains Admissions / Student Records | Add storage adapter, checksum, malware/content validation, retention, signed download and tenant-access tests. |
| 15. Integration Adapters | `MailDiagnoseCommandTest.php`; provider interaction also exercised by `ApplicantDocumentExtractionTest.php` | Add payment gateway, email/SMS, AI/OCR, storage and external-provider contract, retry, timeout and webhook tests. |

**Framework scaffold scripts:** `Feature/ExampleTest.php` and `Unit/ExampleTest.php` are retained in the inventory but do not constitute product-domain coverage.

### 2.1 Classification rules

- Every existing test class is listed once in the historical inventory and assigned a primary architecture owner in the mapping above.
- A test may exercise another module's contract without transferring ownership of the business rule.
- Shared infrastructure tests do not replace domain-specific tests for import validation, file ownership, payment rules or workflow transitions.
- No existing test file should be deleted or renamed merely to make the folder structure resemble this catalogue.
- When a test file covers multiple domains, keep one primary owner and document secondary dependencies.

## 3. Test levels and environment

### 3.1 Test levels

1. **Unit:** isolated domain services, calculations, validators, policies, allocators and value objects.
2. **Feature/API:** routes, authentication, authorization, validation, response/resource contracts, persistence and institution isolation.
3. **Integration:** database transactions, storage, queues, notifications, payment, AI/OCR and provider adapters.
4. **Contract:** stable request/response and event schemas between modules, Web/Mobile clients and future services.
5. **Workflow regression:** multi-step business journeys spanning bounded contexts.
6. **Security:** IDOR, privilege escalation, tenant escape, upload abuse, replay, rate limiting and session lifecycle.
7. **Performance/reliability:** large imports, reporting, peak admissions/examination periods, retries and failure recovery.

### 3.2 Test environment requirements

- Use a dedicated test database; never use production data.
- Use deterministic factories and fixtures with multiple institutions, organization units, roles and permissions.
- Use the configured authentication test mechanism (for example, Sanctum where applicable).
- Freeze time for deadlines, academic sessions, payment expiry and token/session expiry.
- Fake mail, notifications, queues, storage and external providers where appropriate.
- Exercise real application services and domain rules; do not mock the internal behaviour that the test intends to verify.
- Keep synthetic test data free of real personal data, credentials and provider secrets.
- Test clean-install and upgrade migration paths. Never run destructive reset commands against production or valuable shared data.

## 4. Cross-module workflow and invariant coverage

### 4.1 Mandatory cross-module workflows

| Workflow | Domain ownership / integration | Required API assertions |
|---|---|---|
| Applicant to enrolled student | Admissions → Student Records & Enrolment → Academic Core → Finance → Communication | Approved application, idempotent conversion, no duplicate student, correct institution/programme/session references, auditable hand-off and failure recovery. |
| Fee assessment and payment | Finance + Integration Adapters + Student/Communication consumers | Server-calculated payable, allocations, outstanding parity, verified callbacks, idempotency, receipt and reconciliation. |
| Examination result publication | Examination & Results + Academic Core + Student Records + Communication | Eligibility references, authorized marks, moderation, approval, versioned publication and student visibility only after publish. |
| Attendance and eligibility | Timetable & Attendance + Academic Core + Student Records + Examination & Results | Correct period/student scope, correction history and approved eligibility-rule inputs. |
| Accreditation evidence/report | Accreditation & IQAC + source domains + Reports & MIS + Shared File Services | Source provenance, permission, institution scope, formula/version, immutable submission snapshot and audit. |
| Notification delivery | Domain event → Communication & Notifications → Integration Adapters | Event idempotency, recipient scope, privacy, retry and delivery state. |

### 4.2 Identity, authorization and Design A tenancy invariants

- Authentication, account state, session/token expiry and revocation are enforced server-side.
- One tenant represents one university/college. Institution-owned records are scoped to the authenticated institution; organization units are divisions within that institution.
- Client-supplied institution IDs are never trusted as the authority for tenant context.
- Related IDs from another institution are rejected.
- Permissions apply to detail, mutation, approval, publication, exports, downloads, jobs, callbacks and secondary actions.
- Unauthorized callers cannot infer private record existence.
- Organization-unit scope is enforced in addition to institution scope where the resource is unit-bound.
- Do not introduce a `tenant_user` pivot or multi-institution switching contrary to Design A.

### 4.3 Domain and data integrity invariants

- Owning modules validate and mutate their own data; cross-module writes use documented public application interfaces.
- Invalid lifecycle transitions and duplicate/replayed requests are rejected safely.
- Multi-record monolith operations are transactional; rollback leaves no partial business state.
- Audit events capture actor, institution, action, target, outcome and safe context without secrets or unnecessary PII.
- Imports validate row-level errors, duplicates, references, preview/confirm and tenant scope.
- Files are validated by content/type/size and remain private; downloads re-check authorization.
- AI extraction is advisory and reviewable; it cannot directly authorize consequential decisions.

### 4.4 Finance-specific mandatory invariants

- Outstanding is calculated from authoritative revised payable and allocated payments/valid credits; assessed, paid and outstanding remain distinct values.
- Fully paid rows have zero outstanding; partially paid rows show the actual remaining balance.
- Student and administrator ledger endpoints return consistent fee-head balances and academic-session labels.
- Approved adjustments preserve original assessment and audit history.
- Payment callbacks and allocation operations are idempotent.
- Refund request, approval and posted refund are distinct audited lifecycle events.
- Decimal precision, currency and rounding rules are explicit.
- Procurement receipt, stock movements, returns and transfers reconcile to inventory balances and relevant accounting postings.
- GST calculations retain applicable tax rates, taxable value, tax components and statutory-period context.

## 5. Modular-monolith boundary and future microservice test strategy

The immediate goal is to make the current Laravel modules independently testable and contract-driven. Do not introduce service infrastructure solely to satisfy this document.

### 5.1 Tests required now, while modules share one Laravel application

1. Module ownership tests: domain writes go through the owning module's application/domain services; prohibit undocumented cross-module table mutation.
2. Dependency-direction tests: prevent circular module dependencies and imports of another module's internal implementation.
3. Public-interface tests: test stable application-service interfaces for cross-module calls.
4. API contract tests: assert request validation, response schemas, error formats, pagination and backward compatibility.
5. Tenant-context tests: verify institution and organization-unit context across module calls, queued jobs, notifications and file operations.
6. Transaction tests: assert atomic rollback for workflows within the monolith.
7. Event tests: verify event payload, version, actor/institution context and idempotent handling even if events are initially dispatched in-process.
8. Characterization tests: capture existing behaviour before refactoring or extraction.
9. Integration adapter tests: fake provider boundaries while testing retry, timeout, signature and failure semantics.
10. Performance tests: establish baselines for domain endpoints, imports, reports and peak workflows.

### 5.2 Additional tests before a domain is extracted

A candidate service (for example Finance, Examination & Results, Admissions, Academic Core, Student Records & Enrolment, Communication, Accreditation or Reports & MIS) must not be extracted until the following evidence exists:

- Stable, versioned API and event contracts, with consumer-driven contract tests.
- Clear ownership of data and writes; no other service/module writes directly to its tables.
- Tenant identity and organization-unit authorization propagation tests across the service boundary.
- Service authentication, authorization, secrets, rate limits and threat-model tests.
- Idempotency, retry, timeout, circuit/failure handling and duplicate-event tests.
- Outbox/inbox delivery and dead-letter/replay tests where asynchronous events are used.
- Saga/compensating-action and reconciliation tests for cross-service workflows.
- Data backfill, count/checksum/business-total reconciliation and cutover tests.
- Compatibility tests while old and new paths coexist; no uncontrolled dual writes.
- Independent migration, backup/restore, deployment, rollback/forward-fix and health-check tests.
- Observability tests for correlation/causation IDs, structured logs, metrics and safe error responses.
- Load and resilience tests demonstrating the business benefit of extraction.

### 5.3 Distributed workflow expectations

- Use synchronous APIs for operations requiring immediate authoritative responses.
- Use asynchronous domain events where eventual consistency is acceptable.
- Use outbox/inbox patterns and idempotent consumers for reliable delivery.
- Version event schemas and test backward/forward compatibility.
- Use correlation and causation IDs across service calls.
- Use compensating actions for workflows spanning services; do not assume distributed ACID transactions.
- Expose pending/in-progress states where asynchronous completion is expected.
- Provide reconciliation for payments, enrolment, results and other consequential cross-service operations.

### 5.4 Microservice readiness gate

A domain is test-ready for extraction only when its model and terminology are stable, business and engineering owners are assigned, interfaces are documented/versioned, data ownership is explicit, cross-domain dependencies are limited, tenant propagation is proven, CI/CD and operational ownership exist, failure recovery is tested, and a measurable benefit outweighs distributed-system complexity. Extraction requires an approved ADR and a strangler-style migration plan.

## 6. Test naming, directory structure and execution

Recommended organization for future growth (not a mandate to relocate existing files in one refactor):

```text
tests/
  Unit/
    Admissions/
    AcademicCore/
    StudentRecords/
    Finance/
    TimetableAttendance/
    Examination/
    IdentitySecurity/
  Feature/
    PlatformInstitutionAdministration/
    IdentitySecurity/
    AcademicCore/
    Admissions/
    StudentRecords/
    Finance/
    TimetableAttendance/
    ExaminationResults/
    MentoringGuardian/
    CommunicationNotifications/
    ReportsMIS/
    AccreditationIQAC/
    TrainingPlacement/
    SharedFileDocuments/
    IntegrationAdapters/
  Contract/
    Modules/
    ExternalProviders/
  Architecture/
    ModuleBoundaries/
    DependencyRules/
  Integration/
    Services/
```

Keep the existing repository structure and naming conventions where established. Move or rename tests only when there is a clear maintenance benefit and update namespaces, PHPUnit configuration and CI filters together.

Run from `ednerve-api`:

```bash
php artisan test
php artisan test --testsuite=Feature
php artisan test --filter=ExamDutyTest
php artisan test --filter=AdmissionMeritTest
php artisan test --filter=Finance
php artisan test --testdox
```

Use the exact Composer scripts, PHPUnit configuration and test-suite names in the current repository if they differ. Run a targeted class first, then neighbouring suites, then the full suite. For coverage, use the configured Xdebug/PCOV setup and retain HTML/Clover output where supported.

### 6.1 Inventory refresh procedure

1. Inspect the `tests/` directory at the exact commit being documented.
2. List PHP test files under `tests/Unit`, `tests/Feature`, `tests/Integration`, `tests/Contract` and `tests/Architecture`.
3. Enumerate test methods, PHPUnit attributes, data providers and Pest definitions.
4. Read each new or materially changed test class and confirm its actual scope.
5. Assign every class to one primary architecture module; cross-cutting dependencies may be referenced in notes.
6. Update method counts, inventory counts, source snapshot and commit SHA.
7. Execute targeted and full suites; record results separately from discovered inventory.
8. Update gap and microservice-readiness sections as module contracts evolve.
9. Reconcile the number of method declarations with the number of method-register rows; explicitly list or explain every difference.

## 7. Test execution evidence register

| Date / commit | Scope | Command | Result | Evidence / remark |
|---|---|---|---|---|
| 2026-12-18 source snapshot | Inventory only | Static scan of supplied `tests.zip` | 41 test files; 349 `test_*` methods reported | Inventory only; no pass/fail result inferred. |
| Pending fresh run | Targeted module suites | `php artisan test <path-or-filter>` | Pending | Record pass/fail/skip, assertions, duration and environment. |
| Pending fresh run | Full API suite | `php artisan test` | Pending | Record commit SHA, runtime, database and complete console output. |

Historical test totals from earlier development notes are not carried forward as current results. A source inventory is not a test-run artifact.

## 8. Standard test design requirements for new or changed API features

For each new or materially changed API workflow, add applicable tests for:

1. Successful authorized operation and expected response contract.
2. Unauthenticated request, expired/revoked token and disabled account.
3. Missing permission, wrong role and privileged MFA gate.
4. Institution boundary: list, detail, write, related IDs, exports, downloads and background jobs.
5. Organization-unit scope and cross-institution relationship mismatch.
6. Validation errors, duplicate requests and invalid lifecycle transitions.
7. Persistence, transaction rollback and prohibited side effects.
8. Audit actor, institution, before/after context and tamper evidence for sensitive operations.
9. Idempotency for payments, callbacks, imports, enrolment and retryable actions.
10. Decimal precision, rounding and boundary values for financial/academic calculations.
11. File size/type/content validation, private storage, access denial and cleanup.
12. External service timeout, malformed response, failure, retry and provider error handling.
13. Historical/version behaviour where records can be revised, republished or superseded.
14. API/event compatibility for Web, Mobile and future service consumers.
15. Performance and concurrency where workflows involve allocation, balances, stock, seats or sequence generation.

## 9. Quality gates and release acceptance

- [ ] Every changed domain rule has direct automated tests.
- [ ] Sensitive endpoints have positive and negative authorization tests.
- [ ] Institution-owned data is isolated across relevant request paths, files, exports, jobs and callbacks.
- [ ] Cross-module calls use documented public interfaces; no undocumented cross-module writes.
- [ ] Financial calculations are decimal-safe and reconcile to ledger/payment records.
- [ ] Import/export tests cover invalid rows, duplicate rows, preview/commit and tenant scope.
- [ ] Lifecycle tests cover allowed and forbidden transitions.
- [ ] External integrations are tested through controlled fakes/sandboxes and adapter contracts.
- [ ] Critical API contracts consumed by Web/Mobile have regression tests.
- [ ] Targeted tests pass.
- [ ] Full API test suite passes.
- [ ] Static analysis/style checks pass where configured.
- [ ] Test output, coverage report and commit SHA are retained as release evidence.
- [ ] Production smoke/UAT and operational checks are recorded separately.
- [ ] A service extraction is blocked until all applicable readiness gates and ADR approvals are met.

## 10. Limitations and ownership

This inventory is based on the supplied `tests.zip` snapshot with archive entries dated 18 December 2026. It does not inspect application source outside `tests/`, prove endpoint completeness, or establish that the current branch has identical test files. Test method descriptions are interpretations of source method names; inspect the PHP test body for exact assertions and fixtures.

The absence of a dedicated test class does not prove that a feature is absent. Conversely, the presence of a test class does not prove that the feature is complete, secure or passing.

**Ownership:** OolaEdNerve API engineering and QA.  
**Related architecture:** `architecture.md` (especially module catalogue, tenancy, boundaries and service evolution).  
**Related quality documents:** `security.md`, `plan.md`, `product-checklist.md`, `web-unit-test.md`, `mobile-unit-test.md` and `quality-and-operations.md`.  
**Update trigger:** Every API test addition, removal, rename, material scope change, architecture boundary change and release test run.

---

# Appendix A — Complete original API test inventory and method register

The following appendix preserves the full content of the supplied second attachment (`api-unit-test(7).md`) so that its original file list, descriptions, method entries, observations and commands remain available. Its original six-domain labels are retained here for traceability; the architecture-aligned ownership mapping is in Section 2 above.

# OolaEdNerve API Test Inventory and Catalogue

**Document:** `api-unit-test.md`  
**Source snapshot:** `tests.zip` supplied on 19 December 2026 (archive entries dated 18 December 2026)  
**Framework:** Laravel automated tests / PHPUnit (confirm exact runner versions from current composer configuration)  
**Scope:** API unit and feature tests present in the supplied `tests/` archive  
**Maintenance:** Living inventory; update whenever test classes or test methods change.

## 1. Purpose and interpretation

This document is the module-wise catalogue of automated API test scripts. It records the actual PHP test files and `test_*` methods found in the supplied archive. The feature-test suites exercise HTTP endpoints, authentication, authorization, validation, persistence, tenant isolation and workflows. Unit tests exercise isolated domain logic. A listed test is evidence that a scenario has an automated test; it is not proof that the test currently passes or that the entire feature is production-complete.

### 1.1 Inventory snapshot

| Measure | Count / value |
|---|---:|
| PHP test files containing test methods | 41 |
| Feature test classes | 39 |
| Unit test classes | 2 |
| Explicit `test_*` methods discovered | 349 |
| Test base class | `tests/TestCase.php` (no test methods) |
| Additional test-plan note | `tests/Feature/PHASE_2_5_TEST_CASES.md` (not a PHP test class) |

> Counts are derived by scanning `function test_*()` declarations in the supplied ZIP. PHPUnit attributes, data providers, inherited tests, dynamically generated tests and Pest-style tests (if introduced later) must also be considered during future inventory refreshes.

## 2. Test directory structure

```text
ednerve-api/
└── tests/
    ├── TestCase.php
    ├── Unit/
    │   ├── AdmissionSeatCapacityAllocatorTest.php
    │   └── ExampleTest.php
    └── Feature/
        ├── AcademicCoreTest.php
        ├── AccountActivationTest.php
        ├── AdmissionDemoDataTest.php
        ├── AdmissionMeritTest.php
        ├── AdmissionsTest.php
        ├── AdmissionWorkflowPermissionSeederTest.php
        ├── ApplicantApplicationSubmissionTest.php
        ├── ApplicantDocumentExtractionTest.php
        ├── ApplicantPortalWorkflowTest.php
        ├── ApplicantRegistrationTest.php
        ├── AttendanceTest.php
        ├── BulkDataManagementTest.php
        ├── CourseStructureTest.php
        ├── CredentialsTest.php
        ├── ExamDutyTest.php
        ├── ExaminationAuthorizationTest.php
        ├── ExaminationTest.php
        ├── ExamSchedulingTest.php
        ├── FinanceAccountingTest.php
        ├── FinanceOperationsTest.php
        ├── FinanceStructureTest.php
        ├── MailDiagnoseCommandTest.php
        ├── MfaTest.php
        ├── NotificationTest.php
        ├── PlatformAdministrationTest.php
        ├── QuestionBankTest.php
        ├── QuestionPaperApprovalTest.php
        ├── SecurityAndInstitutionIsolationTest.php
        ├── SecurityHeadersTest.php
        ├── SecurityIntegrityTest.php
        ├── SecurityMonitoringTest.php
        ├── StudentAcademicRecordsTest.php
        ├── StudentIdentifierServiceTest.php
        ├── StudentMentoringTest.php
        ├── StudentPortalTest.php
        ├── StudentRecordArtifactsTest.php
        ├── SubjectCategoryTest.php
        └── SyllabusTest.php
```


## 3. Major functional-domain test script catalogue

The inventory is organised around **major business domains / bounded contexts**, not individual screens or small feature groups. These domains are intended to remain meaningful if OolaEdNerve is later decomposed into independently deployable services and applications. A test class is listed once under its primary business owner. Cross-cutting capabilities (identity, notifications, bulk data and platform administration) are grouped under Platform & Shared Services unless the test is clearly validating a domain-specific workflow.

> **Architecture note:** These are logical service boundaries for planning and test ownership. They do not mean that OolaEdNerve currently runs as microservices, nor do they mandate a separate database today. The current modular-monolith architecture remains unchanged. If a domain is extracted later, its data ownership, API contracts, events, authorization and migration strategy must be designed explicitly.

### 3.1 Admissions Domain

**Future bounded context:** Admissions Service / Applicant Portal. Owns intake configuration, applicant identity lifecycle, applications, eligibility, document scrutiny, merit, offers and enrolment hand-off.

| # | Test script | Description / tested scope | Test methods | Remark |
|---:|---|---|---:|---|
| 1 | `Feature/AdmissionDemoDataTest.php` | Demo applicant seed data and supported application statuses. | 1 | Admissions test data; not business workflow coverage. |
| 2 | `Feature/AdmissionsTest.php` | Intake, application queue/tracking, scrutiny, documents, clarification, eligibility, decisions and enrolment. | 34 | Core admissions workflow suite. |
| 3 | `Feature/AdmissionMeritTest.php` | Merit preparation, scoring, ranking and selection-related rules. | See method register | Confirm additional tie-break and publication scenarios as rules evolve. |
| 4 | `Feature/AdmissionWorkflowPermissionSeederTest.php` | Admission workflow roles and permission seeding. | See method register | Cross-check against the authoritative permission catalogue. |
| 5 | `Feature/ApplicantApplicationSubmissionTest.php` | Draft application, qualification details, mandatory documents, uploads/replacements, declarations and submission. | 18 | Includes applicant-side submission behaviour. |
| 6 | `Feature/ApplicantDocumentExtractionTest.php` | Applicant document extraction/OCR response and document ownership controls. | See method register | Expand provider failure, low-confidence and manual-review scenarios. |
| 7 | `Feature/ApplicantPortalWorkflowTest.php` | Applicant draft lifecycle, intake checks, offer response, expiry/waitlist and profile updates. | 5 | Applicant portal lifecycle. |
| 8 | `Feature/ApplicantRegistrationTest.php` | Applicant registration, institution-scoped identity, verification, activation, login/logout and password recovery. | 13 | Applicant identity lifecycle; shared authentication infrastructure remains platform-owned. |
| 9 | `Unit/AdmissionSeatCapacityAllocatorTest.php` | Isolated seat-capacity allocation logic. | See method register | Domain unit test. |

### 3.2 Academic & Student Lifecycle Domain

**Future bounded context:** Academic Service / Student Information System. Owns academic structures, curriculum, course structures, student records, enrolment-related academic data, attendance and mentoring relationships.

| # | Test script | Description / tested scope | Test methods | Remark |
|---:|---|---|---:|---|
| 1 | `Feature/AcademicCoreTest.php` | Academic sessions, programmes, subjects, mappings, activation and institution/unit scope. | 18 | Core academic master data. |
| 2 | `Feature/CourseStructureTest.php` | Programme course structure, subject components, prerequisites, elective groups and curriculum constraints. | 8 | Curriculum/course-structure rules. |
| 3 | `Feature/SubjectCategoryTest.php` | Subject-category maintenance and protection of categories in use. | 2 | Small suite retained under Academic; not a separate module. |
| 4 | `Feature/SyllabusTest.php` | Syllabus drafting, versioning, approval, publication, archive and institution scope. | 6 | Syllabus lifecycle. |
| 5 | `Feature/AttendanceTest.php` | Timetable access, attendance slots, marking, summaries, faculty ownership and deletion rules. | 9 | Attendance is part of the academic/student lifecycle domain. |
| 6 | `Feature/StudentAcademicRecordsTest.php` | Student academic profile, institution scope, field-level audit and SGPA/CGPA calculations. | 6 | Student academic record ownership. |
| 7 | `Feature/StudentIdentifierServiceTest.php` | Student identifier generation and identifier-related rules. | See method register | Keep identifiers institution-scoped and collision-safe. |
| 8 | `Feature/StudentPortalTest.php` | Student self-service profile access, editable versus official identity fields and service requests. | 4 | Student-facing portal API. |
| 9 | `Feature/StudentMentoringTest.php` | GFM/TG/mentor assignment, institution scope, workload limits and cross-tenant denial. | 2 | Expand mentor interactions, meeting logs and escalation workflows. |
| 10 | `Feature/StudentRecordArtifactsTest.php` | Student record artefacts and associated access/record handling. | See method register | Expand document lifecycle and retention coverage where applicable. |

### 3.3 Examination, Assessment & Credentials Domain

**Future bounded context:** Examination Service. Owns examination planning, question banks/papers, exam duties, marks, grading, results, revaluation and academic credentials. It consumes academic structures from the Academic domain through stable contracts.

| # | Test script | Description / tested scope | Test methods | Remark |
|---:|---|---|---:|---|
| 1 | `Feature/ExaminationTest.php` | Examination access, scheduling, marks/results preconditions, invigilation, revaluation and hall-ticket payload. | 7 | Core examination workflow. |
| 2 | `Feature/ExaminationAuthorizationTest.php` | Examination role/permission checks for examination operations and marks actions. | See method register | Maintain explicit negative authorization tests. |
| 3 | `Feature/ExamSchedulingTest.php` | Examination timetable/scheduling rules and related constraints. | See method register | Add room, capacity and clash cases as applicable. |
| 4 | `Feature/ExamDutyTest.php` | Examination duty assignment and duty workflow. | See method register | Expand conflict, workload, acceptance and replacement cases. |
| 5 | `Feature/QuestionBankTest.php` | Question-bank management and access rules. | See method register | Include question metadata, moderation and versioning. |
| 6 | `Feature/QuestionPaperApprovalTest.php` | Question-paper preparation/approval workflow and authorization. | See method register | Add secure paper handling and approval separation tests. |
| 7 | `Feature/CredentialsTest.php` | Marksheet credential issuance, verification, tamper detection, revocation and student restrictions. | 5 | Expand QR/signature lifecycle, key compromise and independent verification. |

### 3.4 Finance & Accounts Domain

**Future bounded context:** Finance Service. Owns fee structures, student fee dues, payments, allocations, receipts, refunds, adjustments, accounting, budgets, procurement, inventory and GST. Finance must be the authoritative source for monetary balances and ledger postings.

| # | Test script | Description / tested scope | Test methods | Remark |
|---:|---|---|---:|---|
| 1 | `Feature/FinanceStructureTest.php` | Fee-structure maintenance, update and deletion operations. | 2 | Existing suite is small; expand fee-head/session/versioning coverage. |
| 2 | `Feature/FinanceAccountingTest.php` | Accounting/general ledger and budget-management workflows. | See method register | Expand journal balancing, period close, budget controls and audit cases. |
| 3 | `Feature/FinanceOperationsTest.php` | Procurement, supplier/purchase operations, goods receipt, inventory/stock and GST foundation workflows. | See method register | Expand complete procurement, valuation, returns, transfers, GST and GL integration. |

### 3.5 Identity, Security & Access-Control Domain

**Future bounded context:** Identity & Security Platform Service. Owns authentication controls, account activation, MFA, authorization policy enforcement, tenant isolation safeguards, security headers, audit integrity and security monitoring. Domain services must still enforce their own resource-level authorization and institution scope.

| # | Test script | Description / tested scope | Test methods | Remark |
|---:|---|---|---:|---|
| 1 | `Feature/AccountActivationTest.php` | Account activation and related access lifecycle checks. | 8 | Shared identity lifecycle. |
| 2 | `Feature/MfaTest.php` | Multi-factor authentication and related verification/gating behaviour. | See method register | Expand recovery, device changes and privileged-action cases. |
| 3 | `Feature/SecurityAndInstitutionIsolationTest.php` | Login, rate limiting, audit logging, platform route restrictions, permissions and institution isolation. | 10 | Cross-cutting security baseline. |
| 4 | `Feature/SecurityHeadersTest.php` | Security headers on API responses. | 1 | Small platform security suite. |
| 5 | `Feature/SecurityIntegrityTest.php` | Audit-chain/checkpoint signatures, result version history, MFA gate and source hygiene. | 6 | Audit integrity and security controls; result history is an Examination integration concern. |
| 6 | `Feature/SecurityMonitoringTest.php` | Failed-login/tamper alerts, alert listing/acknowledgement and access restrictions. | 4 | Security monitoring and response. |

### 3.6 Platform & Shared Services Domain

**Future bounded context:** Platform Services. Owns institution/platform administration, notifications, mail diagnostics and reusable bulk-data infrastructure. Bulk import/export is a shared capability; domain-specific import rules and validation remain owned by Admissions, Academic, Finance or other consuming domains.

| # | Test script | Description / tested scope | Test methods | Remark |
|---:|---|---|---:|---|
| 1 | `Feature/BulkDataManagementTest.php` | Bulk resource registry, preview/confirm/audit, reference validation and CSV/XLSX template/import/export workflows. | 18 | Shared import/export engine; domain-specific rules belong to each domain. |
| 2 | `Feature/NotificationTest.php` | Notification listing/read state, preferences, templates, delivery logs, duplicate prevention, sanitization and permissions. | 13 | Shared notification capability. |
| 3 | `Feature/PlatformAdministrationTest.php` | Platform users, last-admin protection, typed settings, custom roles/permissions and audit events. | 6 | Platform administration; institution-level administration must remain tenant-scoped. |
| 4 | `Feature/MailDiagnoseCommandTest.php` | Mail transport diagnostics, prevention of non-delivery sends and recipient validation. | 3 | Operational support capability. |
| 5 | `Feature/ExampleTest.php` | Laravel framework example smoke test. | 1 | Scaffold test only; not product-domain coverage. |
| 6 | `Unit/ExampleTest.php` | Laravel unit-test example smoke test. | 1 | Scaffold test only; not product-domain coverage. |

### 3.7 Domain ownership and future service extraction guidance

| Logical domain | Primary data ownership (future target) | Main API/application boundary | Key dependencies / integrations |
|---|---|---|---|
| Admissions | Intakes, applications, applicant submissions, eligibility assessments, scrutiny, merit and offers. | Admissions admin workspace and public/applicant portal. | Academic programme/course references, identity, document storage, notifications, Finance where admission fees apply. |
| Academic & Student Lifecycle | Academic sessions, programmes, subjects, curriculum, course structures, student academic profile, attendance and mentoring. | Academic workspace and student self-service academic areas. | Identity, Admissions enrolment hand-off, Examination, notifications and document storage. |
| Examination & Credentials | Exam events, schedules, duties, question papers, marks, grading, results, revaluation and credentials. | Examination office/faculty/student examination experiences. | Academic curriculum/enrolment references, identity, storage, notification and credential verification. |
| Finance & Accounts | Fee assessment, dues, payment allocations, receipts, refunds, adjustments, GL, budgets, procurement, inventory and tax records. | Finance office and student/parent fee-payment experience. | Payment gateway, bank/reconciliation, procurement suppliers, notifications, accounting exports. |
| Identity & Security | Authentication, MFA, sessions/tokens, roles/permissions, security events and audit integrity controls. | Shared identity/access layer used by all applications. | Every domain; external identity/email/SMS providers. |
| Platform & Shared Services | Platform configuration, notification delivery, bulk-data orchestration and operational diagnostics. | Shared administration and reusable platform APIs. | All domains, queues, mail/SMS providers, object storage and observability. |

**Service extraction rule:** Do not split services solely because a test class or screen exists. Extract only when the domain has clear ownership, cohesive business rules, independently manageable data, stable API/event contracts, operational justification and a tested migration path. Until then, keep these boundaries as Laravel modules/namespaces and enforce dependency direction inside the modular monolith.

## 4. Individual test-method register

Every discovered test method is listed under the same major functional domains as the script catalogue. Method descriptions are concise interpretations of source method names; inspect the PHP test body for exact assertions and fixtures. These entries do not imply a passing execution result.

### 3.1 Admissions Domain — test-method register

| # | Test method | Description | Remark |
|---:|---|---|---|
| 1 | `test_demo_applicant_seeder_uses_supported_application_statuses()` | Demo applicant seeder uses supported application statuses. | Source method identified; assertions and runtime status are in the PHP test. |
| 2 | `test_admissions_officer_is_seeded_with_enrollment_approval_permission()` | Admissions officer is seeded with enrollment approval permission. | Source method identified; assertions and runtime status are in the PHP test. |
| 3 | `test_anonymous_application_submission_is_retired_and_tracking_is_read_only()` | Anonymous application submission is retired and tracking is read only. | Source method identified; assertions and runtime status are in the PHP test. |
| 4 | `test_closed_intake_does_not_enable_anonymous_submission()` | Closed intake does not enable anonymous submission. | Source method identified; assertions and runtime status are in the PHP test. |
| 5 | `test_public_tracking_requires_matching_institution_and_date_of_birth()` | Public tracking requires matching institution and date of birth. | Source method identified; assertions and runtime status are in the PHP test. |
| 6 | `test_public_tracking_matches_application_number_case_insensitively()` | Public tracking matches application number case insensitively. | Source method identified; assertions and runtime status are in the PHP test. |
| 7 | `test_application_queue_excludes_drafts_and_filters_offered_status()` | Application queue excludes drafts and filters offered status. | Source method identified; assertions and runtime status are in the PHP test. |
| 8 | `test_admission_decision_rejects_draft_application()` | Admission decision rejects draft application. | Source method identified; assertions and runtime status are in the PHP test. |
| 9 | `test_admin_reviews_and_enrolls_admitted_applicant()` | Admin reviews and enrolls admitted applicant. | Source method identified; assertions and runtime status are in the PHP test. |
| 10 | `test_jspm_enrolment_issues_prn_against_student_enrolment_using_configured_mappings()` | Jspm enrolment issues prn against student enrolment using configured mappings. | Source method identified; assertions and runtime status are in the PHP test. |
| 11 | `test_jspm_missing_official_identifier_mapping_returns_422_and_rolls_back_enrolment()` | Jspm missing official identifier mapping returns 422 and rolls back enrolment. | Source method identified; assertions and runtime status are in the PHP test. |
| 12 | `test_enrollment_links_verified_applicant_identity_to_the_erp_user()` | Enrollment links verified applicant identity to the erp user. | Source method identified; assertions and runtime status are in the PHP test. |
| 13 | `test_unverified_applicant_identity_cannot_be_enrolled()` | Unverified applicant identity cannot be enrolled. | Source method identified; assertions and runtime status are in the PHP test. |
| 14 | `test_pending_student_account_activation_can_be_resent()` | Pending student account activation can be resent. | Source method identified; assertions and runtime status are in the PHP test. |
| 15 | `test_faculty_cannot_review_or_enroll()` | Faculty cannot review or enroll. | Source method identified; assertions and runtime status are in the PHP test. |
| 16 | `test_enrollment_is_blocked_by_email_conflict_with_foreign_accounts()` | Enrollment is blocked by email conflict with foreign accounts. | Source method identified; assertions and runtime status are in the PHP test. |
| 17 | `test_enrollment_is_blocked_when_seat_capacity_is_full()` | Enrollment is blocked when seat capacity is full. | Source method identified; assertions and runtime status are in the PHP test. |
| 18 | `test_application_review_includes_qualifications_documents_and_submission_events()` | Application review includes qualifications documents and submission events. | Source method identified; assertions and runtime status are in the PHP test. |
| 19 | `test_application_document_download_is_private_and_institution_scoped()` | Application document download is private and institution scoped. | Source method identified; assertions and runtime status are in the PHP test. |
| 20 | `test_admissions_officer_with_document_permission_can_download_documents()` | Admissions officer with document permission can download documents. | Source method identified; assertions and runtime status are in the PHP test. |
| 21 | `test_user_without_document_permission_cannot_download_documents()` | User without document permission cannot download documents. | Source method identified; assertions and runtime status are in the PHP test. |
| 22 | `test_applications_are_isolated_per_institution()` | Applications are isolated per institution. | Source method identified; assertions and runtime status are in the PHP test. |
| 23 | `test_institution_can_request_clarification_applicant_can_respond_and_institution_can_resolve()` | Institution can request clarification applicant can respond and institution can resolve. | Source method identified; assertions and runtime status are in the PHP test. |
| 24 | `test_applicant_cannot_respond_to_another_applicants_clarification_or_twice()` | Applicant cannot respond to another applicants clarification or twice. | Source method identified; assertions and runtime status are in the PHP test. |
| 25 | `test_institution_can_verify_or_return_documents_with_audit_events()` | Institution can verify or return documents with audit events. | Source method identified; assertions and runtime status are in the PHP test. |
| 26 | `test_non_privileged_institution_user_cannot_create_clarification_or_verify_document()` | Non privileged institution user cannot create clarification or verify document. | Source method identified; assertions and runtime status are in the PHP test. |
| 27 | `test_institution_cannot_access_another_institutions_application_clarification_or_documents()` | Institution cannot access another institutions application clarification or documents. | Source method identified; assertions and runtime status are in the PHP test. |
| 28 | `test_submitted_application_can_move_between_non_enrolled_workflow_statuses()` | Submitted application can move between non enrolled workflow statuses. | Source method identified; assertions and runtime status are in the PHP test. |
| 29 | `test_clarification_validation_and_invalid_state_transitions_are_rejected()` | Clarification validation and invalid state transitions are rejected. | Source method identified; assertions and runtime status are in the PHP test. |
| 30 | `test_admissions_officer_with_scrutiny_and_document_permissions_can_perform_workflow_actions()` | Admissions officer with scrutiny and document permissions can perform workflow actions. | Source method identified; assertions and runtime status are in the PHP test. |
| 31 | `test_institution_admin_can_manage_intakes_with_date_validation_and_tenant_isolation()` | Institution admin can manage intakes with date validation and tenant isolation. | Source method identified; assertions and runtime status are in the PHP test. |
| 32 | `test_application_list_rejects_invalid_filters_and_caps_page_size()` | Application list rejects invalid filters and caps page size. | Source method identified; assertions and runtime status are in the PHP test. |
| 33 | `test_application_queue_includes_document_review_counts_and_filters_within_institution()` | Application queue includes document review counts and filters within institution. | Source method identified; assertions and runtime status are in the PHP test. |
| 34 | `test_admissions_dashboard_returns_institution_scoped_summary_and_intakes()` | Admissions dashboard returns institution scoped summary and intakes. | Source method identified; assertions and runtime status are in the PHP test. |
| 35 | `test_intake_eligibility_criteria_can_be_configured_and_assessed_with_manual_verification()` | Intake eligibility criteria can be configured and assessed with manual verification. | Source method identified; assertions and runtime status are in the PHP test. |
| 36 | `test_submission_requires_explicit_declaration_acceptance()` | Submission requires explicit declaration acceptance. | Source method identified; assertions and runtime status are in the PHP test. |
| 37 | `test_submission_requires_mandatory_documents_and_academic_qualification()` | Submission requires mandatory documents and academic qualification. | Source method identified; assertions and runtime status are in the PHP test. |
| 38 | `test_applicant_can_upload_required_document_and_submit_atomically()` | Applicant can upload required document and submit atomically. | Source method identified; assertions and runtime status are in the PHP test. |
| 39 | `test_submission_accepts_failed_qualification_result_even_without_a_matching_form_option()` | Submission accepts failed qualification result even without a matching form option. | Source method identified; assertions and runtime status are in the PHP test. |
| 40 | `test_duplicate_submission_is_rejected_and_only_one_event_is_recorded()` | Duplicate submission is rejected and only one event is recorded. | Source method identified; assertions and runtime status are in the PHP test. |
| 41 | `test_applicant_cannot_upload_documents_after_submission()` | Applicant cannot upload documents after submission. | Source method identified; assertions and runtime status are in the PHP test. |
| 42 | `test_applicant_can_replace_only_a_returned_document_after_submission()` | Applicant can replace only a returned document after submission. | Source method identified; assertions and runtime status are in the PHP test. |
| 43 | `test_applicant_can_save_subject_wise_marks_for_merit_preparation()` | Applicant can save subject wise marks for merit preparation. | Source method identified; assertions and runtime status are in the PHP test. |
| 44 | `test_applicant_can_upload_pdf_document()` | Applicant can upload pdf document. | Source method identified; assertions and runtime status are in the PHP test. |
| 45 | `test_form_exposes_boolean_editable_flags_and_rejects_answers_for_non_editable_fields()` | Form exposes boolean editable flags and rejects answers for non editable fields. | Source method identified; assertions and runtime status are in the PHP test. |
| 46 | `test_uploaded_document_is_persisted_and_returned_after_reload()` | Uploaded document is persisted and returned after reload. | Source method identified; assertions and runtime status are in the PHP test. |
| 47 | `test_reuploading_a_document_replaces_the_draft_record_and_file()` | Reuploading a document replaces the draft record and file. | Source method identified; assertions and runtime status are in the PHP test. |
| 48 | `test_reuploading_an_entrance_scorecard_keeps_the_saved_entrance_exam_reference_valid()` | Reuploading an entrance scorecard keeps the saved entrance exam reference valid. | Source method identified; assertions and runtime status are in the PHP test. |
| 49 | `test_submission_recognises_a_previously_uploaded_marksheet_after_reload()` | Submission recognises a previously uploaded marksheet after reload. | Source method identified; assertions and runtime status are in the PHP test. |
| 50 | `test_submission_rejects_a_document_whose_stored_file_is_missing()` | Submission rejects a document whose stored file is missing. | Source method identified; assertions and runtime status are in the PHP test. |
| 51 | `test_document_extraction_returns_reviewable_suggestions()` | Document extraction returns reviewable suggestions. | Source method identified; assertions and runtime status are in the PHP test. |
| 52 | `test_document_extraction_rejects_another_applicants_document()` | Document extraction rejects another applicants document. | Source method identified; assertions and runtime status are in the PHP test. |
| 53 | `test_applicant_can_save_and_reload_entrance_exam_details()` | Applicant can save and reload entrance exam details. | Source method identified; assertions and runtime status are in the PHP test. |
| 54 | `test_applicant_can_create_update_and_read_a_draft_application_and_only_one_per_programme()` | Applicant can create update and read a draft application and only one per programme. | Source method identified; assertions and runtime status are in the PHP test. |
| 55 | `test_blank_entrance_exam_rows_are_ignored_unless_institution_configured_entrance_scoring_requires_a_result()` | Blank entrance exam rows are ignored unless institution configured entrance scoring requires a result. | Source method identified; assertions and runtime status are in the PHP test. |
| 56 | `test_an_open_intake_in_another_institution_or_a_closed_intake_is_rejected()` | An open intake in another institution or a closed intake is rejected. | Source method identified; assertions and runtime status are in the PHP test. |
| 57 | `test_applicant_can_respond_to_an_issued_offer_and_an_expired_offer_returns_to_waitlist()` | Applicant can respond to an issued offer and an expired offer returns to waitlist. | Source method identified; assertions and runtime status are in the PHP test. |
| 58 | `test_profile_update_persists_name_and_resets_mobile_verification()` | Profile update persists name and resets mobile verification. | Source method identified; assertions and runtime status are in the PHP test. |
| 59 | `test_applicant_can_register_and_only_a_token_hash_is_persisted()` | Applicant can register and only a token hash is persisted. | Source method identified; assertions and runtime status are in the PHP test. |
| 60 | `test_duplicate_email_is_scoped_to_the_institution_and_does_not_create_another_applicant()` | Duplicate email is scoped to the institution and does not create another applicant. | Source method identified; assertions and runtime status are in the PHP test. |
| 61 | `test_valid_email_verification_token_is_single_use_and_allows_password_setup()` | Valid email verification token is single use and allows password setup. | Source method identified; assertions and runtime status are in the PHP test. |
| 62 | `test_verified_applicant_without_a_password_can_request_a_fresh_activation_link()` | Verified applicant without a password can request a fresh activation link. | Source method identified; assertions and runtime status are in the PHP test. |
| 63 | `test_verified_applicant_who_lost_the_setup_link_can_still_complete_password_setup()` | Verified applicant who lost the setup link can still complete password setup. | Source method identified; assertions and runtime status are in the PHP test. |
| 64 | `test_verification_token_cannot_be_used_for_another_institution()` | Verification token cannot be used for another institution. | Source method identified; assertions and runtime status are in the PHP test. |
| 65 | `test_active_applicant_can_log_in_read_the_session_and_log_out()` | Active applicant can log in read the session and log out. | Source method identified; assertions and runtime status are in the PHP test. |
| 66 | `test_verification_notification_sends_synchronously_and_is_not_queued()` | Verification notification sends synchronously and is not queued. | Source method identified; assertions and runtime status are in the PHP test. |
| 67 | `test_registration_returns_accepted_when_email_delivery_fails()` | Registration returns accepted when email delivery fails. | Source method identified; assertions and runtime status are in the PHP test. |
| 68 | `test_active_applicant_can_request_password_reset_without_disclosing_account_existence()` | Active applicant can request password reset without disclosing account existence. | Source method identified; assertions and runtime status are in the PHP test. |
| 69 | `test_applicant_password_reset_is_single_use_and_revokes_existing_sessions()` | Applicant password reset is single use and revokes existing sessions. | Source method identified; assertions and runtime status are in the PHP test. |
| 70 | `test_applicant_password_reset_token_is_tenant_scoped_and_expires()` | Applicant password reset token is tenant scoped and expires. | Source method identified; assertions and runtime status are in the PHP test. |
| 71 | `test_password_reset_notification_is_sent_synchronously()` | Password reset notification is sent synchronously. | Source method identified; assertions and runtime status are in the PHP test. |

### 3.2 Academic & Student Lifecycle Domain — test-method register

| # | Test method | Description | Remark |
|---:|---|---|---|
| 1 | `test_institution_admin_can_create_and_read_academic_sessions()` | Institution admin can create and read academic sessions. | Source method identified; assertions and runtime status are in the PHP test. |
| 2 | `test_session_activation_is_exclusive()` | Session activation is exclusive. | Source method identified; assertions and runtime status are in the PHP test. |
| 3 | `test_create_programme_subject_and_map_subject()` | Create programme subject and map subject. | Source method identified; assertions and runtime status are in the PHP test. |
| 4 | `test_duplicate_subject_code_is_rejected()` | Duplicate subject code is rejected. | Source method identified; assertions and runtime status are in the PHP test. |
| 5 | `test_data_is_isolated_between_institutions()` | Data is isolated between institutions. | Source method identified; assertions and runtime status are in the PHP test. |
| 6 | `test_faculty_can_read_but_not_write()` | Faculty can read but not write. | Source method identified; assertions and runtime status are in the PHP test. |
| 7 | `test_faculty_can_read_programmes_and_subjects_only_in_assigned_unit()` | Faculty can read programmes and subjects only in assigned unit. | Source method identified; assertions and runtime status are in the PHP test. |
| 8 | `test_demo_user_seeder_is_disabled_by_default()` | Demo user seeder is disabled by default. | Source method identified; assertions and runtime status are in the PHP test. |
| 9 | `test_examination_officer_can_read_reference_academics_but_not_manage_them()` | Examination officer can read reference academics but not manage them. | Source method identified; assertions and runtime status are in the PHP test. |
| 10 | `test_jspm_student_test_seeders_preserve_existing_user_profile_and_enrolment()` | Jspm student test seeders preserve existing user profile and enrolment. | Source method identified; assertions and runtime status are in the PHP test. |
| 11 | `test_programme_subject_mapping_can_be_removed_and_recreated()` | Programme subject mapping can be removed and recreated. | Source method identified; assertions and runtime status are in the PHP test. |
| 12 | `test_curriculum_mapping_accepts_and_returns_entry_and_assessment_details()` | Curriculum mapping accepts and returns entry and assessment details. | Source method identified; assertions and runtime status are in the PHP test. |
| 13 | `test_subject_component_api_accepts_experiential_kind_and_fractional_credits()` | Subject component api accepts experiential kind and fractional credits. | Source method identified; assertions and runtime status are in the PHP test. |
| 14 | `test_curriculum_pdf_preview_uses_server_side_nvidia_and_returns_structured_rows()` | Curriculum pdf preview uses server side nvidia and returns structured rows. | Source method identified; assertions and runtime status are in the PHP test. |
| 15 | `test_curriculum_pdf_commit_skips_an_existing_semester_mapping_under_another_curriculum()` | Curriculum pdf commit skips an existing semester mapping under another curriculum. | Source method identified; assertions and runtime status are in the PHP test. |
| 16 | `test_curriculum_pdf_commit_maps_the_same_subject_in_a_different_semester()` | Curriculum pdf commit maps the same subject in a different semester. | Source method identified; assertions and runtime status are in the PHP test. |
| 17 | `test_manual_mapping_returns_validation_error_for_the_database_semester_unique_key()` | Manual mapping returns validation error for the database semester unique key. | Source method identified; assertions and runtime status are in the PHP test. |
| 18 | `test_lesson_plan_update_rejects_empty_status_instead_of_failing()` | Lesson plan update rejects empty status instead of failing. | Source method identified; assertions and runtime status are in the PHP test. |
| 19 | `test_programme_course_structure_returns_category_and_respects_curriculum_filters()` | Programme course structure returns category and respects curriculum filters. | Source method identified; assertions and runtime status are in the PHP test. |
| 20 | `test_subject_component_upsert_index_and_delete()` | Subject component upsert index and delete. | Source method identified; assertions and runtime status are in the PHP test. |
| 21 | `test_faculty_cannot_mutate_components()` | Faculty cannot mutate components. | Source method identified; assertions and runtime status are in the PHP test. |
| 22 | `test_prerequisites_crud_and_self_prerequisite_rejected()` | Prerequisites crud and self prerequisite rejected. | Source method identified; assertions and runtime status are in the PHP test. |
| 23 | `test_prerequisite_cycle_is_rejected()` | Prerequisite cycle is rejected. | Source method identified; assertions and runtime status are in the PHP test. |
| 24 | `test_prerequisite_from_other_institution_is_rejected()` | Prerequisite from other institution is rejected. | Source method identified; assertions and runtime status are in the PHP test. |
| 25 | `test_elective_group_lifecycle_and_subject_attach()` | Elective group lifecycle and subject attach. | Source method identified; assertions and runtime status are in the PHP test. |
| 26 | `test_elective_group_duplicate_code_per_programme_semester_rejected()` | Elective group duplicate code per programme semester rejected. | Source method identified; assertions and runtime status are in the PHP test. |
| 27 | `test_category_can_be_updated_and_deleted_when_unused()` | Category can be updated and deleted when unused. | Source method identified; assertions and runtime status are in the PHP test. |
| 28 | `test_category_in_use_cannot_be_deleted()` | Category in use cannot be deleted. | Source method identified; assertions and runtime status are in the PHP test. |
| 29 | `test_draft_create_update_and_units_roundtrip()` | Draft create update and units roundtrip. | Source method identified; assertions and runtime status are in the PHP test. |
| 30 | `test_publish_lifecycle_author_cannot_approve_and_supersede_works()` | Publish lifecycle author cannot approve and supersede works. | Source method identified; assertions and runtime status are in the PHP test. |
| 31 | `test_duplicate_version_per_subject_rejected()` | Duplicate version per subject rejected. | Source method identified; assertions and runtime status are in the PHP test. |
| 32 | `test_syllabus_from_other_institution_not_visible()` | Syllabus from other institution not visible. | Source method identified; assertions and runtime status are in the PHP test. |
| 33 | `test_draft_can_be_archived_and_published_cannot_be_archived()` | Draft can be archived and published cannot be archived. | Source method identified; assertions and runtime status are in the PHP test. |
| 34 | `test_course_coordinator_can_approve_another_authors_syllabus_but_not_their_own()` | Course coordinator can approve another authors syllabus but not their own. | Source method identified; assertions and runtime status are in the PHP test. |
| 35 | `test_faculty_can_view_timetable_but_student_cannot()` | Faculty can view timetable but student cannot. | Source method identified; assertions and runtime status are in the PHP test. |
| 36 | `test_admin_can_create_slot_faculty_cannot()` | Admin can create slot faculty cannot. | Source method identified; assertions and runtime status are in the PHP test. |
| 37 | `test_attendance_open_save_and_summary_flow()` | Attendance open save and summary flow. | Source method identified; assertions and runtime status are in the PHP test. |
| 38 | `test_faculty_cannot_mark_another_facultys_slot()` | Faculty cannot mark another facultys slot. | Source method identified; assertions and runtime status are in the PHP test. |
| 39 | `test_faculty_timetable_is_limited_to_assigned_academic_unit()` | Faculty timetable is limited to assigned academic unit. | Source method identified; assertions and runtime status are in the PHP test. |
| 40 | `test_slot_with_attendance_cannot_be_deleted()` | Slot with attendance cannot be deleted. | Source method identified; assertions and runtime status are in the PHP test. |
| 41 | `test_slot_with_empty_register_can_be_deleted_with_the_register()` | Slot with empty register can be deleted with the register. | Source method identified; assertions and runtime status are in the PHP test. |
| 42 | `test_empty_register_can_be_deleted_before_removing_the_slot()` | Empty register can be deleted before removing the slot. | Source method identified; assertions and runtime status are in the PHP test. |
| 43 | `test_register_with_records_cannot_be_deleted()` | Register with records cannot be deleted. | Source method identified; assertions and runtime status are in the PHP test. |
| 44 | `test_student_search_never_bypasses_institution_scope_through_application_number_or()` | Student search never bypasses institution scope through application number or. | Source method identified; assertions and runtime status are in the PHP test. |
| 45 | `test_student_360_returns_scoped_profile_and_academic_sections()` | Student 360 returns scoped profile and academic sections. | Source method identified; assertions and runtime status are in the PHP test. |
| 46 | `test_student_360_cannot_read_another_institutions_student()` | Student 360 cannot read another institutions student. | Source method identified; assertions and runtime status are in the PHP test. |
| 47 | `test_faculty_cannot_read_complete_student_360_record()` | Faculty cannot read complete student 360 record. | Source method identified; assertions and runtime status are in the PHP test. |
| 48 | `test_student_profile_mutation_is_tenant_scoped_and_audits_field_names_without_sensitive_values()` | Student profile mutation is tenant scoped and audits field names without sensitive values. | Source method identified; assertions and runtime status are in the PHP test. |
| 49 | `test_sgpa_and_cgpa_use_latest_published_subject_result_and_credit_weighting()` | Sgpa and cgpa use latest published subject result and credit weighting. | Source method identified; assertions and runtime status are in the PHP test. |
| 50 | `test_student_can_read_only_their_own_profile()` | Student can read only their own profile. | Source method identified; assertions and runtime status are in the PHP test. |
| 51 | `test_student_can_update_contact_fields_but_not_official_identity_fields()` | Student can update contact fields but not official identity fields. | Source method identified; assertions and runtime status are in the PHP test. |
| 52 | `test_student_service_requests_are_created_against_authenticated_profile()` | Student service requests are created against authenticated profile. | Source method identified; assertions and runtime status are in the PHP test. |
| 53 | `test_non_student_institution_user_cannot_use_student_portal()` | Non student institution user cannot use student portal. | Source method identified; assertions and runtime status are in the PHP test. |
| 54 | `test_assignment_and_guardians_are_institution_scoped_and_workload_limited()` | Assignment and guardians are institution scoped and workload limited. | Source method identified; assertions and runtime status are in the PHP test. |
| 55 | `test_mentoring_routes_reject_non_institution_and_cross_tenant_student_ids()` | Mentoring routes reject non institution and cross tenant student ids. | Source method identified; assertions and runtime status are in the PHP test. |

### 3.3 Examination, Assessment & Credentials Domain — test-method register

| # | Test method | Description | Remark |
|---:|---|---|---|
| 1 | `test_student_cannot_view_examinations()` | Student cannot view examinations. | Source method identified; assertions and runtime status are in the PHP test. |
| 2 | `test_faculty_can_view_but_cannot_create_exam()` | Faculty can view but cannot create exam. | Source method identified; assertions and runtime status are in the PHP test. |
| 3 | `test_exam_officer_can_schedule_and_publish()` | Exam officer can schedule and publish. | Source method identified; assertions and runtime status are in the PHP test. |
| 4 | `test_results_cannot_be_published_with_missing_student_component_marks()` | Results cannot be published with missing student component marks. | Source method identified; assertions and runtime status are in the PHP test. |
| 5 | `test_invigilation_assign_and_my_duties()` | Invigilation assign and my duties. | Source method identified; assertions and runtime status are in the PHP test. |
| 6 | `test_revaluation_flow()` | Revaluation flow. | Source method identified; assertions and runtime status are in the PHP test. |
| 7 | `test_hall_ticket_payload()` | Hall ticket payload. | Source method identified; assertions and runtime status are in the PHP test. |
| 8 | `test_admin_can_issue_and_verify_marksheet_credential()` | Admin can issue and verify marksheet credential. | Source method identified; assertions and runtime status are in the PHP test. |
| 9 | `test_tampered_credential_fails_verification()` | Tampered credential fails verification. | Source method identified; assertions and runtime status are in the PHP test. |
| 10 | `test_revoked_credential_shows_revoked_status()` | Revoked credential shows revoked status. | Source method identified; assertions and runtime status are in the PHP test. |
| 11 | `test_unknown_credential_returns_not_found()` | Unknown credential returns not found. | Source method identified; assertions and runtime status are in the PHP test. |
| 12 | `test_student_cannot_issue_credentials()` | Student cannot issue credentials. | Source method identified; assertions and runtime status are in the PHP test. |

### 3.4 Finance & Accounts Domain — test-method register

| # | Test method | Description | Remark |
|---:|---|---|---|
| 1 | `test_institution_admin_can_update_a_fee_structure()` | Institution admin can update a fee structure. | Source method identified; assertions and runtime status are in the PHP test. |
| 2 | `test_institution_admin_can_delete_a_fee_structure()` | Institution admin can delete a fee structure. | Source method identified; assertions and runtime status are in the PHP test. |

### 3.5 Identity, Security & Access-Control Domain — test-method register

| # | Test method | Description | Remark |
|---:|---|---|---|
| 1 | `test_valid_token_activates_account_and_sets_password()` | Valid token activates account and sets password. | Source method identified; assertions and runtime status are in the PHP test. |
| 2 | `test_expired_token_is_rejected()` | Expired token is rejected. | Source method identified; assertions and runtime status are in the PHP test. |
| 3 | `test_activation_token_cannot_be_reused()` | Activation token cannot be reused. | Source method identified; assertions and runtime status are in the PHP test. |
| 4 | `test_invalid_token_is_rejected()` | Invalid token is rejected. | Source method identified; assertions and runtime status are in the PHP test. |
| 5 | `test_activation_token_is_stored_as_a_hash_and_reissuing_invalidates_previous_token()` | Activation token is stored as a hash and reissuing invalidates previous token. | Source method identified; assertions and runtime status are in the PHP test. |
| 6 | `test_pending_account_cannot_login_but_can_login_after_activation()` | Pending account cannot login but can login after activation. | Source method identified; assertions and runtime status are in the PHP test. |
| 7 | `test_password_reset_token_updates_password_without_changing_active_status()` | Password reset token updates password without changing active status. | Source method identified; assertions and runtime status are in the PHP test. |
| 8 | `test_password_reset_cannot_be_issued_for_pending_accounts()` | Password reset cannot be issued for pending accounts. | Source method identified; assertions and runtime status are in the PHP test. |
| 9 | `test_platform_admin_can_create_a_platform_user()` | Platform admin can create a platform user. | Source method identified; assertions and runtime status are in the PHP test. |
| 10 | `test_platform_admin_cannot_change_own_status()` | Platform admin cannot change own status. | Source method identified; assertions and runtime status are in the PHP test. |
| 11 | `test_last_platform_admin_cannot_be_deactivated()` | Last platform admin cannot be deactivated. | Source method identified; assertions and runtime status are in the PHP test. |
| 12 | `test_settings_roundtrip_boolean_and_type_guard()` | Settings roundtrip boolean and type guard. | Source method identified; assertions and runtime status are in the PHP test. |
| 13 | `test_custom_role_crud_and_permission_sync()` | Custom role crud and permission sync. | Source method identified; assertions and runtime status are in the PHP test. |
| 14 | `test_audit_events_recorded_for_platform_user_management()` | Audit events recorded for platform user management. | Source method identified; assertions and runtime status are in the PHP test. |
| 15 | `test_health_endpoint_is_ok()` | Health endpoint is ok. | Source method identified; assertions and runtime status are in the PHP test. |
| 16 | `test_login_rejects_invalid_credentials_with_uniform_error()` | Login rejects invalid credentials with uniform error. | Source method identified; assertions and runtime status are in the PHP test. |
| 17 | `test_platform_admin_can_login()` | Platform admin can login. | Source method identified; assertions and runtime status are in the PHP test. |
| 18 | `test_successful_login_writes_an_audit_log()` | Successful login writes an audit log. | Source method identified; assertions and runtime status are in the PHP test. |
| 19 | `test_login_is_rate_limited_after_five_attempts()` | Login is rate limited after five attempts. | Source method identified; assertions and runtime status are in the PHP test. |
| 20 | `test_institution_admin_cannot_access_platform_routes()` | Institution admin cannot access platform routes. | Source method identified; assertions and runtime status are in the PHP test. |
| 21 | `test_institution_user_lists_only_own_institution_users()` | Institution user lists only own institution users. | Source method identified; assertions and runtime status are in the PHP test. |
| 22 | `test_student_login_returns_server_resolved_permission_and_minimal_profile()` | Student login returns server resolved permission and minimal profile. | Source method identified; assertions and runtime status are in the PHP test. |
| 23 | `test_student_cannot_list_or_view_institution_users_without_permission()` | Student cannot list or view institution users without permission. | Source method identified; assertions and runtime status are in the PHP test. |
| 24 | `test_institution_assignment_rejects_cross_institution_organization_unit()` | Institution assignment rejects cross institution organization unit. | Source method identified; assertions and runtime status are in the PHP test. |
| 25 | `test_every_api_response_carries_security_headers()` | Every api response carries security headers. | Source method identified; assertions and runtime status are in the PHP test. |
| 26 | `test_audit_chain_verifies_and_detects_tampering()` | Audit chain verifies and detects tampering. | Source method identified; assertions and runtime status are in the PHP test. |
| 27 | `test_checkpoint_signature_validates_and_tamper_is_detected()` | Checkpoint signature validates and tamper is detected. | Source method identified; assertions and runtime status are in the PHP test. |
| 28 | `test_republish_bumps_result_version_and_archives_history()` | Republish bumps result version and archives history. | Source method identified; assertions and runtime status are in the PHP test. |
| 29 | `test_privileged_user_without_mfa_is_blocked_on_sensitive_writes()` | Privileged user without mfa is blocked on sensitive writes. | Source method identified; assertions and runtime status are in the PHP test. |
| 30 | `test_audit_verify_endpoint_requires_admin()` | Audit verify endpoint requires admin. | Source method identified; assertions and runtime status are in the PHP test. |
| 31 | `test_php_source_files_do_not_start_with_a_utf8_bom()` | Php source files do not start with a utf8 bom. | Source method identified; assertions and runtime status are in the PHP test. |
| 32 | `test_repeated_failed_logins_trigger_alert()` | Repeated failed logins trigger alert. | Source method identified; assertions and runtime status are in the PHP test. |
| 33 | `test_chain_tamper_creates_critical_alert_on_verify()` | Chain tamper creates critical alert on verify. | Source method identified; assertions and runtime status are in the PHP test. |
| 34 | `test_admin_can_list_and_acknowledge_own_alerts()` | Admin can list and acknowledge own alerts. | Source method identified; assertions and runtime status are in the PHP test. |
| 35 | `test_student_cannot_list_alerts()` | Student cannot list alerts. | Source method identified; assertions and runtime status are in the PHP test. |

### 3.6 Platform & Shared Services Domain — test-method register

| # | Test method | Description | Remark |
|---:|---|---|---|
| 1 | `test_registry_exposes_all_bulk_data_resources()` | Registry exposes all bulk data resources. | Source method identified; assertions and runtime status are in the PHP test. |
| 2 | `test_faculty_import_requires_preview_and_confirmation_and_is_audited()` | Faculty import requires preview and confirmation and is audited. | Source method identified; assertions and runtime status are in the PHP test. |
| 3 | `test_reference_codes_cannot_cross_institution_boundaries()` | Reference codes cannot cross institution boundaries. | Source method identified; assertions and runtime status are in the PHP test. |
| 4 | `test_curriculum_import_supports_same_subject_in_different_groups_and_semesters()` | Curriculum import supports same subject in different groups and semesters. | Source method identified; assertions and runtime status are in the PHP test. |
| 5 | `test_curriculum_import_rejects_duplicate_subject_mapping_within_same_group()` | Curriculum import rejects duplicate subject mapping within same group. | Source method identified; assertions and runtime status are in the PHP test. |
| 6 | `test_edited_preview_is_revalidated_and_the_edited_values_are_imported()` | Edited preview is revalidated and the edited values are imported. | Source method identified; assertions and runtime status are in the PHP test. |
| 7 | `test_existing_record_codes_are_rejected_before_commit()` | Existing record codes are rejected before commit. | Source method identified; assertions and runtime status are in the PHP test. |
| 8 | `test_course_structure_pdf_template_is_a_real_pdf_download()` | Course structure pdf template is a real pdf download. | Source method identified; assertions and runtime status are in the PHP test. |
| 9 | `test_api_routes_file_has_no_utf8_byte_order_mark_that_corrupts_xlsx_downloads()` | Api routes file has no utf8 byte order mark that corrupts xlsx downloads. | Source method identified; assertions and runtime status are in the PHP test. |
| 10 | `test_admission_applicant_xlsx_template_contains_import_sheets_and_example_row()` | Admission applicant xlsx template contains import sheets and example row. | Source method identified; assertions and runtime status are in the PHP test. |
| 11 | `test_admission_applicant_xlsx_export_returns_importable_workbook()` | Admission applicant xlsx export returns importable workbook. | Source method identified; assertions and runtime status are in the PHP test. |
| 12 | `test_admission_applicant_csv_template_matches_the_xlsx_columns()` | Admission applicant csv template matches the xlsx columns. | Source method identified; assertions and runtime status are in the PHP test. |
| 13 | `test_admission_applicant_csv_export_returns_one_row_per_application()` | Admission applicant csv export returns one row per application. | Source method identified; assertions and runtime status are in the PHP test. |
| 14 | `test_admission_applicant_import_rejects_invalid_reference_values()` | Admission applicant import rejects invalid reference values. | Source method identified; assertions and runtime status are in the PHP test. |
| 15 | `test_admission_applicant_import_creates_linked_applicant_identity()` | Admission applicant import creates linked applicant identity. | Source method identified; assertions and runtime status are in the PHP test. |
| 16 | `test_backfill_command_links_orphaned_applications_to_new_applicant_identities()` | Backfill command links orphaned applications to new applicant identities. | Source method identified; assertions and runtime status are in the PHP test. |
| 17 | `test_admission_applicant_import_rejects_second_application_for_same_programme()` | Admission applicant import rejects second application for same programme. | Source method identified; assertions and runtime status are in the PHP test. |
| 18 | `test_admission_applicant_import_blocks_duplicate_rows_within_one_file()` | Admission applicant import blocks duplicate rows within one file. | Source method identified; assertions and runtime status are in the PHP test. |
| 19 | `test_unread_count_is_returned_for_authenticated_user()` | Unread count is returned for authenticated user. | Source method identified; assertions and runtime status are in the PHP test. |
| 20 | `test_notification_listing_is_tenant_scoped()` | Notification listing is tenant scoped. | Source method identified; assertions and runtime status are in the PHP test. |
| 21 | `test_can_mark_notification_as_read()` | Can mark notification as read. | Source method identified; assertions and runtime status are in the PHP test. |
| 22 | `test_cannot_mark_another_tenant_notification_as_read()` | Cannot mark another tenant notification as read. | Source method identified; assertions and runtime status are in the PHP test. |
| 23 | `test_can_mark_all_notifications_as_read()` | Can mark all notifications as read. | Source method identified; assertions and runtime status are in the PHP test. |
| 24 | `test_notification_preferences_can_be_updated()` | Notification preferences can be updated. | Source method identified; assertions and runtime status are in the PHP test. |
| 25 | `test_notification_template_listing_is_tenant_scoped()` | Notification template listing is tenant scoped. | Source method identified; assertions and runtime status are in the PHP test. |
| 26 | `test_notification_delivery_log_records_sent_status()` | Notification delivery log records sent status. | Source method identified; assertions and runtime status are in the PHP test. |
| 27 | `test_duplicate_delivery_prevention_works()` | Duplicate delivery prevention works. | Source method identified; assertions and runtime status are in the PHP test. |
| 28 | `test_notification_catalog_has_expected_templates()` | Notification catalog has expected templates. | Source method identified; assertions and runtime status are in the PHP test. |
| 29 | `test_finance_fee_adjustment_notification_templates_are_registered()` | Finance fee adjustment notification templates are registered. | Source method identified; assertions and runtime status are in the PHP test. |
| 30 | `test_notification_data_sanitizes_sensitive_keys()` | Notification data sanitizes sensitive keys. | Source method identified; assertions and runtime status are in the PHP test. |
| 31 | `test_cannot_access_notification_templates_without_permission()` | Cannot access notification templates without permission. | Source method identified; assertions and runtime status are in the PHP test. |
| 32 | `test_diagnostic_flags_log_mailer_as_non_delivery_transport()` | Diagnostic flags log mailer as non delivery transport. | Source method identified; assertions and runtime status are in the PHP test. |
| 33 | `test_diagnostic_does_not_send_when_non_delivery_mailer_is_selected()` | Diagnostic does not send when non delivery mailer is selected. | Source method identified; assertions and runtime status are in the PHP test. |
| 34 | `test_diagnostic_rejects_invalid_test_recipient()` | Diagnostic rejects invalid test recipient. | Source method identified; assertions and runtime status are in the PHP test. |
| 35 | `test_that_true_is_true()` | That true is true. | Source method identified; assertions and runtime status are in the PHP test. |
| 36 | `test_the_application_returns_a_successful_response()` | The application returns a successful response. | Source method identified; assertions and runtime status are in the PHP test. |


## 5. Important coverage observations

### 5.1 Stronger represented areas

- Admissions has multiple dedicated suites for registration, application submission, applicant portal lifecycle, document extraction, merit/eligibility, seat capacity, workflow permissions and end-to-end admission decisions.
- Examination has separate suites for scheduling, examination authorization, question bank, question-paper approval and a substantial exam-duty lifecycle suite.
- Security has dedicated coverage for login/rate limiting, tenant isolation, MFA, response headers, audit integrity and monitoring alerts.
- Student records cover identifiers, academic profile, GPA calculation, document vault and portal restrictions.
- Finance has fee-structure, accounting/budget and procurement/inventory/GST foundation test suites.
- Bulk import/export has dedicated preview, validation, CSV/XLSX template/export, duplicate prevention and tenant-boundary tests.

### 5.2 Important gaps or limited coverage to track

| Area | Current evidence in supplied archive | Follow-up tests recommended |
|---|---|---|
| Finance fees and payments | `FinanceStructureTest.php`, `FinanceAccountingTest.php`, `FinanceOperationsTest.php`; no dedicated fee ledger/payment/refund suite is present by filename. | Add/confirm tests for fee assessment breakup, revised payable, partial/full payment allocation, outstanding balance, student/admin ledger parity, receipts, refunds, adjustments, payment gateway idempotency and reconciliation. |
| Procurement/inventory/GST | Three `FinanceOperationsTest` methods cover setup, receipt/stock and institution scope. | Add requisition/approval/PO lifecycle, partial receipt, return, transfer, stock valuation, GST calculations/returns, statutory exports and GL posting integration. |
| Accreditation / IQAC | No dedicated accreditation test class is present. | Add framework/metric versioning, evidence repository, source-data mapping, formula validation, report snapshot and audit tests. |
| Training & Placement | No dedicated T&P test class is present. | Add employer, placement drive, eligibility, applications, interview stages, offers, placement analytics and privacy tests. |
| Mobile app | This is an API inventory only. | Maintain separate mobile-unit-test.md and mobile integration/E2E test register for screens, navigation, offline/online state, secure storage and deep links. |
| Web app | This is an API inventory only. | Maintain web-unit-test.md for React components, hooks, route guards, forms, accessibility and API contract integration. |
| API unit coverage | Only two Unit classes are present in the archive. | Add isolated unit tests for finance calculations, merit scoring/tie-breakers, eligibility, timetable conflicts, grading/ordinance rules, authorization policies and other pure domain services. |
| External integrations | Mail diagnostic tests exist; payment, cloud storage, OCR/AI and external identity integration coverage is not comprehensively represented by dedicated classes. | Add adapter contract tests with fakes, webhook signature/idempotency tests, storage failure tests, OCR confidence/review tests and provider timeout/retry tests. |

These are inventory observations, not claims that the product features are absent. A feature may exist without a dedicated test class or may be tested indirectly.

## 6. How to run and refresh the inventory

Run from the API repository root (`ednerve-api`):

```bash
php artisan test
php artisan test --testsuite=Feature
php artisan test --filter=ExamDutyTest
php artisan test --filter=AdmissionMeritTest
php artisan test --filter=Finance
php artisan test --testdox
```

Use the repository’s actual Composer scripts and PHPUnit configuration if they differ. Run a targeted class first, then relevant neighbouring suites, then the complete suite.

### 6.1 Refresh procedure

1. Extract or inspect the current `tests/` directory from the exact commit being documented.
2. List all PHP test files under `tests/Feature/` and `tests/Unit/`.
3. Enumerate test methods, PHPUnit attributes, data providers and Pest definitions; do not count only filenames.
4. Read each new or materially changed test class to confirm its real scope.
5. Add the class to the correct module table and add every new method to the method register.
6. Update inventory counts and source snapshot/commit SHA.
7. Execute targeted and full suites and record actual results separately from inventory counts.
8. Add gaps discovered during review to Section 5.2 and link the relevant backlog/checklist items.

## 7. Test execution evidence register

| Date / commit | Scope | Command | Result | Evidence / remark |
|---|---|---|---|---|
| 2026-12-18 source snapshot | Inventory only | Static scan of supplied `tests.zip` | 349 `test_*` methods discovered | Does not represent a test run; no pass/fail result inferred. |
| To be updated | Targeted module suites | `php artisan test <path-or-filter>` | Pending fresh run | Record passed/failed/skipped, assertions and duration. |
| To be updated | Full API suite | `php artisan test` | Pending fresh run | Record commit SHA, environment and full console output. |

Historical test totals from earlier development notes are not carried forward as current results because the supplied ZIP is a source snapshot, not a fresh test-run artifact.

## 8. Standard test design requirements for new API features

For each new API workflow, add tests for the applicable items below:

1. Successful authorized operation and expected response contract.
2. Unauthenticated request and expired/revoked token behaviour.
3. Missing permission, wrong role and privileged MFA gate.
4. Institution boundary: read, write, related IDs, exports, downloads and background jobs.
5. Validation errors, duplicate requests and invalid lifecycle transitions.
6. Database persistence, transaction rollback and prohibited side effects.
7. Audit event actor, institution, before/after context and tamper evidence for sensitive operations.
8. Idempotency for payments, callbacks, imports, enrolment and other retryable actions.
9. Decimal precision, rounding and boundary values for financial/academic calculations.
10. File size/type/content validation, private storage access and cleanup for upload features.
11. External service timeout, failure, retry and provider response handling.
12. Historical/version behaviour where records can be revised, republished or superseded.

## 9. Quality gates and release acceptance

- [ ] New/changed business rules have direct automated tests.
- [ ] Sensitive endpoints have positive and negative authorization tests.
- [ ] Institution-owned data is isolated across all relevant request paths.
- [ ] Financial calculations use decimal-safe arithmetic and reconcile to ledger/payment records.
- [ ] Import/export tests cover invalid rows, duplicate rows, preview/commit and tenant scope.
- [ ] Lifecycle tests cover allowed and forbidden state transitions.
- [ ] Test data is deterministic and contains no production personal data or secrets.
- [ ] Targeted tests pass.
- [ ] Full API test suite passes.
- [ ] Test output and commit SHA are retained as release evidence.
- [ ] Production smoke/UAT and operational checks are recorded separately.

## 10. Limitations and ownership

This catalogue is based on the supplied archive and its 18 December 2026 file timestamps. It does not inspect application source outside `tests/`, infer endpoint completeness, or prove the current branch has identical test files. Test method descriptions are derived from method names and are intentionally concise. The owning developer must review the actual test body when changing behaviour.

**Ownership:** OolaEdNerve API engineering.  
**Canonical location:** `docs/api-unit-test.md`.  
**Update trigger:** Every API test addition, removal, rename, material scope change, and release test run.
