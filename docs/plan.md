# OolaEdNerve — Product and Delivery Plan

**Document type:** Product and delivery planning  
**Version:** 2.0  
**Status:** Working baseline; release commitments require Product Owner approval  
**Owner:** Oola Systems  
**Planning approach:** Dependency-first, incremental, evidence-led delivery  
**Architecture direction:** Modular monolith initially; domain-aligned microservices may be introduced in a later, separately approved evolution

---

## 1. Purpose

This document defines the delivery strategy, sequencing, milestones, dependencies, priorities, acceptance gates and governance for OolaEdNerve.

It is a **plan**, not a product design specification or technical architecture. It identifies what should be delivered, in what order, why the work is sequenced that way, and what evidence is required to accept each milestone. Detailed product behaviour belongs in `design.md`; technical structure and engineering constraints belong in `architecture.md`; current feature-level status belongs in `product-checklist.md` (or the canonical checklist filename adopted by the project).

The plan covers the current pilot/MVP path and the longer-term product roadmap. It does not imply that every listed module is part of the first institutional release.

## 2. Product delivery objective

Deliver a secure, institution-isolated, configurable higher-education ERP that supports complete institutional workflows across platform administration, admissions, academics, student records, finance, examinations, quality assurance and other approved domains.

The initial delivery objective is to establish a dependable pilot for a selected university or college, using agreed end-to-end workflows, verified institutional rules, repeatable deployment and recovery procedures, and demonstrable operational value.

Before committing a pilot release date, the Product Owner must confirm:

- Pilot institution and institutional stakeholders.
- The first operational workflows and user roles in scope.
- Applicable academic, financial and regulatory policies.
- Data migration and opening-balance requirements.
- Acceptance criteria, UAT owners and sign-off authority.
- Hosting, support, sponsorship and operating-cost constraints.

## 3. Planning principles

1. **Pilot value before module count:** prioritize complete, usable workflows over isolated screens or nominal module completion.
2. **Dependency-first sequencing:** deliver identity, institutional data, academic records and shared capabilities before dependent workflows.
3. **Modular monolith first:** deliver the initial product in a well-structured modular monolith. Do not introduce distributed services simply to anticipate future scale.
4. **Future domain autonomy:** organize modules around cohesive business capabilities so suitable domains can later become independently deployable services when justified.
5. **Backend authority:** authentication, authorization, tenant isolation, validation, calculations and consequential state transitions remain server-enforced.
6. **Preserve tenancy decision:** one tenant is one university or college; organization units are divisions within that institution. Do not introduce institution switching or a membership pivot without an approved architecture decision.
7. **Reuse and consistency:** reuse established modules, API contracts, shared services and the web design system. Avoid parallel implementations.
8. **Evidence-based status:** implementation, local verification, production verification and business acceptance are distinct states. Do not infer one from another.
9. **Safe evolution:** preserve deployed data and API compatibility. Use reviewed, additive migrations and explicit rollback/recovery plans.
10. **Cost discipline:** avoid new paid infrastructure, providers or dependencies until the Product Owner approves the business case.
11. **No unnecessary rework:** do not reopen completed P0/P1/P2 work without a reproducible defect, security concern or explicit change request.
12. **Human accountability for AI:** AI-assisted extraction, classification and recommendations require appropriate review and approval for consequential decisions.

## 4. Delivery model and architecture evolution

### 4.1 Initial delivery model

The initial product is delivered as an **API-first modular monolith** with separate Web and Mobile client applications consuming the same backend contracts.

Delivery work is organized by business domains and shared platform capabilities. Each domain should have a clear scope, accountable owner, business rules, permissions, data ownership, interfaces and test coverage, even while it is deployed as part of one application.

The delivery plan must not treat the future microservices direction as a reason to add current distributed-system complexity.

### 4.2 Future microservices direction

The following business domains are candidates for future independent services, subject to an evidence-based architecture review:

