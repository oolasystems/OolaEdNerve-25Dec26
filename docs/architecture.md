# OolaEdNerve — Technical Architecture

**Document ID:** OEN-ARCH-001  
**Version:** 2.0  
**Status:** Canonical working architecture baseline  
**Owner:** Oola Systems  
**Product:** OolaEdNerve — AI-ready Higher Education ERP  
**Architecture style:** API-first modular monolith, designed for selective future decomposition into domain-aligned microservices  
**Last consolidated:** 20 December 2026  
**Review cadence:** At every major release and at least quarterly

---

## Document control

| Item | Description |
|---|---|
| Purpose | Define the current architecture, module boundaries, cross-cutting standards, deployment topology, and a safe evolution path toward microservices. |
| Audience | Product owner, enterprise architect, technical leads, backend/web/mobile developers, QA, DevOps and security reviewers. |
| Normative language | **MUST** indicates a mandatory rule; **SHOULD** indicates a strong recommendation; **MAY** indicates an optional approach subject to approval. |
| Source of truth | Current source code, migrations, configuration and production environment are authoritative for implementation facts. This document is the target architecture and decision baseline, not proof that every described capability is implemented. |
| Related documents | `product-checklist.md`, `design.md`, `security.md`, `plan.md`, `api-unit-test.md`, `web-unit-test.md`, `mobile-unit-test.md`, `quality-and-operations.md`, and the documentation index. |

## 1. Executive summary

OolaEdNerve is a multi-institution higher-education ERP operated by Oola Systems. It provides institutional administration and operational workflows across admissions, academic management, student records, finance, examinations, attendance, communication, mentoring, accreditation and related services.

The current implementation direction is an **API-first modular monolith**:

- Laravel is the single backend application and authoritative business-rule, identity, authorization and data-access boundary.
- React is the web client for platform, institution, staff, applicant and student workflows.
- React Native with Expo is the mobile client, following the same domain concepts and API contracts while using mobile-appropriate navigation and interaction patterns.
- MySQL/MariaDB is the operational relational database.
- Shared capabilities such as authentication, authorization, audit, notifications, document storage and reporting are implemented as platform capabilities rather than duplicated independently by each module.

The modular monolith is intentional. It minimizes deployment and operational complexity while the product and domain boundaries mature. The codebase MUST establish strong module ownership and explicit contracts now so that selected domains can later be extracted into independent services without rewriting the whole product. The React + Vite Web client will also support an installable Progressive Web App (PWA) experience. The PWA is a delivery mode of `ednerve-web`, not a second frontend or a replacement for the Expo application; it MUST reuse the same API contracts, authentication, permissions, tenancy and business logic.

Future microservices are **candidates, not a commitment to split every module**. Extraction must be justified by independent scaling, release cadence, reliability, security isolation, organizational ownership or integration needs. A separate database per service is a future target for extracted services, not a requirement to introduce distributed data management prematurely.

## 2. Architecture goals and non-goals

### 2.1 Goals

1. Deliver complete, secure and maintainable higher-education workflows.
2. Support multiple universities and colleges with strict institution-level data isolation.
3. Provide consistent capabilities across Web and Mobile without duplicating business rules.
4. Keep the initial architecture simple to deploy, test, operate and support.
5. Establish domain boundaries that can become service boundaries later.
6. Preserve existing API contracts and production data during incremental evolution.
7. Support configurable institutional processes without hard-coding one university's policies into the platform.
8. Provide auditable workflows for financial, academic, admissions and administrative decisions.
9. Enable integration with payment, email, SMS, file-storage, AI and regulatory/accreditation systems through replaceable adapters.
10. Keep MVP infrastructure costs low; new paid infrastructure requires Product Owner approval.

### 2.2 Non-goals for the current phase

- No immediate conversion to microservices.
- No distributed database or cross-service transaction infrastructure while the product remains a modular monolith.
- No Kubernetes or service mesh requirement for the current hosting model.
- No duplicate web/mobile business logic for consequential calculations.
- No direct client-to-database access.
- No tenant switching or many-institution membership model under the current tenancy decision.
- No blockchain adoption merely to label audit records immutable; any such feature requires a documented threat model and evidence of benefit.
- No claim of regulatory or accreditation compliance without validation against the applicable current official framework.

## 3. Architectural principles

| Principle | Required application |
|---|---|
| Domain-oriented modularity | Group code by major business domains and enforce ownership of domain rules and data. |
| Backend authority | The API validates, authorizes and executes all business operations. Client-side guards are usability controls only. |
| Tenant isolation by default | Institution context is derived from the authenticated principal and enforced on every relevant operation. |
| One source of truth | A business fact is owned by one domain; other domains consume it through defined interfaces. |
| Explicit contracts | Cross-module calls use stable service interfaces, events or documented API contracts rather than hidden table coupling. |
| Simplicity first | Prefer the simplest design that meets current requirements and operational constraints. |
| Secure by design | Apply least privilege, private storage, auditability, data minimization and secure defaults. |
| Reversible evolution | Use additive migrations, compatibility windows and rollback plans. |
| Observable operations | Important workflows emit structured logs, metrics and audit events without leaking secrets or unnecessary personal data. |
| Testable workflows | Every module has unit, feature/API and relevant client tests, including authorization and tenant-isolation cases. |
| Configurable institutions | Institution-specific policies, calendars, grading rules and fee structures are data/configuration where appropriate. |
| Human accountability for AI | AI output is advisory for consequential decisions and must be reviewed by authorized humans. |

## 4. Current technology baseline

The following is the recorded project baseline. It MUST be checked against `composer.lock`, package lock files, hosting configuration and production runtime before dependency or infrastructure changes.

| Layer | Recorded baseline | Architectural responsibility |
|---|---|---|
| Backend API | PHP 8.x, Laravel 13, Laravel Sanctum | Authentication, authorization, validation, domain workflows, persistence, integrations and API contracts. |
| Database | MySQL/MariaDB | Relational operational data, constraints, indexes, transactions and reporting queries. |
| Web | React 19, TypeScript, Vite, React Router, Tailwind CSS 4 | Responsive institution and user workspaces; consumes API only. The same build supports installable PWA capabilities through a manifest and service worker. |
| PWA runtime | Web App Manifest, service worker, Workbox-compatible caching strategy, browser storage APIs | Installability, app-shell caching, controlled offline experience, update lifecycle and optional web push; exact libraries are selected after repository compatibility review. |
| Web data access | Shared Axios/API client; TanStack Query where adopted; React Hook Form/Zod where adopted | Centralized HTTP behavior, cache/state synchronization and client validation. |
| Mobile | React Native, Expo, Expo Router | Mobile task journeys, secure session handling, notifications and offline-tolerant UX where approved. |
| API hosting | MilesWeb shared hosting (recorded) | Current deployment target; verify PHP extensions, queue/cron, storage and resource limits. |
| Web hosting | Cloudflare Pages/Workers static SPA (recorded) | Static web delivery and SPA routing; no secrets in client build variables. |
| Source control | GitHub repositories under Oola Systems | Version control, reviews, CI and release traceability. |
| AI integrations | Provider adapters, including approved external AI APIs | OCR/extraction and assistance; provider-specific details must not leak into domain rules. |

### 4.1 Dependency management

- Keep dependencies pinned by lock files.
- Do not upgrade major framework or runtime versions as part of unrelated feature work.
- Review security advisories and compatibility before upgrades.
- Avoid adding libraries that duplicate existing project capabilities.
- Keep server credentials in server-side environment configuration.
- `VITE_*` and `EXPO_PUBLIC_*` values are public build-time values and MUST NOT contain secrets.

## 5. System context and application topology

### 5.1 Logical context

```text
                 +-----------------------------+
                 |       Users / Personas      |
                 | Platform, Institution,      |
                 | Staff, Applicant, Student,  |
                 | Parent/Guardian (approved)  |
                 +--------------+--------------+
                                |
                 +--------------+--------------+
                 |                             |
          +------+-------+              +------+-------+
          | React Web SPA|              | Expo Mobile  |
          | Workspaces   |              | App          |
          +------+-------+              +------+-------+
                 |                             |
                 +--------------+--------------+
                                |
                         HTTPS / JSON API
                                |
                  +-------------v--------------+
                  |       Laravel API          |
                  | Modular Monolith           |
                  |                            |
                  | Identity & Access          |
                  | Academic / Admissions      |
                  | Student / Finance          |
                  | Examination / Attendance   |
                  | Shared Platform Services   |
                  +-------------+--------------+
                                |
                     +----------v----------+
                     |   MySQL / MariaDB   |
                     +---------------------+
                                |
           +--------------------+--------------------+
           |                    |                    |
      Private file         Payment / email       AI / OCR and
      storage              / SMS adapters        other providers
```

### 5.2 Application responsibilities

**Laravel API MUST:**
- own business rules, calculations and workflow transitions;
- validate all incoming data and relationships;
- derive the authenticated user's institution context;
- enforce role, permission, record ownership and organizational scope;
- persist data transactionally;
- create audit records for sensitive operations;
- control access to private files;
- expose stable, documented API responses;
- integrate with external providers through adapters.

**Web and Mobile MUST:**
- call the API through shared, controlled client layers;
- render only navigation and actions appropriate to the authenticated persona and granted permissions;
- handle loading, empty, validation, error, success and access-denied states;
- avoid implementing authoritative fee, merit, grade, eligibility or accounting calculations;
- never access the database directly;
- never treat hidden navigation as security enforcement.

### 5.3 Trust boundaries

1. Public internet to web/mobile clients.
2. Web/mobile clients to Laravel API.
3. Laravel API to operational database.
4. Laravel API to private file storage.
5. Laravel API to payment, messaging, AI and other third-party providers.
6. Future service-to-service boundaries if microservices are introduced.

Each boundary requires authentication or provider authentication, authorization where applicable, input validation, secure transport, rate limiting where appropriate and observability.

## 6. Tenancy and identity model — Design A

### 6.1 Binding decision

**One tenant = one university or college.** Organization units such as faculties, schools, departments, campuses and offices are divisions within that institution, not separate tenants.

The active identity model is:

- Platform users: `account_type = platform`; `institution_id` is null where the schema defines it so.
- Institution users: `account_type = institution`; `institution_id` identifies exactly one institution.
- An institution user belongs to one institution under this design.
- Organization-unit scope is an additional authorization boundary within the institution.
- Platform users may perform cross-institution operations only when explicitly authorized and audited.

### 6.2 Prohibited assumptions

- Do not introduce a `tenant_user` or `institution_user` membership pivot.
- Do not introduce multi-institution switching.
- Do not revive the retired global-user/membership-pivot Design B without a formal ADR and Product Owner approval.
- Do not trust a client-supplied `institution_id` as proof of tenant access.

### 6.3 Enforcement requirements

Every institution-owned read and write MUST be scoped, including:
- list, detail, search and autocomplete queries;
- create, update, delete, approve, publish and reverse operations;
- bulk import and export;
- reports, dashboards and analytics;
- file upload, preview and download;
- queued jobs, scheduled tasks and notifications;
- payment callbacks and reconciliation;
- audit-log access.

The server derives institution context from the authenticated user or a narrowly defined trusted system context. Related records MUST be checked for institution consistency. Organization-unit constraints are applied in addition to institution isolation.

### 6.4 Database constraints

Where practical:
- include `institution_id` on institution-owned tables;
- index tenant-scoped query paths;
- use composite foreign keys or equivalent validation where they materially prevent cross-institution relationships;
- enforce unique business keys within the correct institution scope;
- use explicit short index names to avoid MySQL identifier-length errors;
- use database constraints as defence in depth, not as a replacement for authorization.

## 7. Backend modular monolith

### 7.1 Module catalogue and ownership

The following are logical bounded contexts. Exact folder names and class locations must follow the current repository conventions; this table defines domain responsibility rather than asserting that every module already has a physically isolated package.