| Candidate domain | Business capability boundary | Important dependencies |
|---|---|---|
| Identity, Access & Institution Administration | Institution provisioning, users, roles, permissions and institutional configuration | Shared identity and platform governance |
| Admissions | Applicant lifecycle, eligibility, application review, merit, counselling and enrolment initiation | Academic catalogue, student identity, notifications, payments |
| Academic Management | Programmes, curriculum, courses/subjects, academic sessions, registration and academic operations | Institution structure, student records |
| Student Records & Lifecycle | Student profile, enrolment, documents, certificates and academic record composition | Admissions, Academic Management, Examinations |
| Finance | Fees, student ledger, payments, receipts, refunds, accounting, budgets and financial controls | Student identity, admissions, procurement and payment providers |
| Examination & Assessment | Examination planning, marks, grading, results, revaluation and supplementary workflows | Academic Management, Student Records |
| Accreditation & IQAC | Frameworks, metrics, evidence, quality workflows and accreditation reporting | Authoritative data from multiple ERP domains |
| HR & Workforce | Employee records, employment lifecycle, leave and workforce operations | Identity, organization structure, Finance |
| Training & Placement | Recruiters, training, internships, drives, offers and placement outcomes | Student Records, Academic Management |
| Library / Hostel / Transport | Each capability may become a separate service only if its scale and operational ownership justify it | Student Records, Finance, institution master data |
| Shared platform capabilities | Notifications, file/document management, audit, reporting and integration | Cross-domain contracts and governance |

This is a **candidate map, not a commitment to create one service per row**. Some domains may remain together or be split differently after actual usage, team ownership, data boundaries and operational needs are understood. Shared capabilities may remain libraries or platform services rather than becoming standalone network services.

### 4.3 Microservices readiness criteria

A candidate domain may be considered for extraction only when most of the following are true:

- Its business capability and data ownership are stable and clearly bounded.
- It has minimal, documented coupling to other domains.
- Cross-domain interactions use explicit interfaces rather than direct table access or controller-to-controller dependencies.
- It can be deployed, monitored, secured, scaled and rolled back independently.
- It has an accountable team or operational owner.
- There is a measurable need for independent scaling, release cadence, resilience, compliance isolation or technology choice.
- Data consistency and transaction boundaries have been explicitly designed.
- Authentication, authorization, tenant context, audit and observability can be propagated safely.
- The hosting, networking, backup, incident response and support model is ready.
- The expected benefit outweighs additional infrastructure, engineering and operational cost.

A formal Architecture Decision Record (ADR), migration plan, data ownership decision, API/event contract, security review, cost assessment and rollback strategy are required before extraction. Until then, the modular monolith remains the delivery architecture.

## 5. Workstreams

The roadmap is coordinated across these workstreams:

- **Platform foundation:** institution provisioning, identity, roles, permissions, configuration and audit.
- **Academic and student lifecycle:** academic catalogue, student records, enrolment, documents, certificates and academic progression.
- **Admissions:** public and applicant portals, institutional intake, eligibility, merit, counselling and enrolment.
- **Finance:** fee operations, payment and refund lifecycle, accounting, budgeting, procurement, inventory and GST.
- **Examinations:** assessment planning, marks, grading, results, revaluation and supplementary examinations.
- **Quality and accreditation:** IQAC, NAAC and other applicable frameworks, evidence management and reporting.
- **Experience channels:** role-based web workspaces, student/guardian self-service and mobile journeys.
- **Additional institutional domains:** HR, library, hostel, transport, external examiners and placement.
- **Cross-cutting capabilities:** notifications, files, reporting, integrations, security, accessibility, testing and operations.

These are planning workstreams, not a required code-folder or deployment structure.

## 6. Delivery phases and milestones

Phases describe the preferred sequence. Some work may proceed in parallel where dependencies, ownership and release risk permit. Each phase must be broken into sprint-sized tasks in the project tracker/checklist.

### Phase 0 — Baseline, repository and delivery readiness

**Objective:** establish a reliable and shared understanding of the current product and environments.

**Planned work**
- Confirm repositories, branches, remotes, clean working trees and committed source.
- Confirm actual API, Web, Mobile, PHP, database and package versions from lockfiles and runtime.
- Establish reproducible setup, migration, test, lint, type-check and build commands.
- Reconcile `plan.md`, `architecture.md`, `design.md`, security, testing and checklist documents.
- Verify production URLs, environment configuration, CORS, storage, database migration state and hosting limits.
- Identify critical defects, known risks, incomplete UAT and unresolved decisions.
- Confirm backup, restore and rollback procedures before production changes.

**Exit criteria**
- Reproducible local setup and validation commands.
- Canonical documents agree on current decisions.
- Production baseline and migration state are known.
- No unresolved issue blocks the next approved delivery phase.

### Phase 1 — Platform, institution, identity and security foundation

**Objective:** ensure the institution and user foundation is secure and dependable.

**Planned work**
- Verify platform and institution provisioning and institution lifecycle.
- Verify institution user lifecycle, roles, permissions and organization-unit assignments.
- Audit tenant isolation across APIs, reports, exports, file access and background work.
- Verify MFA, privileged-action controls, session management and recovery.
- Verify audit coverage for sensitive and privileged changes.
- Complete institution configuration and administration workflows needed by the pilot.
- Verify production security configuration and recovery readiness.

**Exit criteria**
- Authorized institution administrators can complete agreed tasks.
- Institution users cannot access another institution's data.
- Privileged operations are authorized and auditable.
- Recovery and operational procedures are documented and tested.

### Phase 2 — Academic foundation and student lifecycle

**Objective:** establish consistent academic and student records for downstream workflows.

**Planned work**
- Verify academic sessions, programmes, subjects/courses, curriculum, sections, batches and registration.
- Verify applicant-to-student identity linking and idempotent enrolment.
- Complete pilot-required student profiles, enrolments and document records.
- Verify private document access, certificate issue/revocation and audit trail.
- Verify GPA/CGPA derivation from authoritative published subject-level results and configured rules.
- Verify attendance, timetable and academic calendar dependencies required by the pilot.
- Validate existing schema and relationships before adding tables or parallel records.

**Exit criteria**
- A student can be represented consistently from admission/enrolment through academic registration.
- Student records are institution-scoped and auditable.
- Dependent workflows can use the authoritative student identity and academic records.

### Phase 3 — Admissions end-to-end

**Objective:** complete and validate the applicant-to-enrolment journey.

**Planned work**
- Confirm institution-specific admission policies, programme eligibility and approved rules.
- Verify institution-branded public admission landing pages and public application tracking.
- Verify applicant registration, email verification, password setup, login and account recovery.
- Complete application profile, qualification, document upload/replacement and persistence.
- Validate OCR/document extraction for supported image and PDF formats, including human review and correction.
- Verify qualifying-subject mapping, eligibility, entrance requirements and qualification marks.
- Verify merit calculation, imports, reconciliation, tie-breaking and seat/quota rules.
- Verify merit approval, publication, counselling, offers, acceptance and waitlist where applicable.
- Verify fee payment, enrolment and PRN allocation.
- Verify application status history, notifications, audit and public tracking security.

**Exit criteria**
- A representative applicant can complete the agreed workflow through enrolment.
- Merit and eligibility outcomes match institution-approved rules and test cases.
- Documents, communications and decisions are traceable.
- Product Owner and institution representatives approve UAT.

### Phase 4 — Finance and institutional financial operations

**Objective:** deliver reliable fee, payment and financial control workflows.

#### Phase 4A — Student fees and payments
- Verify fee heads, fee structures, assessments, concessions and allocations.
- Verify student ledger and fee-head outstanding calculations.
- Verify full and partial payments, online/offline transactions, receipts and reconciliation.
- Verify adjustments, credits, refund requests, approval and processing.
- Ensure assessed, adjusted, payable, paid/allocated and outstanding amounts remain distinct.
- Reconcile student-facing and administrator-facing balances against one authoritative ledger calculation.
- Verify payment gateway checkout, webhook authenticity, idempotency and transaction reconciliation in test mode before any live-money activity.

#### Phase 4B — Accounting and budget management
- Deliver or verify chart of accounts, journals, posting rules and general ledger.
- Verify accounting periods, approvals, audit and ledger reconciliation.
- Deliver budget setup, allocation, utilization, variance and approval workflows.
- Define and test integration between operational finance transactions and accounting entries.

#### Phase 4C — Procurement, inventory and GST
- Deliver supplier management, purchase requisitions, maker-checker approval and purchase orders.
- Verify goods receipt, partial receipt and supplier-document lifecycle.
- Deliver inventory items, warehouses, stock balances, movements and controlled adjustments.
- Verify negative-stock prevention, stock reconciliation and inventory valuation rules.
- Deliver GST document capture, tax summaries and applicable statutory validation.
- Identify statutory returns, e-invoice/e-way bill and export requirements that require separate confirmation against current official rules.