| # | Domain module | Owns | Key dependencies | Future service candidacy |
|---:|---|---|---|---|
| 1 | Platform & Institution Administration | Institution provisioning, institution profile, configuration, organization hierarchy and platform operations | Identity, audit, notifications | Medium |
| 2 | Identity, Roles & Security | Users, authentication, roles, permissions, MFA, sessions and security events | Shared audit, notification | High as a platform identity service, but extract only with mature identity boundaries |
| 3 | Academic Core | Academic years/sessions, programmes, departments, courses, subjects, curriculum, course structure, batches and sections | Institution, student | High |
| 4 | Admissions | Applicant lifecycle, application forms, eligibility, documents, review, merit, counselling, offers and admission conversion | Identity, Academic, Student, Finance, files, notifications | High |
| 5 | Student Records & Enrolment | Student profile, enrolment, student documents, certificates and student lifecycle | Academic, Identity, files, audit | High |
| 6 | Finance | Fee structures, assessment, student ledger, payments, receipts, adjustments, refunds, accounting, budgets, procurement, inventory and GST | Student, Academic, payment adapters, audit | Very high |
| 7 | Timetable & Attendance | Timetables, class/period scheduling, attendance capture, leave and attendance summaries | Academic, Student, Identity | High |
| 8 | Examination & Results | Exam setup, question papers, exam duties, marks, moderation, grading, result processing and publication | Academic, Student, Identity, files | Very high |
| 9 | Mentoring & Guardian Assignment | GFM/TG/mentor assignment, meetings, notes, follow-up and approved guardian relationships | Student, Identity, notifications | Medium–high |
| 10 | Communication & Notifications | Announcements, messages, delivery preferences and notification orchestration | Identity, all domains via events | High shared capability |
| 11 | Reports & MIS | Cross-domain reporting, dashboards, exports and scheduled reports | Read interfaces from domain modules | High, especially for independent analytics workloads |
| 12 | Accreditation & IQAC | Framework versions, criteria, metrics, evidence, SSR/AQAR, quality initiatives and accreditation submissions | Academic, Admissions, Student, Examination, Finance, HR/research data | High once framework and data ownership mature |
| 13 | Training & Placement | Training events, employer relationships, drives, applications, offers and placement reporting | Student, Academic, Communication | Medium–high |
| 14 | Shared File & Document Services | File metadata, private storage access, scanning, retention, evidence and authorized download | All domains | High shared platform capability |
| 15 | Integration Adapters | Payment, email, SMS, AI/OCR, external regulatory and other provider connections | Domain services | High where integration scale warrants |

Additional domains such as HR, payroll, library, hostel, transport, alumni, research and campus services may be introduced through product governance. Their addition must not create duplicate master records owned by existing domains.

### 7.2 Internal module structure

A module SHOULD group its code around the domain and expose a small public interface. A typical Laravel module may contain:

```text
app/
  Modules/
    Finance/
      Application/
        Actions/
        DTOs/
        Queries/
      Domain/
        Models/
        Services/
        Rules/
        Events/
        Exceptions/
      Http/
        Controllers/
        Requests/
        Resources/
        Routes/
      Infrastructure/
        Gateways/
        Repositories/
      Policies/
      Tests/
```

This is a logical target layout, not a mandate to relocate all existing code in one refactor. Preserve current repository conventions and migrate incrementally.

### 7.3 Module rules

1. A module owns its domain rules and authoritative write operations.
2. Controllers remain thin; reusable business behavior belongs in domain/application services.
3. Other modules MUST NOT silently mutate another module's tables.
4. Cross-module operations use a documented application service/interface or domain event.
5. Shared utilities must be genuinely cross-cutting; do not turn a generic `Common` module into a dumping ground.
6. Use transactions for multi-record workflows within the monolith.
7. Avoid circular dependencies. A module may depend on another module's public contract, not its internal implementation.
8. Each module owns its validation, authorization policies, resources, tests and audit semantics.
9. Keep route naming and API response conventions consistent.
10. Module boundaries are logical now; they need not imply separate deployment units.

### 7.4 Cross-module workflow examples

**Admission to enrolment**
1. Admissions validates and approves the application.
2. Admissions emits or invokes the approved admission-conversion operation.
3. Student Records creates the student profile/enrolment using a controlled interface.
4. Academic assigns the student to the applicable programme/session/section.
5. Finance creates the approved fee assessment according to institutional policy.
6. Each domain records its own audit events and the workflow uses an idempotency key to avoid duplicate conversion.

**Fee assessment and payment**
1. Finance calculates the payable assessment using approved fee structures and adjustments.
2. Payment adapter initiates payment and verifies provider callbacks server-side.
3. Finance allocates confirmed payment to fee dues and records receipt/ledger effects transactionally.
4. Student and admin views read the same authoritative balance calculation.
5. Refunds and reversals are explicit audited ledger operations; historical entries are not overwritten.

**Examination result publication**
1. Examination creates exam events and assessment components.
2. Marks are entered and validated by authorized users.
3. Moderation and approval gates are applied.
4. Result publication creates immutable/versioned published snapshots.
5. Student-facing result views read only published data; corrections create controlled revisions.

## 8. Domain data ownership and integrity

### 8.1 Ownership map

| Data entity | Owning domain | Consumers |
|---|---|---|
| Institution and organization hierarchy | Platform & Institution Administration | All domains |
| User, role, permission, MFA and session | Identity & Security | All domains |
| Programme, subject, curriculum and academic session | Academic Core | Admissions, Student, Examination, Timetable, Reports |
| Applicant and application | Admissions | Student conversion, Finance where applicable, Reports |
| Student profile and enrolment | Student Records | Academic, Finance, Examination, Attendance, Mentoring, Placement |
| Fee assessment, allocation, receipt and refund | Finance | Student portal, Reports, Admissions where applicable |
| Attendance | Timetable & Attendance | Student, Mentoring, Reports, Accreditation |
| Exam marks, grades and published results | Examination | Student, Academic, Accreditation, Reports |
| Mentor/guardian assignment | Mentoring & Guardian Assignment | Student, Communication |
| Accreditation metric/evidence/submission | Accreditation & IQAC | Reports and source domains |
| Notification delivery state | Communication & Notifications | All domains |
| File metadata and storage access policy | Shared File & Document Services | All domains; business ownership of document meaning remains with the originating domain |

### 8.2 Data rules

- The owning domain is responsible for validation and lifecycle.
- Consumers should query through domain services or read interfaces.
- Cross-domain reports may use purpose-built read models, but must not become alternate write masters.
- Avoid duplicated personal, academic or financial facts.
- Store derived values only when needed for performance or historical snapshots, and define recalculation/version rules.
- Preserve historical financial and academic records; use correction/reversal workflows rather than destructive edits.
- All monetary values use fixed-precision decimal types and explicit currency context.
- Time zones, academic sessions, effective dates and reporting periods must be explicit.

### 8.3 Finance invariant

For each fee head and applicable fee due, the authoritative outstanding balance must be derived from the ledger/allocation model. At minimum:

`outstanding = assessed_payable - allocated_payments - approved_credits_or_adjustments`

The exact formula must reflect the actual ledger model and must not double-count approved fee adjustments. `paid_amount` and `outstanding_amount` are different concepts. Student and administrator views MUST use the same authoritative calculation and show consistent fee-head breakdown, session labels and payment status. A paid fee row must not appear as an outstanding due. A partially paid row must show the actual remaining balance.

### 8.4 Academic integrity

- Eligibility, merit, grade, GPA and promotion calculations are server-side.
- Rules are versioned/configurable where institutional policies differ.
- Published results and approved merit lists retain their approval/version history.
- AI-extracted applicant data must be reviewed where it affects eligibility or selection.

## 9. API architecture and contracts

### 9.1 API responsibilities

The Laravel API is the shared application interface for Web, Mobile and approved external integrations. It is not a separate end-user product.

The API MUST provide:
- authenticated access for protected operations;
- server-side authorization and institution scope;
- request validation and consistent error responses;
- stable resource representations;
- pagination, filtering and sorting conventions;
- idempotency for payment callbacks, imports and other retry-sensitive operations;
- audit events for consequential operations;
- rate limiting for public and sensitive endpoints;
- versioning/deprecation policy for breaking changes.

### 9.2 API design conventions

- Use resource-oriented routes and predictable HTTP semantics.
- Use API Resources/DTOs for stable response shaping where appropriate.
- Do not expose internal model serialization as an accidental public contract.
- Keep error structures consistent and actionable without leaking stack traces or secrets.
- Validate nested relationships and institution ownership.
- Use explicit status transitions for workflow entities.
- Avoid client-provided totals or calculated values as authoritative inputs.
- Bulk import/export endpoints must validate row-level errors, authorization and tenant scope, and provide traceable job status for long-running work.

### 9.3 API compatibility

1. Existing deployed contracts are preserved by default.
2. Add optional fields compatibly where possible.
3. Breaking changes require a documented version or migration plan.
4. Web and Mobile clients may be on different release schedules; maintain backward compatibility during rollout.
5. Deprecations require usage assessment, communication and a removal window.
6. Contract tests should cover high-value cross-client endpoints.

## 10. Web application architecture

### 10.1 Role-aware workspaces

The Web application is organized by workspace and domain module. It is not a separate application for every role.

Expected workspaces:
- Platform Operations
- Institution Administration
- Academic Staff
- Admissions Staff
- Applicant Portal
- Student Portal
- Parent/Guardian Portal, when relationship verification and access policy are approved
- Additional staff workspaces as module maturity requires

A user sees only the modules and actions allowed by the server-provided permission model. The web client may hide unauthorized navigation and guard routes for usability, but the API MUST independently enforce every operation.

### 10.2 Frontend structure

A representative feature-oriented structure:

```text
src/
  app/
    router/
    providers/
    layouts/
  shared/
    api/
    auth/
    components/
    hooks/
    utils/
    types/
  modules/
    academic/
    admissions/
    applicant-portal/
    public-portal/
    students/
    finance/
    examination/
    attendance/
    mentoring/
    communication/
    accreditation/
    reports/
```

Do not force a directory migration solely to match this illustration. Existing module ownership and tested conventions take precedence.

### 10.3 Navigation architecture

Navigation is a simplified task-oriented hierarchy inspired by the supplied school ERP references:

- **Workspace / primary area** → **category** → **task or detail**.
- Use persona-specific menus: platform, institution admin, staff, applicant, student and approved parent/guardian.
- Keep the top-level navigation concise; group related tasks under understandable categories.
- Example student Finance category: Payment Info → fee statement, outstanding dues, online payment history, offline payment history and receipts.
- Example student Examination category: exam schedule, hall ticket, results and grade history.
- Example Communication category: announcements, notifications and messages.
- Example Student Services category: certificates, document requests, mentoring and approved services.

Navigation must be generated from a single permission-aware definition or equivalent consistent source, not duplicated across unrelated sidebars. Do not expose internal backend module names as student-facing labels. Deep links must re-check authentication and authorization.

### 10.4 Design-system rules

The web client uses the shared design system and module-owned styles:
- central design tokens and theme definitions;
- shared layout and shell styles;
- shared UI and CRUD primitives;
- reusable cross-module patterns;
- feature-owned stylesheets for specialized behavior.

The supplied design-system audit found strong shared-component adoption but also remaining native controls and inline styles. These are not automatically defects. New or materially revised forms SHOULD use shared controls when semantics, validation and styling remain equivalent. Complex examination, finance, security and print tables may retain semantic native tables where required.

The audit recorded 217 shared Button usages, 179 native button usages, 288 FormField usages, 187 shared Input usages, 120 native select usages, 23 DataTable usages and 42 native table usages in the audited snapshot. These are source counts, not defect counts.

`FormField` usage must preserve label/control association, hints, error messaging and accessibility attributes. Do not replace native controls mechanically where browser validation, specialized filtering or keyboard behavior would change.

### 10.5 Responsive and accessibility requirements

- Support desktop, tablet and mobile browser layouts.
- Test widths including 320px, 375px, 768px and desktop.
- Ensure keyboard access, visible focus, semantic labels and screen-reader status.
- Dialogs must manage focus entry, containment and return.
- Long tables must provide intentional horizontal scrolling or responsive alternatives.
- Verify light/dark theme contrast and status colors.
- Print views must be tested separately from screen layouts.