**Exit criteria**
- Student fee balances reconcile to assessed fees, approved adjustments, payments and refunds.
- Finance transactions are permission-controlled, auditable and reconcilable.
- Accounting and budget workflows pass defined financial test cases.
- Procurement, inventory and GST pass business UAT for the approved scope.
- No feature is declared statutory-compliant without validation against current official requirements.

### Phase 5 — Examinations and academic operations

**Objective:** deliver controlled assessment through result publication.

**Planned work**
- Verify examination types, schedules, eligibility, registration and hall tickets.
- Verify question paper, confidential content and controlled print/export access.
- Verify internal/external assessment, practical/project/viva examiner assignment and duty rosters.
- Verify marks entry, validation, moderation, grading and result processing.
- Verify result approval and publication with audit history.
- Verify revaluation, supplementary, re-examination and applicable academic progression rules.
- Verify promotion outcomes, including pass, backlog/ATKT and year-down rules where institution policy requires.
- Stage advanced moderation and external examiner capabilities according to approved scope.

**Exit criteria**
- An approved examination cycle can be completed from setup through publication.
- Confidential data and privileged actions are protected.
- Published results and progression outcomes are reproducible from approved rules and source records.

### Phase 6 — Role-based navigation, self-service and mobile

**Objective:** provide coherent experiences for each approved user group.

**Planned work**
- Standardize role- and permission-aware Web workspace navigation.
- Verify every visible menu item resolves to an implemented, protected route.
- Complete responsive, accessible task-oriented workflows for priority roles.
- Build student self-service categories and journeys for academics, attendance, examinations, finance, communication, student services, placement and profile.
- Define parent/guardian access only after relationship verification, consent, data scope and revocation controls are approved.
- Build Mobile capabilities as a separate delivery workstream using the shared API and server-side authorization.
- Establish the installable PWA delivery track within the existing React + Vite `ednerve-web` codebase; do not create a parallel web frontend.
- Verify PWA installation, responsive mobile shell, service-worker lifecycle, safe caching, offline/read-only behavior, update/rollback, deep links, notifications and accessibility on supported browsers.
- Keep PWA browser capabilities distinct from native Expo capabilities and document platform-specific limitations.

**Exit criteria**
- Approved roles can complete their intended journeys without dead links or unauthorized access.
- Web and Mobile behaviour is consistent where the same capability is supported.
- Student/guardian functionality is not marked complete based on navigation scaffolding alone.

#### Phase 6A — Progressive Web App foundation and rollout (within Phase 6)

**Objective:** make the existing React + Vite Web application installable and reliably usable as a mobile-first PWA without creating a second frontend or weakening security. This is a cross-cutting delivery track and does not change the dependency order of the core ERP modules.

**Planned work**
1. Inspect the current Vite/React versions, routing, build output, hosting headers, authentication model, API client, existing caching and dependencies before selecting PWA tooling.
2. Add and validate the Web App Manifest, app identity, theme colors, versioned icons (including maskable icons), start URL, scope and install metadata.
3. Add a narrowly scoped service worker and app-shell precache strategy; explicitly exclude sensitive/authenticated API responses and private documents from shared caches.
4. Define cache classes, expiry, invalidation and purge behavior; ensure logout, account/institution context change, permission changes and session expiry clear or invalidate private cached state.
5. Deliver mobile-responsive navigation and interaction patterns using the existing design system and shared business/API layer. Preserve desktop layouts and workflows.
6. Implement online/offline indicators, stale-data messaging, retry and safe recovery. Start with approved read-only offline content; do not enable offline mutation queues by default.
7. Define any future IndexedDB/offline-write workflow per operation with idempotency, conflict resolution, audit, expiry, user confirmation and server-side replay authorization.
8. Add install guidance and update UX; verify service-worker activation, waiting-worker behavior, refresh safety, cache migration and rollback/disable procedure.
9. Add optional camera/file selection, web push and background sync only after privacy, permission, browser compatibility and server-side lifecycle requirements are approved.
10. Test Android Chrome, installed Android PWA, iOS/iPadOS Home Screen mode, Safari browser mode, tablet and desktop, including poor connectivity and shared-device logout scenarios.