### 10.6 Progressive Web App (PWA) architecture

The PWA is an installable, mobile-capable delivery mode of the existing React + Vite `ednerve-web` application. It MUST NOT fork business logic, introduce a separate API, or weaken the existing Laravel authorization and Design A tenancy model. Desktop Web remains fully supported. The PWA experience may use responsive layouts and a mobile-specific navigation shell while sharing domain components, route definitions, API clients, validation schemas and design tokens where appropriate.

**Core building blocks**
- A valid Web App Manifest with stable application identity, `name`/`short_name`, `start_url`, `scope`, `display: standalone`, theme/background colors, orientation where justified, and versioned 192px/512px icons including maskable variants.
- A service worker registered only in production (or an explicitly configured test environment), with a documented update and recovery lifecycle. Vite PWA tooling such as `vite-plugin-pwa` MAY be used after confirming the installed Vite version and dependency compatibility; avoid adding overlapping service-worker libraries.
- Precache only versioned static application shell assets. Use runtime caching only for explicitly classified resources. API responses, authenticated pages, private documents, financial/student records and institution-specific data MUST NOT be placed in a broad shared cache.
- Use network-first or no-store behavior for authenticated API data unless a reviewed endpoint-specific policy explicitly permits a short-lived private cache. Never cache login, logout, token, password, MFA, payment, upload, download or other sensitive mutation responses in the service worker.
- Provide explicit online/offline/poor-connectivity state, stale-data labels, retry controls and clear recovery messaging. Offline mode MUST NOT imply that a mutation was saved to the server.

**Offline data and synchronization**
- IndexedDB MAY store only approved, minimal, institution-scoped read data with documented purpose, schema version, TTL, encryption/at-rest assumptions, user/session ownership and deletion rules. Browser storage is not a secure vault; highly sensitive information MUST remain online-only.
- Clear or invalidate private cached data on logout, account change, institution/session context change, permission refresh, expiry and detected authorization failure. Do not allow data from one user or institution to appear in another session.
- Background Sync is an optional progressive enhancement, not a guaranteed browser capability. Provide a foreground retry/sync path and handle browsers that suspend or deny background work.
- Offline writes are disabled by default. Any approved queue must be operation-specific and include server-side authorization on replay, idempotency keys, expiry, conflict detection/resolution, audit attribution, duplicate prevention, user-visible pending/succeeded/failed states and a safe discard path. Financial transactions, refunds, admissions submission, examination marks/results, approvals, privileged changes and other high-impact operations remain online-only unless a separately approved threat and conflict design explicitly permits otherwise.
- Never persist access tokens or refresh tokens in ordinary localStorage or IndexedDB. Follow the established authentication model; assess secure, HttpOnly, SameSite cookie/BFF patterns where compatible. If browser token storage is unavoidable, document the threat model and use the least-exposed short-lived approach supported by the current API.

**Device and browser capabilities**
- Camera, file picker, share, geolocation, clipboard and notifications are progressive enhancements behind feature detection, explicit user action and least-privilege permission requests. Provide accessible fallbacks.
- Document capture/upload must reuse existing API validation, file type/size limits, malware controls, private storage and authorization. Browser camera access does not replace server-side file validation.
- Web Push requires HTTPS, explicit opt-in, subscription lifecycle management, unsubscribe/revocation, notification preferences and server-side authorization. Push payloads MUST avoid sensitive academic, personal and financial data; notifications are prompts, not access grants.
- iOS/iPadOS installation and push behavior varies by OS version and installation state. Test installed Home Screen mode separately from Safari tabs; do not promise feature parity with Android or native Expo.

**Security, privacy and tenancy**
- Serve the PWA only over HTTPS in production. Define a restrictive Content Security Policy and review service-worker scope, script supply chain, dependency updates and cache poisoning risks.
- Service-worker scope MUST be limited to the intended EdNerve origin/path. Do not intercept unrelated applications hosted on the same origin.
- The service worker is not an authorization layer. Every API request and replayed operation is authenticated and authorized by Laravel, with institution scope derived from the authenticated server context.
- Do not store secrets in `VITE_*` variables, manifest metadata, browser storage, logs or notification payloads. Do not expose one institution's cached data to another institution.
- Define data minimization, retention, purge, shared-device behavior and user-facing privacy guidance before enabling offline records.

**Release and update behavior**
- Deploy the PWA as the existing static SPA through the current Cloudflare Pages delivery path, subject to cache-header and service-worker scope verification. The Laravel API deployment remains independent.
- Use immutable/content-hashed assets and conservative HTML/manifest/service-worker caching. Ensure SPA fallback does not cache private API responses.
- New service-worker versions must not strand users on incompatible cached assets. Use an explicit update notification and controlled activation/reload flow; avoid silently forcing reload during data entry.
- Provide a documented rollback/disable strategy for a faulty worker, including a safe worker update that clears obsolete caches. Validate offline and update behavior after production deployment.

**Architecture evolution**
- Keep PWA-specific code in a small platform layer (manifest, registration, install prompt, connectivity, cache policy, sync coordinator and notification subscription) rather than spreading browser checks through business modules.
- Use capability detection and graceful degradation; do not assume Background Sync, Push, camera or storage quota behavior is uniform across browsers.
- PWA and Expo may share API contracts, domain types and documented workflow semantics, but must retain platform-appropriate storage, navigation and device integration.

## 11. Mobile application architecture

### 11.1 Product role

The Mobile application is a first-class client of the same Laravel API. It should prioritize frequent, short, user-centered tasks and avoid reproducing the full desktop administration interface on a small screen.

The current repository and release state must be checked before describing mobile features as implemented. The architecture direction includes student, parent/guardian and selected staff journeys.

### 11.2 Navigation model

- Authenticated app shell with profile, notifications and institution context.
- Persona-aware home/dashboard.
- Primary areas such as Academics, Attendance, Finance, Examination, Communication, Student Services and Profile, subject to permissions.
- Category landing screens with grouped actions.
- Detail/action screens for bills, payment history, receipts, timetable, attendance, results, certificates, requests and notifications.
- Consistent back navigation, deep-link handling and empty/error states.