**Exit criteria**
- PWA is installable on the supported browser/device matrix and opens with correct branding and route behavior.
- Desktop Web behavior remains intact; no regression to current SPA routing, authentication, RBAC, API contracts or Design A tenancy.
- Service-worker scope, precache and runtime cache policies pass security review; sensitive API/document data is not broadly cached.
- Offline states are truthful; no unconfirmed mutation is presented as server success.
- Logout/account changes and worker updates safely invalidate private state and obsolete caches.
- Automated tests and manual device/browser evidence are recorded; production verification is distinct from local build success.

**Sequencing and cost control**
- Deliver installability and app-shell caching before advanced offline workflows.
- Deliver responsive mobile UX before expanding device-specific capabilities.
- Treat offline writes, web push and advanced background processing as separately gated enhancements.
- Prefer browser standards and the existing Cloudflare Pages hosting path; any new paid provider or infrastructure requires Product Owner approval.

### Phase 7 — Accreditation and IQAC

**Objective:** support institution-wide quality assurance and evidence-based accreditation reporting.

**Planned work**
- Establish framework registry, versioning, applicable dates, roles and metric catalogue.
- Map metrics to authoritative ERP source data and assign departmental owners.
- Deliver data requests, QnM/QlM collection, review and approval workflows.
- Deliver secure evidence vault, versioning, evidence-to-metric traceability and audit.
- Deliver evidence validation, gap analysis and readiness dashboards.
- Deliver SSR, AQAR, quality initiatives, action-taken reports and IQAC meeting workflows.
- Support applicable NAAC, NBA, NIRF, AISHE and future frameworks using verified official definitions and versions.
- Add AI-assisted extraction, classification and compliance suggestions with mandatory human review.
- Deliver reviewer access, reporting exports and submission lifecycle controls.

**Exit criteria**
- At least one selected framework/reporting cycle can be completed with traceable source data and approved evidence.
- Metric definitions and calculations are versioned and validated against official publications.
- AI suggestions cannot silently approve evidence or submissions.

### Phase 8 — Additional institutional modules and product expansion

**Objective:** expand the ERP according to pilot feedback, institutional demand and commercial priorities.

Potential scope:
- HR and employee lifecycle.
- Library management.
- Hostel and accommodation.
- Transport and fleet operations.
- External examiner management.
- Training and placement management.
- Institutional asset management.
- Advanced reporting and MIS.
- Open APIs, SSO, multilingual support and approved third-party integrations.
- Alumni and additional self-service capabilities.

Each module requires a product brief, dependency assessment, security and data review, acceptance criteria and an approved delivery slot. Modules may be deferred when they do not contribute to the pilot or near-term product strategy.

**Exit criteria**
- Each approved extension meets its own functional, security, test, operational and business acceptance gates.

### Phase 9 — Scale and architecture evolution

**Objective:** assess and, where justified, evolve selected modular-monolith domains into independently deployable services.

**Planned work**
- Measure actual workload, latency, availability, deployment bottlenecks, team ownership and scaling pressure.
- Review domain boundaries, data ownership and inter-module dependencies.
- Select one candidate domain for a controlled extraction pilot only if readiness criteria are met.
- Define service API/event contracts, tenant-context propagation, identity and authorization, observability, data migration and consistency strategy.
- Establish independent deployment, backup, recovery, monitoring, incident response and rollback.
- Run parallel verification or controlled migration where required; preserve auditability and data integrity.
- Review outcomes before considering further extractions.

**Exit criteria**
- The extracted service provides a measurable operational or business benefit.
- Data ownership and failure behaviour are explicit.
- Security, tenant isolation, monitoring, recovery and rollback are proven.
- Further extraction is approved through an ADR and Product Owner decision.

## 7. Current priority register

The following are planning priorities based on the latest recorded project documentation, not a fresh source-code or production audit. Confirm their status against the live checklist and repository before assigning work.

### 7.1 Admissions
- Product Owner UAT of merit generation, approval, publication and finalization.
- End-to-end applicant regression, including document extraction and email delivery.
- Reconcile eligibility, qualification marks, imports, tie-breaking and seat allocation.
- Verify enrolment and PRN allocation.
- Confirm public tracking security and production email/password-recovery reliability.