Parent/guardian access is distinct from student access. It requires a verified relationship and explicit data entitlements; it must not inherit unrestricted student access.

### 11.3 Mobile-specific requirements

- Store tokens using platform secure storage; do not store secrets in plain local storage.
- Handle interrupted connectivity and retry safely.
- Cache only data approved for offline use and define expiry/clearance behavior.
- Use push notifications as a delivery channel, not as proof of authorization.
- Revalidate authorization when opening deep links or sensitive records.
- Request device permissions only when needed and explain why.
- Support accessible touch targets, dynamic text and platform back behavior.
- Do not queue sensitive financial or academic mutations offline unless a specific conflict/idempotency design is approved.

## 12. Shared platform capabilities

### 12.1 Identity and access

Centralize authentication, role/permission evaluation, MFA, sessions, password recovery and security events. Domain modules define required permissions but must use the shared authorization pipeline.

### 12.2 Audit

Audit records should capture actor, institution, action, target, timestamp, outcome and safe contextual metadata. Exclude passwords, tokens, secrets and unnecessary PII. High-risk actions such as approval, publication, financial adjustment, refund, role change and export require auditable events.

### 12.3 File and document storage

- Store sensitive files privately.
- Use authorized download/preview endpoints.
- Validate type, size and content; do not trust filename or browser MIME type.
- Record ownership, institution, category, checksum, version and retention metadata as appropriate.
- Prevent cross-tenant access and public bucket exposure.
- Use lifecycle policies and backups appropriate to legal/institutional retention.
- Scanned answer sheets, applicant documents and accreditation evidence require domain-specific access rules.

### 12.4 Notifications and communication

Provide a shared notification orchestration layer for in-app, email, SMS and push channels. Domain modules own message meaning and trigger events; shared services handle delivery, retry, templates, preferences and provider adapters. Avoid duplicate messages through idempotency and deduplication keys.

### 12.5 Reporting and exports

Reports must declare institution scope, reporting period, filters and data freshness. Large exports should run asynchronously, be authorized at creation and download time, and be audited. CSV/Excel imports must validate headers, types, duplicates, relationships and row-level errors.

### 12.6 AI and document extraction

AI services are adapters behind server-side interfaces. Provider changes must not require rewriting domain rules. AI results are untrusted suggestions, must be validated and reviewed for consequential decisions, and must not bypass authorization, audit or data-retention policies. Sensitive documents must not be sent to providers unless the provider, purpose, legal basis and data-handling terms are approved.

## 13. Integration architecture

External systems are accessed through adapters. Domain modules should depend on an internal interface, not directly on a provider SDK.

| Integration | Owning capability | Required controls |
|---|---|---|
| Payment gateway (including Razorpay where configured) | Finance payment adapter | Signature verification, idempotency, reconciliation, webhook replay protection, refund audit |
| Email/SMS providers | Notification adapter | Delivery status, retry policy, rate limits, template controls, suppression and privacy |
| Push notifications | Mobile notification adapter | Device-token lifecycle, consent/preferences, no sensitive data in notification payloads |
| AI/OCR providers | AI/document extraction adapter | Data minimization, provider controls, timeouts, validation, human review |
| Cloud/private file storage | File service | Private access, signed/authorized delivery, retention and backup |
| Regulatory/accreditation systems | Accreditation/integration module | Versioned formats, official definitions, approval and submission evidence |

## 14. Data architecture and persistence

### 14.1 Current monolith persistence

The current modular monolith uses a shared relational database. Logical module ownership must be maintained even when tables reside in one database.

- Each module owns its tables and write semantics.
- Cross-module foreign keys may be used where they preserve integrity and do not create unacceptable deployment coupling.
- Avoid direct cross-module SQL writes.
- Use migrations that are additive and safe for deployed data.
- Review indexes, foreign keys, uniqueness and identifier lengths against MySQL/MariaDB limits.
- Never use `migrate:fresh` or `migrate:refresh` against a database containing valuable data.
- MySQL DDL may partially apply because DDL statements can auto-commit; migration recovery must inspect actual schema state.

### 14.2 Transactions and consistency

Within the monolith, use database transactions for operations that must commit atomically. Use row locking or appropriate concurrency controls for balances, sequence allocation, approval transitions and stock quantities.

For future distributed workflows:
- use outbox/inbox patterns where reliable event delivery is required;
- make consumers idempotent;
- define retry, dead-letter and reconciliation procedures;
- use sagas/compensating actions for multi-service workflows;
- do not promise distributed ACID transactions across services.

### 14.3 Backup and recovery

Production operations must define:
- database backup frequency and retention;
- encrypted off-host backup location;
- file-storage backup and restore;
- recovery point objective (RPO) and recovery time objective (RTO);
- restore-test cadence;
- migration backup and rollback/forward-fix procedures;
- incident owner and escalation path.

Specific RPO/RTO targets must be approved against hosting capability and business requirements rather than invented in this document.

## 15. Security architecture

Detailed controls are specified in `security.md`. Architectural minimums include:
- HTTPS for all client/API/provider traffic;
- server-side authentication and authorization;
- institution and organization-unit scope enforcement;
- MFA for privileged users and sensitive actions according to policy;
- secure session/token lifecycle;
- validation, output encoding and injection protection;
- CSRF/CORS controls appropriate to the client and authentication model;
- rate limiting and abuse protection;
- private file storage and authorized downloads;
- encryption at rest where supported and appropriate;
- secrets management and rotation;
- audit logging and monitoring;
- dependency and vulnerability management;
- secure backup and recovery;
- privacy, retention and data-subject handling aligned with applicable law and institutional policy.

The security design should be mapped to current OWASP guidance, including API Security risks and mobile/web application risks. Security claims require evidence from configuration, tests and operational review.

## 16. Deployment and runtime topology

### 16.1 Recorded current deployment