### 7.2 Finance
- Verify fee ledger balances and fee-head outstanding breakup in student and administrator views.
- Run full/partial payment, adjustment and refund regression with ledger reconciliation.
- Verify receipts, permissions, MFA and audit behaviour.
- Verify Accounting/GL and Budget Management scope and implementation.
- Complete Procurement, Inventory and GST business UAT; track statutory and valuation gaps separately.
- Verify Razorpay test-mode checkout, webhook/idempotency and ledger/receipt reconciliation before live enablement.

### 7.3 Examinations
- Complete regression of marks, grading, result processing and publication.
- Verify confidential-paper access and print/export watermark controls.
- Confirm institutional promotion and backlog rules.
- Track advanced moderation and external examiner capabilities separately.

### 7.4 Web and Mobile
- Complete permission-driven navigation with working routes for every visible item.
- Verify responsive layouts, accessibility, empty/loading/error states and audit-sensitive actions.
- Treat Mobile as a separate delivery workstream; do not equate an Expo scaffold with a completed student or guardian app.

### 7.5 Accreditation & IQAC
- Keep the module as a planned domain until implementation is verified.
- Validate official framework versions and metric definitions before development of calculations and exports.
- Prioritize traceable reuse of authoritative ERP data and controlled evidence workflows.

## 8. Cross-cutting delivery requirements

These requirements apply to every phase and module:

- Institution and organization-unit authorization, including cross-institution negative tests.
- Consistent role/permission catalogue and least-privilege access.
- Audit events for sensitive state changes, approvals, financial operations and document lifecycle.
- Data validation, idempotency and transaction handling for multi-step operations.
- Private file storage, authorized downloads, file validation and retention controls.
- Consistent API error handling and backwards-compatible contracts.
- Shared Web design system, accessible forms, tables, dialogs and status patterns.
- Bulk import/export validation, error reporting and reconciliation where applicable.
- Notification templates, delivery status, retries and operational visibility.
- Data privacy, consent, purpose limitation and retention appropriate to the workflow.
- AI output review, confidence/exception handling and human approval for consequential decisions.
- Performance, monitoring, backup, restore and incident response appropriate to the release.

## 9. Milestone and release acceptance

A phase or release is accepted only when all applicable gates below are satisfied:

1. Scope, business rules and acceptance criteria are approved.
2. Dependencies and affected modules are identified.
3. Code review and database migration review are complete.
4. API automated tests pass for changed and affected workflows.
5. Web tests, lint, TypeScript and production build pass where applicable.
6. Mobile tests, type-check and build pass where applicable.
7. Tenant isolation and authorization regression pass.
8. Audit, privacy and file-access controls are verified.
9. Backup, migration, deployment and rollback plans are approved.
10. UAT evidence exists for critical business workflows.
11. Production deployment is followed by smoke tests and monitoring.
12. Checklist, release notes and affected canonical documents are updated.

### 9.1 Status vocabulary

Use the following consistently:

- **Done — production verified:** deployed and verified in the intended production environment.
- **Done — local verified:** implemented and verified locally; production parity is not confirmed.
- **Partial:** some required behaviour exists; remaining scope is recorded.
- **Pending:** not implemented or not yet verified.
- **Deferred:** intentionally outside the current delivery scope.
- **Needs verification:** evidence is incomplete or documents disagree.

A passing test suite does not automatically prove business acceptance or production readiness. Record the date, environment and evidence for material completion claims.

## 10. Dependencies and sequencing

| Capability | Depends on | Enables |
|---|---|---|
| Institution, identity and authorization | Platform foundation | All institution workflows |
| Academic catalogue | Institution structure and configuration | Admissions eligibility, registration, examinations |
| Student identity and enrolment | Admissions and academic catalogue | Student records, finance, attendance, examinations |
| Admissions | Identity, academic catalogue, document and notification services | Enrolment and student lifecycle |
| Finance core | Student/admission references, institutional financial configuration | Payments, refunds, accounting and budgets |
| Procurement and inventory | Finance controls, suppliers, items and warehouses | Institutional purchasing and stock control |
| Examinations | Academic catalogue, student enrolment and assessment rules | Results, progression and accreditation data |
| Student/guardian self-service | Student records, authorization and domain APIs | Web/mobile self-service |
| Accreditation & IQAC | Stable source data from academic, student, examination, HR and finance domains | Quality reporting and accreditation submissions |
| Future microservices | Stable domain boundaries and operational readiness | Independent deployment and scaling |