| Component | Recorded target | Verification required |
|---|---|---|
| Laravel API | MilesWeb shared hosting | PHP/runtime version, extensions, document root, queue/cron support, storage permissions, limits, TLS and environment configuration |
| Web SPA / PWA | Cloudflare Pages/Workers static SPA | Build output, SPA fallback, environment variables, domains, CORS, manifest/icons, service-worker scope, cache headers, HTTPS, update/rollback and offline behavior |
| Database | MySQL/MariaDB | Exact version, SQL mode, backups, users/privileges, connection limits and migration state |
| Mobile | Expo build/distribution | App identifiers, signing, secure configuration, release channels and store requirements |
| Source | GitHub | Branch protection, review, CI, secrets and release tags |

### 16.2 Environment separation

Maintain distinct development, test/staging and production configuration. Production data must not be copied into development without approved anonymization and access controls. Secrets are environment-specific and must never be committed.

### 16.3 Release process

1. Review scope and acceptance criteria.
2. Run backend tests and static checks.
3. Run web lint, type-check, tests and production build.
4. Run mobile lint, type-check, tests and platform build checks when mobile is in scope.
5. Apply migrations in a controlled environment and inspect migration output.
6. Run tenant-isolation and role/permission regression tests.
7. Deploy using a documented release procedure.
8. Run smoke tests and critical workflow UAT.
9. Monitor errors, logs and provider integrations.
10. Record release evidence and rollback/forward-fix decision.

No deployment should be declared successful based only on a successful local build.

## 17. Observability and operations

### 17.1 Logging

Use structured logs with timestamp, severity, request/correlation ID, module, safe actor identifier and outcome. Never log credentials, tokens, full payment details or unnecessary PII. Production error responses must not expose stack traces.

### 17.2 Metrics

Track where feasible:
- API request volume, latency and error rates;
- authentication failures and rate-limit events;
- queue depth and job failures;
- payment initiation, callback and reconciliation outcomes;
- document upload/extraction failures;
- notification delivery and retry rates;
- database health and backup status;
- critical workflow completion and failure counts.

### 17.3 Audit versus application logs

Application logs support troubleshooting; audit records establish business accountability. They have different access, retention and integrity requirements and must not be treated as interchangeable.

## 18. Testing architecture

Testing strategy and current test inventory are maintained in `api-unit-test.md`, `web-unit-test.md` and `mobile-unit-test.md`.

Minimum layers:
1. Unit tests for calculations, domain rules and validators.
2. API/feature tests for workflows, persistence, permissions and tenant isolation.
3. Web component and page tests for states, interactions and permission-aware navigation.
4. Mobile component/navigation tests and device-specific behavior.
5. Integration tests for payment, notifications, storage and AI adapters using controlled fakes/sandboxes.
6. Contract tests for API responses consumed by multiple clients.
7. End-to-end tests for critical user journeys.
8. Security tests for authorization bypass, IDOR, upload abuse, rate limits and session lifecycle.
9. Performance tests for large imports, reports, search and peak workflows.
10. Manual UAT for visual, operational and institution-specific acceptance.

A test file existing is not proof that its test passes. Test documents must distinguish discovered, executed, passing, failing, skipped and environment-blocked tests.

## 19. Future microservices evolution strategy

### 19.1 Guiding rule

Do not split the monolith until the domain boundary, data ownership, operational need and team capability justify it. The target is **selective decomposition**, not microservices for their own sake.

### 19.2 Candidate assessment

| Candidate domain | Rationale for possible extraction | Preconditions |
|---|---|---|
| Finance | Distinct financial controls, payment integrations, reconciliation and potentially different scaling/compliance needs | Stable ledger model, API contracts, reconciliation, audit, service ownership and operational support |
| Examination & Results | Peak-period workload, confidential artifacts, independent release cycles and result publication | Stable result lifecycle, immutable published snapshots, access model and clear Academic/Student interfaces |
| Admissions | Seasonal high-volume applications, document processing and independent applicant experience | Stable application lifecycle, idempotent conversion to Student, document service contract |
| Academic Core | Shared master domain consumed by many modules; possible independent lifecycle and integrations | Explicit ownership of programmes/courses/curriculum and versioned read contracts |
| Student Records | Broadly consumed student lifecycle and sensitive documents | Stable student identity and enrolment contracts; migration and data ownership plan |
| Notifications | Provider scaling, delivery retries and independent operational concerns | Event contracts, outbox/inbox, idempotency and preference ownership |
| Accreditation & IQAC | Evidence-heavy reporting and framework-specific release cadence | Stable source-data APIs, framework versioning and evidence provenance |
| Reports & MIS | Read-heavy workloads and analytics isolation | Reliable data contracts, read models and privacy/tenant controls |
| Identity & Access | Central security capability across clients and services | Mature identity boundary, token strategy, federation and operational security ownership |

The order is indicative, not an approved extraction schedule. Actual extraction priority must be based on measured bottlenecks and business needs.

### 19.3 Microservice readiness gates

A candidate is eligible for extraction only when:
- its domain model and language are stable;
- it has a clear business owner and engineering owner;
- public interfaces are documented and versioned;
- it owns its data and write operations;
- cross-module dependencies are explicit and limited;
- authorization and tenant context propagation are defined;
- monitoring, alerting, deployment and on-call ownership exist;
- CI/CD and environment provisioning support independent releases;
- failure modes, retries, idempotency and reconciliation are designed;
- backup, restore, retention and disaster recovery are defined;
- service extraction provides a measurable benefit that outweighs added complexity.

### 19.4 Target service architecture

When approved, an extracted service should own its database or clearly bounded data store. Other services must not write directly to it. Data is shared through APIs, events or purpose-built read models.

```text
Web SPA / Mobile
       |
 API Gateway / Edge (only when justified)
       |
       +---- Identity & Access Service
       +---- Academic Service
       +---- Admissions Service
       +---- Student Service
       +---- Finance Service
       +---- Examination Service
       +---- Attendance Service
       +---- Communication Service
       +---- Accreditation Service
       +---- Reporting / Analytics
       |
 Event Broker (only when justified)
       |
 Service-owned databases / stores
```

A gateway, broker, service mesh or container platform is not automatically required at the first extraction. Choose infrastructure based on deployment constraints and operational capability.

### 19.5 Data migration and coexistence