Dependencies are logical, not necessarily strict sequential blockers. Parallel work requires explicit interface agreements and testable integration points.

## 11. Risk register

| Risk | Potential impact | Planned mitigation |
|---|---|---|
| Stale or contradictory documentation | Incorrect implementation and rework | Maintain canonical documents and clear ownership |
| Tenant or permission leakage | Critical privacy/security incident | Server-side scoping, centralized authorization and negative tests |
| Financial balance inconsistency | Incorrect dues, refunds or reporting | One authoritative ledger calculation and reconciliation tests |
| Institution-specific policy differences | Incorrect admission or examination outcomes | Configurable, versioned rules with institutional approval |
| Unreliable email/provider delivery | Applicant activation and notifications blocked | Delivery monitoring, retry policy and tested fallback |
| Hosting/runtime constraints | Deployment or background processing failures | Verify limits and operational capability before committing features |
| Mobile scope expansion | Pilot delay and duplicated effort | Separate mobile roadmap and prioritize agreed journeys |
| Regulatory framework changes | Incorrect accreditation reports | Versioned definitions, official-source validation and change-impact review |
| AI extraction errors | Incorrect applicant or accreditation data | Human verification, confidence/exception handling and audit |
| Premature microservices | Higher cost, complexity and delivery delay | Modular monolith first; evidence-based extraction gates |
| Cross-domain data coupling | Difficult future change and extraction | Domain ownership, explicit interfaces and no uncontrolled cross-module writes |
| Incomplete backup/restore | Data loss or prolonged outage | Scheduled backups and tested recovery procedures |

## 12. Governance and change control

- **Product Owner:** owns product priorities, scope, acceptance criteria, pilot commitments and business sign-off.
- **Technical Lead / Architect:** owns technical approach, dependency assessment, architecture quality, security review and ADRs.
- **Domain owner:** validates domain rules, workflows, data quality and UAT evidence.
- **Delivery contributors:** implement, test, review and document changes in accordance with the approved plan.

Every material scope change should record:
- Business problem and expected value.
- Affected users, modules and workflows.
- Dependencies and displaced priorities.
- Data, security, privacy and regulatory impact.
- Acceptance criteria and test approach.
- Delivery effort, cost and operational impact.

Architecture changes, including service extraction, require an ADR. A phase should not be declared complete solely because its planned code has been merged.

## 13. Document relationships

| Document | Responsibility |
|---|---|
| `README.md` / documentation index | Document catalogue and source-of-truth rules |
| `design.md` | Product experience, personas, workspaces, workflows and functional design |
| `architecture.md` | Technical architecture, module boundaries, tenancy, data and integration decisions |
| `plan.md` | Delivery phases, milestones, priorities, dependencies and release sequencing |
| `product-checklist.md` / canonical checklist | Feature-level scope and current implementation/verification status |
| `security.md` | Security requirements, access control, privacy and threat considerations |
| `api-unit-test.md` | API test strategy and coverage |
| `web-unit-test.md` | Web test strategy and coverage |
| `mobile-unit-test.md` | Mobile test strategy and coverage |
| `quality-and-operations.md` | Quality gates, deployment, monitoring, backup, recovery and operational procedures |
| `development-guide.md` | Coding conventions and safe-change rules |
| `changelog.md` | Historical decisions and change record |

If filenames differ in the active repository, update this table to the canonical filenames rather than creating duplicate documents.

## 14. Review cadence

Review this plan:
- At the start and end of each delivery phase.
- During release planning when dependencies or priorities change.
- When a major institutional policy or regulatory framework changes.
- Before approving a new paid dependency or infrastructure commitment.
- Before any proposed microservice extraction.
- When production evidence materially changes the understanding of feature readiness.

The Product Owner approves changes to delivery scope and priority. Technical architecture decisions are documented separately and must remain consistent with the approved product plan.