A safe extraction should follow a strangler approach:
1. Identify the domain and authoritative tables.
2. Add/confirm a stable module interface in the monolith.
3. Stop new direct cross-module writes.
4. Introduce contract and characterization tests.
5. Define service-owned data and migration mappings.
6. Backfill data and validate counts/checksums/business totals.
7. Establish event or change-capture synchronization if needed.
8. Route a controlled subset of reads/writes to the new service.
9. Reconcile outcomes and monitor.
10. Move ownership fully only after acceptance.
11. Retire old code and tables only after a safe retention period and explicit approval.

Avoid permanent dual writes without a reliable reconciliation design. Do not let both monolith and service independently become authoritative for the same entity.

### 19.6 Distributed consistency

- Use synchronous APIs for operations that require immediate authoritative responses.
- Use asynchronous domain events for notifications, reporting projections and workflows that can tolerate eventual consistency.
- Use outbox/inbox patterns and idempotent consumers.
- Define event schema versioning and compatibility.
- Use correlation and causation IDs.
- Use compensating actions for business workflows spanning services.
- Display pending/in-progress states when asynchronous completion is expected.
- Provide reconciliation tools for payments, enrolment and results.

## 20. Architecture decision governance

Significant changes require an Architecture Decision Record (ADR). Each ADR includes:
- ID, title, date and status;
- context and problem;
- constraints and assumptions;
- options considered;
- decision and rationale;
- security, tenancy, data and operational impact;
- migration and rollback approach;
- affected modules, APIs, clients and documents;
- owner and review date.

### 20.1 Baseline decisions

| ADR | Decision | Status |
|---|---|---|
| ADR-001 | API-first Laravel modular monolith for current delivery | Accepted |
| ADR-002 | Design A: one institution per institution user; no membership pivot or institution switching | Accepted |
| ADR-003 | Web and Mobile consume the same backend API; no direct database access | Accepted |
| ADR-004 | Backend is authoritative for authorization and business rules | Accepted |
| ADR-005 | Module boundaries are designed as future microservice candidates, but no immediate extraction | Accepted |
| ADR-006 | Existing API contracts and production data are preserved unless an approved migration/versioning plan exists | Accepted |
| ADR-007 | Mobile navigation is persona-aware and task-oriented; parent access requires separate relationship entitlements | Accepted as product direction |

Superseded designs must be marked historical. Conflicting old documents must not be treated as live implementation instructions.

## 21. Risks and mitigations

| Risk | Impact | Mitigation |
|---|---|---|
| Monolith becomes tightly coupled | Extraction and change become difficult | Enforce module ownership, interfaces, dependency direction and architecture tests/reviews |
| Cross-tenant data leakage | Critical privacy and institutional trust failure | Server-derived tenant context, scoped queries, negative tests, audit and periodic access review |
| Shared database encourages cross-module writes | Hidden coupling and inconsistent data | Domain ownership, service interfaces and controlled reporting read models |
| Mobile/web contract drift | Client regressions | API contract tests, compatibility policy and coordinated release notes |
| Financial balance inconsistency | Incorrect student dues and accounting | Single authoritative ledger calculation, reconciliation and cross-role UAT |
| Long-running jobs fail on shared hosting | Incomplete imports/notifications | Verify queue/cron capability; use bounded jobs, retries and operational monitoring |
| AI extraction errors | Incorrect applicant or academic decisions | Human review, confidence/exception handling, provenance and audit |
| Premature microservices | Higher cost and operational failure | Readiness gates and measurable business case |
| Inadequate backups | Irrecoverable data loss | Automated backups, off-host copies and restore tests |
| Framework/regulatory changes | Invalid accreditation outputs | Versioned frameworks and validation against official publications |

## 22. Implementation and verification checklist

Before accepting a module or release, verify:

- [ ] Module has a clear domain owner and responsibility boundary.
- [ ] Cross-module dependencies are documented and non-circular.
- [ ] All institution-owned operations enforce Design A tenancy.
- [ ] Permissions are enforced by the backend, not only by navigation.
- [ ] API contracts are documented and backward compatible.
- [ ] Business calculations are server-side and covered by tests.
- [ ] Database constraints, indexes and migrations are safe for MySQL/MariaDB.
- [ ] Sensitive files are private and delivered through authorized endpoints.
- [ ] Audit events cover approvals, publications, financial changes and privileged actions.
- [ ] Web and Mobile show consistent business facts and understandable workflows.
- [ ] Loading, empty, error, success and permission-denied states are handled.
- [ ] Accessibility and responsive behavior are checked.
- [ ] Unit, feature, integration and relevant end-to-end tests pass.
- [ ] Production deployment and institution UAT evidence are recorded separately.
- [ ] Monitoring, backup and recovery implications are reviewed.
- [ ] Documentation and ADRs are updated.

## 23. Glossary

| Term | Meaning |
|---|---|
| Modular monolith | One deployable backend application organized into independently owned business modules. |
| Bounded context | A domain boundary with its own model, terminology, rules and ownership. |
| Microservice | An independently deployable service with an explicit contract and ownership of its data. |
| Tenant | One university or college in the Design A model. |
| Organization unit | A faculty, school, department, campus or office inside one institution. |
| Domain event | A fact that something meaningful happened in a domain. |
| Outbox pattern | Reliable publication of events by storing them transactionally with domain changes. |
| Read model | A purpose-built representation optimized for querying, not an alternate write master. |
| ADR | Architecture Decision Record documenting a significant technical decision. |
| RPO | Recovery Point Objective: acceptable amount of data loss measured in time. |
| RTO | Recovery Time Objective: target time to restore a service after disruption. |

## Appendix A — Architecture maintenance rules

1. Update this document when a binding architecture decision changes.
2. Update the module catalogue when product domains are added, split or retired.
3. Keep product feature status in `product-checklist.md`, not in this architecture document.
4. Keep detailed security controls in `security.md`.
5. Keep release sequencing in `plan.md`.
6. Keep test inventory and execution evidence in the three unit-test documents.
7. Do not infer implementation completion from target architecture descriptions.
8. Record repository and production verification separately from design intent.
