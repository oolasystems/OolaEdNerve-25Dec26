# OolaEdNerve — Security Architecture, Privacy, and Secure Operations Standard

**Document status:** Normative security baseline; implementation evidence must be tracked separately\
**Version:** 2.0 — 19 December 2026\
**Classification:** Internal\
**Product:** OolaEdNerve\
**Owner:** Oola Systems\
**Applies to:** Laravel API, MariaDB/MySQL, React + Vite + TypeScript web SPA, React Native + Expo mobile app, browser/mobile clients, private file storage, AI services, payment/email integrations, hosting, CI/CD and operational processes.

> This document defines the security direction and requirements for
> EdNerve. It is not evidence that every control is already implemented.
> Implementation status must be recorded in `checklist.md` and verified
> against source code and the target environment.

## 1. Purpose and security objectives

EdNerve processes institutional, personal, academic and potentially
highly confidential information. Security must be designed into the
product lifecycle rather than added as a final deployment task.

The objectives are to:

1.  Protect confidentiality, integrity and availability of institutional
    and academic information.
2.  Enforce strict isolation between institutions.
3.  Ensure users and services receive only the access required for their
    duties.
4.  Protect high-impact academic workflows, especially examination
    papers, marks, results and approvals.
5.  Make material actions attributable and tamper-evident.
6.  Minimise collection, exposure and retention of personal and
    confidential data.
7.  Detect, investigate and recover from security incidents.
8.  Apply consistent controls across development, testing, deployment
    and production.

## 2. Security principles

### 2.1 Zero Trust

Do not implicitly trust a request because it originates from an
authenticated user, a known network, a frontend route or an internal
service.

For every protected request:

-   Authenticate the actor or service.
-   Authorize the specific action against the target resource.
-   Verify institution and applicable organization-unit boundaries.
-   Validate the current state and permitted workflow transition.
-   Apply additional verification for sensitive actions where required.
-   Record an appropriate audit event.

Authentication alone does not grant permission. A valid token must not
bypass authorization, tenant isolation or workflow rules.

### 2.2 Least privilege

-   Grant only the permissions required for a user's current duties.
-   Prefer scoped assignments over broad institution-wide access where
    practical.
-   Separate platform administration from institution administration.
-   Avoid shared administrator accounts.
-   Review privileged accounts and role assignments periodically.
-   Revoke access promptly when an account, role or assignment is
    disabled or ends.

### 2.3 Secure by default

-   Deny access when authorization or tenant context cannot be
    established.
-   Do not expose sensitive fields by default in API resources.
-   Keep debug mode disabled in production.
-   Do not seed demo users or sample confidential data in production.
-   Keep secrets out of source control and client-side bundles.
-   Use explicit allow-lists for mass assignment, exports and file
    access.

### 2.4 Defence in depth

Use complementary controls at the API, database, application, hosting
and operational layers. Frontend hiding is useful for user experience
but is never a substitute for backend enforcement.

## 3. Identity, authentication and sessions

### 3.1 Identity model

The current product architecture records one institution per institution
user:

-   Platform users have `account_type = platform` and no institution
    association.
-   Institution users have `account_type = institution` and exactly one
    `institution_id`.
-   Organization-unit assignments provide additional scope within the
    institution.
-   A user must not be able to switch institution context by changing a
    request parameter.

This is the recorded Design A tenancy model. Any change to this model
requires an explicit architecture decision and a security review.

### 3.2 Authentication requirements

-   Use the approved Laravel Sanctum authentication mechanism.
-   Enforce strong password storage using Laravel's supported password
    hashing configuration.
-   Apply rate limits to login, password reset, OTP and other
    authentication endpoints.
-   Avoid account-enumeration disclosures in login and recovery
    responses.
-   Use secure, expiring, single-use password-reset and verification
    tokens.
-   Revoke active tokens/sessions when an account is disabled,
    compromised or has its credentials reset, according to the session
    design.
-   Record security-relevant authentication events without logging
    passwords, raw tokens or recovery codes.

### 3.3 Multi-factor authentication

MFA is required for privileged accounts and should be enforced for
sensitive actions based on risk.

The implementation must define:

-   Which account classes and roles must enrol in MFA.
-   Which actions require step-up authentication (for example,
    privileged account changes, examination ratification, result
    publication or key security settings).
-   MFA challenge lifetime and replay prevention.
-   Recovery-code generation, one-time use, storage and regeneration.
-   Lost-device recovery and administrator-assisted recovery with audit.
-   Enrolment, disablement and reset permissions.

Do not treat a UI prompt as enforcement. The API must validate MFA state
for protected operations.

### 3.4 Session and token security

-   Define token/session expiry and revocation behaviour.
-   Provide users and authorised administrators with appropriate session
    visibility and revocation controls.
-   Revoke sessions after password reset, account disablement or
    suspected compromise.
-   Store tokens securely in the client. The current web implementation
    has been documented as using `localStorage`; assess the XSS exposure
    and evaluate an HttpOnly, Secure, SameSite cookie approach if the
    deployment topology supports it. Do not change the authentication
    model without testing CORS, CSRF, API and hosting implications.
-   Never place long-lived secrets in URLs or browser logs.
-   Use HTTPS for all production authentication and application traffic.

## 4. Authorization and tenant isolation

### 4.1 Authorization model

The backend is authoritative for:

-   Account type (platform or institution).
-   Role and permission.
-   Institution scope.
-   Organization-unit scope.
-   Resource ownership and relationship constraints.
-   Workflow state and separation-of-duties rules.

The frontend may hide routes, menus and buttons based on effective
permissions, but every API operation must independently enforce
authorization.

### 4.2 Tenant isolation requirements

For every institution-owned record:

-   Resolve the institution from the authenticated server-side
    identity/context.
-   Apply institution scope to reads, updates, deletes, exports, counts,
    search, reports and file downloads.
-   Reject attempts to reference records belonging to another
    institution.
-   Validate that related records (student, programme, course, section,
    fee, examination, organization unit, attachment, etc.) belong to the
    same institution.
-   Do not trust a client-supplied `institution_id` as proof of scope.
-   Ensure background jobs, scheduled tasks, exports and notifications
    preserve institution context.
-   Include cross-tenant negative tests for every important resource
    family.

Platform-level cross-institution access must be explicit, narrowly
permissioned and audited. It must not be achieved by silently bypassing
tenant filters throughout the application.

### 4.3 Organization-unit scope

Organization units are divisions within an institution, not separate
tenants. Where a user's assignment is restricted to a faculty, school,
department or other unit:

-   Enforce the scope in the API/service/query layer.
-   Validate parent-child relationships and prevent cross-institution
    links.
-   Define whether permissions inherit down the hierarchy; do not assume
    inheritance.
-   Test direct object access and bulk/export endpoints, not only list
    screens.

### 4.4 Permission implementation

The supplied project history reports RBAC and effective-permission work,
while older design notes describe gaps. Therefore, verify the current
implementation before extending it.

The security review must inspect:

-   Permission catalogue and stable permission codes.
-   Role-to-permission mapping.
-   User-to-role assignments and scope.
-   Middleware, policies and service-level checks.
-   Deny-by-default behaviour.
-   Cache invalidation when assignments change.
-   API route coverage and negative tests.

Avoid maintaining two competing authorization systems. Document one
authoritative decision path.

## 5. Sensitive academic workflows and separation of duties

Some EdNerve operations have a high impact on academic integrity. Apply
explicit state transitions, authorization and audit controls.

### 5.1 Examination papers

-   Restrict access to authorised examination personnel and only for the
    required period.
-   Separate paper preparation, checking, approval and ratification
    roles where the institution's process requires it.
-   Prevent an actor from approving their own work where separation of
    duties is required.
-   Protect downloads and previews with server-side authorization.
-   Use time-limited access where appropriate.
-   Consider visible user/time watermarking for confidential previews
    and exports.
-   Avoid storing confidential papers in public web roots or predictable
    public URLs.
-   Audit creation, viewing where justified, download, modification,
    approval, ratification and release events.

### 5.2 Marks and results

-   Restrict marks entry, modification, moderation, approval and
    publication to authorised roles.
-   Enforce the permitted result state machine on the server.
-   Record who changed a mark, the previous and new values where policy
    permits, reason, time and related assessment.
-   Require an approval/second-person control for high-impact changes
    according to institutional policy.
-   Preserve result history; do not silently overwrite published
    results.
-   Gate result publication and other high-impact actions with
    MFA/step-up authentication where configured.
-   Ensure student-facing endpoints reveal only the student's permitted
    information and only after the applicable release state.

### 5.3 Admissions and finance

-   Audit eligibility overrides, merit changes, quota/seat allocation,
    offer decisions and enrolment transitions.
-   Protect applicant documents and prevent cross-applicant and
    cross-institution access.
-   Audit fee adjustments, refunds, waivers, receipt cancellation and
    other material financial changes.
-   Apply maker-checker approval where the institution's risk and
    process require it.

## 6. Audit logging and tamper evidence

EdNerve's recorded direction is to use tamper-evident audit records with
hash chaining and signed checkpoints. Blockchain is not a required
platform component.

### 6.1 Audit event requirements

For material events, capture as appropriate:

-   Event identifier and event type.
-   Actor identity and account type.
-   Institution and organization-unit context.
-   Target resource type and identifier.
-   Action and outcome.
-   Timestamp from a trusted server clock.
-   Correlation/request identifier.
-   Relevant reason or approval reference.
-   Minimal before/after metadata where justified and safe.

Do not store passwords, access tokens, recovery codes, private keys or
unnecessary sensitive record contents in audit logs.

### 6.2 Integrity controls

-   Hash-chain audit entries using a documented canonical serialization
    and algorithm.
-   Sign periodic checkpoints using a signing key held separately from
    ordinary application data.
-   Define checkpoint frequency, verification process and failure
    alerting.
-   Restrict write access to audit tables and signing operations.
-   Ensure ordinary application administrators cannot rewrite history
    through application features.
-   Export or preserve checkpoints in a separately protected location
    where feasible.
-   Test detection of modified, deleted, reordered and missing records.

Hash chaining alone does not prevent a privileged attacker from
rewriting the entire chain. Independent signed checkpoints and protected
key custody are important to strengthen detection.

### 6.3 Audit availability and retention

Define retention by record category, institutional policy and applicable
law. Do not apply one universal retention period to all academic,
financial, security and personal data. Ensure retention settings do not
undermine legal holds, investigations or required academic record
preservation.

## 7. Data classification and privacy

### 7.1 Classification levels

Use a practical classification scheme:

  --------------------------------------------------------------------------
  Classification          Examples                   Minimum handling
  ----------------------- -------------------------- -----------------------
  Public                  Approved public            Integrity and
                          prospectus, published      availability controls
                          notices                    

  Internal                Routine operational        Authenticated access;
                          procedures and non-public  avoid public exposure
                          institutional information  

  Confidential            Student profiles,          Scoped access, secure
                          applications, fee records, transport, controlled
                          staff information          exports and retention

  Highly Confidential     Examination papers before  Strict need-to-know
                          release, credentials, MFA  access, enhanced audit,
                          recovery material, signing strong storage/access
                          keys, sensitive            controls and restricted
                          disciplinary/counselling   handling
                          records                    
  --------------------------------------------------------------------------

The institution may define additional categories. Classification is
based on the information and its context, not merely the database table.

### 7.2 Data minimisation

-   Collect only information needed for a defined institutional purpose.
-   Do not return entire database models from APIs.
-   Use explicit response resources and field allow-lists.
-   Mask sensitive fields in lists, logs and support diagnostics.
-   Avoid copying production personal data into development, test,
    screenshots or AI prompts.
-   Use synthetic or irreversibly anonymised data for demonstrations and
    tests.

### 7.3 Retention, deletion and legal review

Retention and deletion rules must be established per data category with
the institution and qualified legal/compliance advice. Academic records,
financial records, identity documents, security logs and applicant data
may have different requirements.

For each category, document: - Purpose and owner. - Legal/contractual
basis as confirmed by the institution. - Retention trigger and period. -
Legal-hold or investigation exception. - Disposal/anonymisation
method. - Backup expiry behaviour. - Who can approve exceptions.

Do not hard-code a generic period such as "graduation plus two/seven
years" as a universal policy.

### 7.4 Data subject and disclosure processes

Define an institution-governed process for access, correction, export,
restriction, deletion where legally available, and disclosure to third
parties. Verify identity and authority before responding. Maintain an
audit trail of fulfilment and exceptions.

## 8. Encryption and cryptographic key management

### 8.1 Transport and storage

-   Enforce HTTPS/TLS for production web, API and integration traffic.
-   Use hosting/database encryption-at-rest capabilities where available
    and verified.
-   Restrict database, backup and file-storage access.
-   Encrypt highly confidential files or fields where the threat model
    and hosting capabilities justify it.
-   Do not claim a field is encrypted merely because the hosting
    provider encrypts disks or backups.

### 8.2 Distinguish keys by purpose

Do not treat all secrets as one interchangeable key.

-   **Laravel `APP_KEY`:** framework application encryption purpose;
    protect and back up securely. Rotation can invalidate encrypted
    application data and must be planned.
-   **Database credentials:** grant least privilege; rotate when exposed
    or according to policy.
-   **Audit-signing private key:** separate from `APP_KEY`, database
    credentials and ordinary application secrets. Restrict use and
    access; maintain protected backup and rotation/recovery procedures.
-   **External API credentials:** use only server-side and grant the
    minimum required scopes.
-   **TLS private keys:** manage through the hosting/platform
    certificate process.

### 8.3 Key lifecycle

For each key, document owner, purpose, storage, access, backup,
rotation, revocation and compromise response. Prefer a managed secret
store or hardware-backed key facility when available and affordable. If
the shared-hosting environment cannot provide these capabilities,
document the residual risk and compensating controls.

Never commit keys or include them in frontend build variables, logs,
screenshots or support tickets.

## 9. Application and API security

-   Validate all input server-side; treat client data as untrusted.
-   Use parameterised database access and safe ORM/query-builder
    patterns.
-   Protect against SQL injection, XSS, CSRF, SSRF, mass assignment,
    insecure direct object references and unsafe file uploads.
-   Encode output appropriately and use a restrictive Content Security
    Policy where compatible with the application.
-   Apply rate limits to authentication, public application, OTP, search
    and resource-intensive endpoints.
-   Set request size, pagination and upload limits.
-   Validate file extension, MIME type and content; generate storage
    names; store outside public web root; scan files where feasible.
-   Use secure HTTP headers and avoid leaking stack traces or internal
    details.
-   Keep dependencies patched; review dependency advisories before
    upgrades.
-   Restrict CORS to intended origins; CORS is not an authorization
    mechanism.
-   Use explicit API versioning/compatibility practices for changes that
    affect clients.

## 10. Infrastructure and deployment security

-   Keep production debug mode disabled.
-   Use separate credentials and configuration for local, test and
    production environments.
-   Use least-privilege database users.
-   Restrict SSH/control-panel access and use MFA where supported.
-   Keep application files, uploads, logs and backups separated with
    appropriate permissions.
-   Ensure public web document roots expose only intended public assets
    and entry points.
-   Do not expose `.env`, source maps containing sensitive data,
    database dumps, logs, backups or internal tools.
-   Review Cloudflare and hosting access controls, DNS, TLS, CORS and
    deployment credentials.
-   Keep CI/CD secrets in protected GitHub repository/environment
    secrets; never put them in workflow source.
-   Review workflow permissions and pin or update third-party actions
    responsibly.
-   Require review before production deployment and migration execution.

## 11. Secure AI and external service use

AI features and developer AI tools must follow data classification and
provider-specific data handling terms.

-   Do not submit real student records, applicant documents,
    confidential examination papers, credentials, private keys,
    production dumps or unreleased institutional data to a consumer AI
    service.
-   Use synthetic, redacted or properly de-identified examples for
    development and troubleshooting.
-   Before sending any confidential data to an external model/API,
    verify the exact account tier, endpoint, retention policy, training
    policy, logging behaviour, region, subprocessors and contractual
    terms.
-   Do not assume that "API" automatically means zero data retention.
-   Where zero-retention or modified-abuse-monitoring controls are
    required, confirm eligibility and endpoint/feature coverage directly
    with the provider before use.
-   Prefer local inference for highly confidential development material
    when appropriate, while remembering that local logs, backups,
    plugins and machine access still require protection.
-   Treat model output as untrusted input. Validate generated SQL, code,
    migrations, permissions and business decisions before execution.
-   Do not allow an AI agent to execute production migrations, access
    production secrets or make privileged production changes without
    explicit human approval and controlled procedures.

## 12. Security monitoring and incident response

Monitor for: - Repeated failed logins, suspicious password resets and
MFA recovery. - Privilege escalation, role changes and unusual
platform-level access. - Cross-tenant access denials and unusual
export/download activity. - Examination-paper access outside expected
roles or windows. - Unexpected marks/result changes and approval
sequence violations. - Audit-chain or checkpoint verification
failures. - Unexpected application errors, traffic spikes and resource
exhaustion.

Incident response:

1.  Identify and record the suspected incident, time, affected systems
    and initial evidence.
2.  Contain the issue and revoke compromised credentials/tokens as
    appropriate.
3.  Preserve logs, audit records, relevant checkpoints and forensic
    evidence.
4.  Assess affected institutions, records, confidentiality, integrity
    and availability.
5.  Recover from a known-good state only after assessing cause and
    integrity.
6.  Follow the institution's and applicable legal/contractual
    notification process.
7.  Document root cause, corrective actions, owners and regression
    tests.

Define operational contacts, severity levels, response targets and
notification obligations separately with the institution. Do not assume
a generic legal notification deadline.

## 13. Security testing and verification

Security verification must be part of normal development and release.

Minimum tests: - Cross-tenant read, update, delete, search, count,
export and file-download denial. - Organization-unit scope and
relationship integrity. - Role/permission denial for every privileged
endpoint. - Inactive account, expired/revoked token and MFA-required
action behaviour. - Workflow transition and separation-of-duties
negative tests. - Audit event creation and tamper/checkpoint
verification. - File upload validation and unauthorised download
denial. - Rate-limit and authentication recovery behaviour. - Production
configuration and secret-exposure checks.

Use automated tests where practical, plus focused manual review and
penetration testing before a broad production rollout. Record findings,
severity, remediation and retest evidence.

## 14. Security responsibilities

  -----------------------------------------------------------------------
  Area                                Responsibility
  ----------------------------------- -----------------------------------
  Product owner                       Approves risk, scope, security
                                      priorities and go-live

  Development                         Implements secure design,
                                      validation, authorization and tests

  Institution administrator           Manages institution users, roles,
                                      data governance and local
                                      procedures

  Hosting/platform operator           Protects infrastructure, platform
                                      credentials, backups and
                                      availability within provider
                                      capabilities

  Data protection/legal advisor       Confirms applicable legal basis,
                                      retention, disclosure and
                                      notification obligations
  -----------------------------------------------------------------------

Responsibilities must be made explicit in pilot agreements; do not
assume the hosting provider is responsible for application-level
security.

## 15. Security release gate

A production pilot must not proceed until the owner has verified and
accepted:

-   Tenant-isolation and authorization tests pass.
-   Privileged MFA and recovery are configured and tested.
-   Demo/default credentials and test accounts are removed or disabled.
-   Production secrets are protected and not present in client bundles
    or source control.
-   Sensitive data and files are access-controlled.
-   Audit logging and tamper-evidence verification work for critical
    events.
-   Backup and restore have been demonstrated.
-   Production configuration, TLS, CORS and deployment access are
    reviewed.
-   Incident response and support contacts are known.
-   Critical/high security findings are resolved or explicitly
    risk-accepted by the owner.

Track each control's actual status and evidence in `checklist.md`. This
document defines requirements; it does not certify compliance or claim
that controls are implemented.

## 16. Security standards and control framework

OolaEdNerve shall use the following standards as engineering references. They are control frameworks, not certifications or claims of compliance.

| Framework / standard | Application in OolaEdNerve | Required use |
|---|---|---|
| OWASP Top 10 (Web) | React SPA and Laravel-rendered/public web surfaces | Threat modelling, secure coding and release review for access control, cryptography, injection, insecure design, misconfiguration, vulnerable components, authentication, integrity, logging and SSRF. |
| OWASP API Security Top 10 | All Laravel API endpoints | Explicit object/function/property authorization, resource limits, business-flow protection, SSRF prevention, inventory and safe consumption of third-party APIs. |
| OWASP MASVS / MASTG | Expo / React Native mobile client | Apply storage, crypto, auth, network, platform, code and privacy controls; test the final Android/iOS builds, not only source code. |
| OWASP ASVS | API and web security verification | Use an agreed risk-based subset as a testable acceptance checklist; record the target level per release. |
| OWASP Cheat Sheet Series | Engineering implementation | Use relevant guidance for authentication, session management, password storage, CSRF, CSP, file uploads, logging, secrets, SSRF and REST security. |
| NIST Cybersecurity Framework 2.0 | Governance and operational security | Organise activities around Govern, Identify, Protect, Detect, Respond and Recover. |
| NIST SSDF (SP 800-218) | Secure software lifecycle | Define secure development practices, protect build environments, review dependencies and respond to vulnerabilities. |
| CIS Controls / secure configuration benchmarks | Hosting, endpoints and CI/CD | Adopt practical safeguards for asset inventory, access, configuration, logging, malware protection, backups and recovery. |
| Applicable Indian privacy, IT, education and financial requirements | Institutional deployments and data processing | Institution and qualified legal/compliance advisers must determine applicability, roles, notices, retention and breach obligations before production use. |

**Framework currency:** Before a major release, the security owner must confirm the current editions and update this mapping. Do not label the product “OWASP compliant”, “ISO certified” or “DPDP compliant” solely because this document references those frameworks.

## 17. Threat model and security boundaries

### 17.1 Assets to protect

- Identity data, passwords, MFA seeds, recovery codes, access tokens and session identifiers.
- Student, applicant, parent/guardian, staff and alumni personal records.
- Identity proofs, marksheets, certificates, health/counselling information and uploaded evidence.
- Examination papers, question banks, marks, grades, results and merit/selection decisions.
- Fee assessments, payments, receipts, adjustments, refunds, ledgers, budgets, procurement and inventory records.
- Accreditation evidence, quality metrics, reports and institutional submissions.
- Institution configuration, role/permission definitions, audit records, encryption keys, source code and deployment credentials.

### 17.2 Trust boundaries

Treat each of the following as a separate trust boundary: public browser/mobile client; authenticated client; Laravel API; database; private object/file storage; background workers and scheduled jobs; payment gateway; email/SMS provider; AI/OCR provider; GitHub/CI runner; hosting/control panel; institution administrators and platform operators.

Data crossing a boundary must be authenticated where appropriate, authorized, validated, minimized, protected in transit and auditable. Never assume a request is safe because it originates from the web or mobile application.

### 17.3 Principal threat scenarios

| Threat | Example | Mandatory mitigation |
|---|---|---|
| Cross-tenant IDOR | Institution A changes an ID to read Institution B's student or fee record | Derive tenant context server-side; scoped queries and relationship checks; negative tests on every resource family. |
| Privilege escalation | User alters role, permission, institution or approval fields in a request | Server-controlled allow-lists; policy checks; protected role administration; audit and MFA for privileged changes. |
| Credential compromise | Password reuse, phishing, token theft or leaked key | MFA, rate limits, secure storage, session revocation, secret scanning and incident playbook. |
| Business-flow abuse | Repeated application, payment, refund or OTP actions | State-machine validation, quotas, idempotency, rate limits and anomaly monitoring. |
| Malicious upload | Polyglot file, executable, oversized PDF or hostile OCR content | Content validation, private storage, scanning/sandboxing where feasible, limits and safe processing. |
| AI prompt injection | Uploaded document instructs OCR/LLM to reveal data or call tools | Treat document text as untrusted data; no model authority; isolate tools and require human confirmation. |
| Data leakage | API returns extra model fields or logs contain PII | Explicit resources, classification, redaction, least privilege and output review. |
| Supply-chain compromise | Vulnerable npm/Composer dependency or malicious CI action | Lockfiles, advisory scans, review, pinned actions, protected runners and controlled releases. |
| Availability attack | Login/API/AI endpoint exhaustion | Rate limits, quotas, timeouts, payload limits, caching and provider circuit breakers. |

Maintain a lightweight threat model for every new module or major integration. Revisit it when a new data category, role, public endpoint, AI feature or external provider is introduced.

## 18. Laravel API security requirements

### 18.1 Request and response controls

- Validate all request data with Form Requests or equivalent centralized validators; validate nested arrays, identifiers, enums, dates, amounts and file metadata.
- Use explicit validated input and allow-listed fields. Do not pass arbitrary request payloads to `create`, `update`, `fill` or relationship methods.
- Use API Resources / explicit response DTOs. Do not serialize unrestricted Eloquent models or relationships.
- Normalize errors. Production responses must not expose stack traces, SQL, filesystem paths, secrets or internal class names.
- Enforce request-body, upload, pagination, filter and export limits. Apply timeouts to expensive operations.
- Use parameterized Eloquent/query-builder operations. Prohibit unsafe string-concatenated SQL; review raw expressions and dynamic sort/filter columns against allow-lists.
- Validate sort fields, include/expand parameters, search operators and report columns to prevent property-level data exposure and query abuse.

### 18.2 Authorization and workflow enforcement

- Apply middleware, policies, gates or service-level authorization consistently. Every route must map to an authenticated actor or explicitly documented public access class.
- Check object-level authorization after loading a resource through a tenant-scoped query. A guessed numeric ID or UUID is not authorization.
- Check function-level permission for create, update, approve, publish, export, cancel, reverse, refund, delete and administrative actions.
- Check property-level authorization for sensitive fields such as institution, role, status, approval metadata, assessed amount, payment status, marks and result state.
- Enforce valid workflow transitions in domain services/transactions, not only in UI controls.
- Recheck authorization in queued jobs at execution time; do not rely only on the permission state when a job was queued.
- Avoid leaking record existence across tenants; return consistent not-found/denied behaviour according to endpoint policy.

### 18.3 Transactions, concurrency and idempotency

- Use database transactions for multi-record business operations and ensure rollback behaviour is tested.
- Use row locking or optimistic concurrency/version checks for competing approvals, payments, stock movements, marks and ledger operations.
- Enforce database unique constraints and foreign keys as defence in depth.
- Payment gateway callbacks, webhook deliveries, receipt creation, refunds and other retryable financial actions must be idempotent. Store provider event/reference identifiers and reject replay or duplicate processing.
- Use decimal database types and decimal-safe arithmetic for currency. Define rounding rules and reconcile assessed, paid, adjusted, refunded and outstanding values. Never derive a student's due by copying paid values or by trusting client-calculated totals.
- Record immutable financial events and reversal entries; do not silently overwrite historical transactions.

### 18.4 Public endpoints

Applicant registration, email verification, password recovery, public application tracking, public notices and credential verification require separate threat reviews. Use rate limits, generic responses, short-lived signed/opaque tokens, strict field minimization, anti-automation controls proportionate to risk and monitoring for enumeration. Public tracking must not disclose DOB, full identity numbers, documents, internal comments, marks or unrelated applicant data.

## 19. Web SPA security requirements

### 19.1 Browser security

- Treat all data from API responses, query strings, URL fragments, local files, browser storage and user input as untrusted.
- Use React's normal escaped rendering. Avoid `dangerouslySetInnerHTML`; if unavoidable, sanitize with a maintained allow-list sanitizer and document the reason.
- Do not construct executable code from user-controlled strings or use `eval`, `Function`, unsafe dynamic script injection or untrusted template compilation.
- Deploy a Content Security Policy compatible with the application. Prefer nonces/hashes and avoid broad `unsafe-inline` / `unsafe-eval` exceptions. Test CSP in report-only mode before enforcement.
- Set appropriate `Strict-Transport-Security`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy` and frame-ancestors protections at the hosting/CDN layer.
- Use secure cache headers for confidential pages and responses; prevent sensitive content from being cached by shared intermediaries.
- Restrict CORS to known origins. CORS does not replace authentication or authorization.

### 19.2 Tokens and browser storage

- No private provider key, database credential, signing key or privileged secret may appear in `VITE_*`, source maps, static assets or browser runtime configuration.
- The currently recorded web token approach must be reviewed against XSS and deployment topology. Prefer a secure, HttpOnly, Secure, SameSite cookie-based session where feasible; if bearer tokens remain in browser-accessible storage, document the residual XSS risk and apply strict CSP, short token lifetime, rotation/revocation and XSS prevention.
- If cookies are used, implement CSRF protection and validate SameSite, origin and credentialed CORS behaviour.
- Do not store sensitive student records or documents in localStorage/sessionStorage. Keep only minimal non-sensitive UI preferences client-side.
- Clear authenticated state and cached sensitive data on logout, token expiry, account disablement and user change.

### 19.3 UI authorization and navigation

- Route guards, sidebar filtering, disabled buttons and hidden menu items are usability controls only.
- Build navigation from effective permissions returned by the server, but enforce all access again on the API.
- Do not expose privileged actions through stale cached navigation after permission revocation; refresh or invalidate permission state.
- Ensure error, empty and loading states do not reveal restricted records or stale cached data.
- Prevent open redirects; allow-list redirect destinations after login and password reset.

## 20. Mobile application security requirements

### 20.1 Device storage and local data

- Store refresh/access tokens and other secrets only in platform-backed secure storage (iOS Keychain / Android Keystore through a maintained Expo-compatible secure-storage library). Do not use AsyncStorage, SQLite or plain files for long-lived secrets.
- Store the minimum possible student/applicant data locally. Encrypt local databases/files where supported and justified; avoid offline persistence for restricted records unless a documented offline use case and threat model approve it.
- Clear tokens, sensitive caches, downloaded documents and user-specific state on logout, account switch, token revocation and device removal.
- Do not log tokens, PII, document contents or payment data through console/debug logging, crash reports or analytics.
- Review backup behaviour. Exclude sensitive app data from cloud/device backup where platform controls allow and the threat model requires it.

### 20.2 Network and platform integration

- Require HTTPS with valid certificate handling; never disable TLS validation in production. Certificate pinning may be considered for high-risk deployments only with a rotation and recovery strategy.
- Use deep-link allow-lists and validate every inbound route and parameter. Deep links must not bypass authentication, consent or authorization.
- Do not trust device-supplied student, parent, institution or role identifiers; resolve relationships and permissions on the API.
- Protect Android exported activities/receivers/providers and iOS URL schemes/associated domains. Minimize permissions and justify camera, media, location, contacts and notification access.
- Use OS biometric authentication only as a local convenience gate; it does not replace server authentication or step-up MFA.
- Protect sensitive screens from unintended screenshots/recents previews where supported and justified. Do not rely on screenshot blocking as a data-loss-prevention boundary.
- Use secure push notifications: do not include grades, fee balances, medical details, OTPs or other sensitive payloads in lock-screen-visible message text. Fetch details after authenticated app opening.

### 20.3 Build and release

- `EXPO_PUBLIC_*` variables are public configuration only. Never put API keys, credentials or signing secrets there.
- Protect Android signing keys, iOS certificates/profiles and EAS/CI credentials; restrict access and rotate after compromise.
- Use separate development, staging and production app identifiers, API endpoints and credentials.
- Verify app links, API base URL, release channel and debug flags before store submission.
- Remove debug menus, test accounts, verbose logs and development endpoints from release builds.
- Test release binaries with OWASP MASVS/MASTG-inspired checks and device-level testing. `tsc`, lint and Expo Doctor do not constitute a mobile security assessment.

## 21. File upload, document processing and download security

- Allow only business-required file types. Validate extension, MIME type and file signature; do not trust the browser-provided content type or filename.
- Set per-file and per-request size limits, page-count limits for PDFs, image dimension limits and processing timeouts.
- Generate random storage names; retain the original filename only as safely encoded metadata. Prevent path traversal and overwrite attacks.
- Store applicant, student, finance, examination and accreditation evidence in private storage outside public web roots.
- Serve files through an authenticated controller or short-lived signed URL after rechecking user, institution, relationship and permission. Avoid permanently public URLs.
- Scan files for malware where feasible; quarantine suspicious or unscannable content. Safely process PDFs/images in isolated workers with resource limits.
- Prevent SVG/HTML/script execution and unsafe archive extraction. Apply content-disposition and nosniff headers.
- Log document upload, replacement, preview, download, rejection, verification and deletion events without logging document contents.
- OCR output is untrusted. Validate extracted values, retain provenance/confidence where useful and require an authorized person to confirm high-impact fields such as DOB, marks, category and identity data.

## 22. AI, OCR and model-provider security

- Maintain an inventory of AI models, providers, endpoints, data categories, purpose, retention settings, region, subprocessors and account terms.
- Send only the minimum fields required. Redact identity numbers, contact details and unrelated content before provider submission where feasible.
- Do not send examination papers, health/counselling records, credentials, production database dumps or highly confidential documents to external AI services unless the institution has approved the provider, processing purpose, contract and controls.
- Treat all uploaded documents, OCR text, retrieved content and model output as untrusted. Prompt instructions inside a document must never override system policy.
- Separate instructions from data. Use structured schemas, constrained output, validation and provenance. Do not execute generated SQL, shell commands, code, migrations or tool calls without human review and explicit approval.
- AI must not autonomously approve admissions, alter marks/results, award scholarships, adjust fees, issue refunds, change roles or make other consequential decisions. Human authorization is mandatory.
- Restrict model tools and network access. Do not give models direct database credentials or unrestricted application actions.
- Apply per-user/institution quotas, rate limits, timeouts, payload limits, cost monitoring and safe fallback behaviour.
- Record provider/model, purpose, request correlation, outcome and user confirmation where needed; avoid storing full prompts or documents if they contain sensitive data.
- Establish a provider outage, data exposure and compromised-key response procedure.

## 23. External integrations and webhook security

### 23.1 Payments

- Verify gateway signatures using server-held secrets and official provider algorithms.
- Validate merchant/account, order, amount, currency, institution, status and reference before accepting a callback.
- Never mark a payment successful solely because the browser returns to a success page.
- Make callbacks idempotent and replay-resistant; persist provider event IDs and reconcile settlement reports.
- Do not store full card data, CVV or other payment credentials. Use provider-hosted/tokenized payment flows.
- Separate test and live credentials and endpoints. Restrict who can view or rotate credentials.

### 23.2 Email, SMS and notifications

- Protect provider credentials and use authenticated transport where supported.
- Avoid sensitive content in email/SMS subject lines and push previews.
- Use expiring, single-use links for verification and recovery. Avoid reusable bearer tokens in messages.
- Prevent notification endpoints from becoming an enumeration oracle; rate-limit resend operations.
- Verify delivery status without writing secrets or full message bodies to logs.

### 23.3 General webhook and SSRF controls

- Verify signatures, timestamp tolerance and replay protection for inbound webhooks.
- Restrict outbound HTTP destinations to approved providers. Block loopback, private, link-local and metadata-service addresses unless explicitly required and isolated.
- Validate redirects and DNS resolution to reduce SSRF and DNS-rebinding risks.
- Set strict connection/read timeouts, response-size limits and safe retry policies.
- Use separate credentials per environment and least-privilege scopes.

## 24. Database, storage and backup security

- Use separate database accounts for local, test and production. Production application accounts must not have schema-administration or global privileges unless specifically required.
- Restrict database network access to the application/administration paths; do not expose database ports publicly.
- Enforce foreign keys, uniqueness, nullability and appropriate indexes. Review migrations for destructive operations and data backfills.
- Use parameterized queries and avoid granting direct database access to ordinary users or AI agents.
- Restrict database exports and reports to authorized roles; audit large exports.
- Encrypt backups in transit and at rest where supported; restrict access and keep protected off-server copies where feasible.
- Define backup frequency, retention, RPO and RTO with the institution. A backup is not proven until restored and validated.
- Conduct restore drills into an isolated environment; verify schema, row counts, tenant boundaries, attachments and core workflows.
- Ensure deletion/retention policy accounts for replicas, backups, exported files and third-party providers.

## 25. Secure development lifecycle and supply-chain controls

### 25.1 Developer practices

- Require peer review for security-sensitive changes: authentication, RBAC, tenancy, payment, finance, marks/results, document access, cryptography, AI tools and deployment workflows.
- Use branch protection and required checks for production branches where available.
- Keep Composer and npm lockfiles committed and reproducible. Review direct and transitive dependency advisories before release.
- Run secret scanning, dependency scanning and static analysis in CI where available. Triage findings by exploitability and business impact.
- Pin CI actions and external build dependencies to trusted versions/SHAs where practical. Minimize workflow token permissions and protect deployment environments.
- Never use real production data in local development or automated tests unless formally approved, minimized and protected.
- Maintain separate test credentials and synthetic fixtures. Ensure test failures do not leak secrets.

### 25.2 Required review areas

| Change type | Mandatory security review |
|---|---|
| New API route | Authentication class, permission, tenant scope, validation, rate limit, response fields and negative tests. |
| New role/permission | Least privilege, role mapping, UI navigation, server enforcement, revocation/cache behaviour and audit. |
| New table/relationship | Institution ownership, foreign-key integrity, data classification, retention and migration safety. |
| New upload/download | File allow-list, private storage, scanning, authorization, limits and audit. |
| New AI provider/model | Data flow, provider terms, prompt injection, minimization, retention, human approval and cost limits. |
| New mobile capability | MASVS controls, local storage, permissions, deep links, logs and release configuration. |
| New payment/financial workflow | Signature, idempotency, reconciliation, transaction integrity, separation of duties and audit. |
| New public endpoint | Enumeration, abuse, privacy, rate limits, caching and monitoring. |

### 25.3 Vulnerability management

Maintain a vulnerability register with identifier, affected component, severity, exposure, exploitability, owner, target date, remediation, retest evidence and accepted residual risk. Critical and high-risk exploitable issues block release unless the product owner formally accepts a documented exception with compensating controls and expiry.

## 26. Security testing and release evidence

Security tests must be repeatable and tied to the release commit.

### 26.1 API test suite

- Cross-institution isolation for list, detail, create, update, delete, search, count, export, report, attachment and background-job paths.
- Organization-unit scope, hierarchy integrity and cross-institution relationship rejection.
- Unauthenticated and unauthorized access to every privileged route.
- Role/permission changes, stale permission cache and immediate revocation.
- Inactive/locked account, expired/revoked token, password reset, MFA and recovery behaviour.
- IDOR, mass assignment and property-level authorization tests.
- Invalid workflow transitions, maker-checker rules, self-approval prevention and concurrent requests.
- Payment signature failure, replay, duplicate callback, amount mismatch and reconciliation.
- File type/size/content rejection, malicious filenames, unauthorized download and tenant-crossing attachment IDs.
- Rate limiting, pagination limits, expensive query limits and public endpoint enumeration.
- Audit creation, actor/tenant context, sensitive-field redaction and tamper/checkpoint verification.

### 26.2 Web test suite

- Permission-aware navigation and route guards with API-denial confirmation.
- XSS-safe rendering of user, OCR, AI and imported content.
- Open-redirect and unsafe URL handling.
- Session expiry, logout cleanup, revoked permission and stale cache behaviour.
- CSRF tests if cookie-based authentication is used.
- CSP/security-header checks against deployed responses.
- No secrets in built assets, source maps, environment output or browser logs.
- File upload UX does not bypass server-side validation; download links are private and expire as designed.

### 26.3 Mobile test suite

- Secure token storage and removal after logout/revocation/account switch.
- No secrets/PII in AsyncStorage, logs, crash reports or analytics.
- TLS validation and secure API base URL configuration.
- Deep-link validation and authorization after navigation.
- Device backup and screenshot/recents exposure review for sensitive screens.
- Android exported component and iOS URL scheme/associated-domain review.
- Runtime permission minimization and secure push-notification payloads.
- Release build inspection for debug flags, test endpoints and embedded secrets.

### 26.4 Tooling baseline

Select tools compatible with the repository and hosting constraints; tools are examples, not mandatory vendor commitments.

| Area | Candidate tools / checks |
|---|---|
| PHP / Laravel | PHPUnit or Pest, PHPStan/Larastan, Laravel Pint, Composer audit, route/policy coverage review. |
| Web | TypeScript build, ESLint, Vitest/React Testing Library, npm audit or equivalent, Playwright for critical browser journeys. |
| Mobile | TypeScript, Expo lint/Doctor, Jest or Vitest-compatible tests, Maestro/Detox where appropriate, MobSF and manual device review. |
| Dynamic security | OWASP ZAP baseline/API scan, authenticated manual testing, Burp Suite or equivalent for focused assessments. |
| Dependency / secrets | Dependabot or equivalent, OSV/Composer/npm audit, Gitleaks or GitHub secret scanning. |
| Infrastructure | TLS configuration check, security-header review, access-control review, backup restore verification and provider security settings. |

Automated scanners produce findings, not proof of security. Review false positives and manually validate critical flows.

## 27. Security operations, monitoring and incident response

### 27.1 Monitoring and alerting

Monitor and alert on:

- Repeated login failures, password reset abuse, OTP/MFA failures and recovery attempts.
- New privileged role assignments, MFA disablement, account disablement and platform-level cross-institution access.
- Cross-tenant access denials and unusual record enumeration.
- High-volume exports, downloads and document access outside expected patterns.
- Unusual examination-paper access, marks/result changes, approval sequence violations and publication events.
- Fee adjustments, refunds, receipt reversals, payment callback failures and ledger reconciliation anomalies.
- Audit hash/checkpoint verification failures and unexpected log gaps.
- Provider key errors, unusual AI usage/cost, webhook signature failures and outbound connection anomalies.
- Error spikes, latency, resource exhaustion and service availability.

Alerts must be actionable, routed to an accountable operator and avoid including secrets or unnecessary PII.

### 27.2 Incident response procedure

1. **Report and classify:** Record reporter, detection time, systems, institution(s), suspected data and severity. Preserve the original alert.
2. **Triage:** Determine whether confidentiality, integrity or availability is affected; identify compromised identities, keys, devices, providers and records.
3. **Contain:** Revoke tokens, disable accounts, rotate affected keys, restrict endpoints, isolate workers or suspend integrations as proportionate. Preserve evidence before destructive action where safe.
4. **Investigate:** Preserve application, web, database, hosting, CI/CD and provider logs; record chain of custody and timestamps. Do not alter or delete evidence.
5. **Eradicate and recover:** Fix root cause, rebuild from trusted artifacts if needed, restore from verified backups, rotate credentials and validate data integrity.
6. **Notify:** Product owner and institution determine contractual and legal notifications with qualified counsel; do not assume one universal deadline.
7. **Close and learn:** Record impact, root cause, timeline, actions, affected data, notifications, control gaps and regression tests. Track remediation to completion.

Define severity levels, on-call contacts, escalation channels and response targets in the operational runbook. Conduct at least a tabletop exercise before broad production onboarding and after material changes to the incident process.

## 28. Governance, privacy and institutional responsibilities

### 28.1 Roles

| Role | Accountability |
|---|---|
| Oola Systems / product owner | Product-wide security governance, risk acceptance, roadmap, release approval and provider selection. |
| Engineering lead | Secure architecture, implementation, code review, test coverage, vulnerability remediation and release evidence. |
| Platform operator | Hosting, DNS/TLS, server/control-panel access, infrastructure logs, backup protection and availability within contracted capabilities. |
| Institution administrator | User lifecycle, role assignments, institutional configuration, data quality, consent/notice processes and local incident escalation. |
| Data protection / legal adviser | Confirm applicable legal roles, notices, lawful basis, retention, data-subject handling, contracts and notification duties. |
| End user | Protect credentials/devices, use approved access, report suspicious activity and handle downloaded data responsibly. |

### 28.2 Privacy governance

Before enabling a new sensitive data category or feature, document purpose, data elements, user groups, access roles, processing location, external recipients, retention, deletion, consent/notice requirements and risk. Conduct a privacy impact assessment where the institution or applicable law requires it.

Parent/guardian access must be based on a verified relationship and institution-approved authority/consent model. It must be scoped per student and data category; a guardian must not inherit the student's full access by default. Health, counselling, disciplinary and safeguarding records require additional need-to-know restrictions and policy approval.

### 28.3 Third-party and processor governance

Maintain a register of hosting, payment, email/SMS, AI/OCR, analytics, crash reporting, push notification and support providers. Record purpose, data categories, access, region, subprocessors, retention, breach contact, contractual safeguards and exit/deletion process. Reassess the register annually and before introducing a provider that receives confidential or restricted data.

## 29. Operational procedures and cadence

| Activity | Minimum cadence / trigger | Evidence |
|---|---|---|
| Privileged user and role review | At least quarterly and on staff change | Approved access review, removals and exceptions. |
| MFA enrolment/recovery review | At onboarding, role elevation and periodic review | Enrolment and recovery test record; no recovery secrets in evidence. |
| Dependency and vulnerability review | Each release and on critical advisory | Scan output, triage and remediation record. |
| Secret and credential rotation | On compromise, role/provider change and documented schedule | Rotation ticket, owner and validation. |
| Backup job review | Each scheduled cycle | Success/failure monitoring and protected backup inventory. |
| Restore drill | At least quarterly for pilot/production-critical data, or institution-approved cadence | Restore log, RPO/RTO result and validation checklist. |
| Audit integrity verification | Scheduled and after suspected tampering | Verification result and alert record. |
| Security incident exercise | Before broad pilot and at least annually | Scenario, participants, gaps and action plan. |
| External security assessment | Before broad production rollout and after major risk changes | Scope, findings, remediation and retest report. |
| Data retention review | At least annually and when law/contract changes | Approved retention schedule and disposal evidence. |

Cadences are baseline recommendations and may be strengthened by contract, risk or applicable law. If a hosting plan cannot support a control, record the limitation, compensating control, owner and target date rather than marking it complete.

## 30. Security acceptance and evidence register

For every control, record one of these states: **Not assessed**, **Planned**, **Implemented — unverified**, **Locally verified**, **Production verified**, **Exception accepted**, or **Not applicable**. Do not convert a design requirement into a completion claim.

| Control domain | Minimum evidence required before production sign-off |
|---|---|
| Identity and MFA | Auth tests, privileged-user enrolment report, recovery test and token/session revocation evidence. |
| RBAC and tenancy | Route-to-permission matrix, cross-tenant negative tests, organization-unit tests and reviewed exceptions. |
| API / web / mobile | Test reports for relevant suites, dependency scan, build artifact review and security-header/network checks. |
| Sensitive documents | Storage configuration, upload tests, download authorization tests and scanning/quarantine evidence where deployed. |
| Payments and finance | Signature/idempotency tests, reconciliation evidence, financial audit trail and approval checks. |
| AI/OCR | Provider approval, data-flow inventory, minimization controls, prompt-injection tests and human-approval evidence. |
| Audit | Event coverage matrix, access restrictions, integrity verification and alert evidence. |
| Infrastructure | Production configuration review, TLS, CORS, access review and secret scan. |
| Backup / recovery | Successful isolated restore, integrity checks and documented RPO/RTO. |
| Incident readiness | Contacts, runbook, escalation matrix and exercise record. |

## 31. Production security release gate

A release must not be declared production-ready until the accountable owner has reviewed evidence for the following:

- [ ] No unresolved critical or high-risk exploitable security finding, unless a time-limited exception with compensating controls is formally accepted.
- [ ] Production uses HTTPS, secure configuration, `APP_DEBUG=false`, protected secrets and least-privilege database credentials.
- [ ] No production secret, private key, token, database dump or confidential log is present in source control or client build artifacts.
- [ ] Design A institution isolation and organization-unit scope pass negative tests across reads, writes, exports, jobs and file access.
- [ ] RBAC is enforced server-side; privileged MFA and sensitive step-up gates are tested in the target environment.
- [ ] Password reset, verification, token expiry, logout and revocation work as intended.
- [ ] Sensitive uploads are private, validated and authorized on download.
- [ ] Payment callbacks are signed, idempotent and reconciled; financial changes are audited.
- [ ] Academic high-impact workflows enforce approvals, state transitions and audit history.
- [ ] AI providers and data flows are approved; AI cannot perform consequential actions without human authorization.
- [ ] Web and mobile release artifacts contain no secrets and have passed their applicable security checks.
- [ ] Audit integrity, monitoring and alert routing have been tested.
- [ ] Backup and restore have been demonstrated; incident contacts and procedures are available.
- [ ] Residual risks, exceptions, owners and expiry dates are recorded.

## 32. Known deployment constraints and residual risks to verify

OolaEdNerve has been developed with a cost-conscious hosting approach and separate API/web deployment surfaces. Actual provider capabilities must be verified rather than assumed. In particular, confirm availability of managed secret storage, database-at-rest encryption, private object storage, malware scanning, WAF/rate limiting, centralized monitoring, immutable backup retention, SSH MFA and detailed access logs. Where unavailable, select compensating controls or move the affected workload to a suitable service before processing higher-risk data.

The documented web token storage approach, current mobile secure-storage implementation, production MFA enforcement, full audit-event coverage, encryption-at-rest, malware scanning, backup restoration and incident response execution all require evidence from the current repository and production environment. This document intentionally does not claim these are complete.

## 33. Document maintenance and change control

- Review this document at least annually, after a security incident, after a major architecture change, and before introducing a new sensitive module or provider.
- Record the change date, editor, reason, impacted controls and approvals in the document history or repository commit.
- Keep implementation status in `product-checklist.md` and test evidence in `api-unit-test.md`, `web-unit-test.md` and `mobile-unit-test.md`; this security standard defines the expected control, not the test result.
- Any exception must include business justification, risk, compensating control, accountable approver, expiry date and remediation plan.

### Change history

| Version | Date | Change |
|---|---|---|
| 2.0 | 19 December 2026 | Expanded and consolidated security architecture, privacy, API/web/mobile, AI, integrations, operational controls, OWASP/NIST mapping, testing and production acceptance requirements. |
| 1.0 | Earlier baseline | Initial security requirements and architecture direction. |


## 34. Security controls for the expanded academic and institutional workflows

This section extends the existing security baseline for the additional product requirements covering examiner operations, scanned answer books, progression rules, bulk data exchange, budgeting and accreditation. It is normative for future implementation; it does not assert that the controls are already deployed.

### 34.1 Question papers and examination duties

- Treat question banks, draft/final papers, answer keys and unreleased examination schedules as **Highly Confidential**.
- Apply least-privilege, assignment-aware authorization. A paper setter, moderator, approver, invigilator and Controller of Examinations must not inherit access solely because they share a broad examination role.
- Enforce separation of duties for paper creation, review, final approval and release where institutional policy requires it. Prevent self-approval and record authorised exceptions.
- Restrict paper preview, print, download and export through server-authorised, time-bound access. Watermarks should identify the authorised viewer and access time where appropriate; watermarking is a deterrent, not a substitute for access control.
- Log sensitive paper access and all lifecycle transitions. Avoid logging paper contents or answer keys.
- Duty rosters must be visible only to assigned staff and authorised administrators. Validate schedule conflicts, role eligibility, institution/venue scope and duty swaps server-side.
- Examiner assignment must verify approved empanelment, subject expertise, availability, workload and conflict-of-interest declarations. External examiner accounts must be restricted to explicitly assigned examinations and time windows.

### 34.2 Internal/external practical, project and viva examiners

- Separate examiner identity verification, empanelment, appointment, invitation acceptance, assignment, attendance, evaluation and honorarium processing.
- External examiners must not gain general institution access or browse unrelated student records. Use a constrained account/role and resource-level assignment checks.
- Reveal candidate identity only to the extent required by the assessment process; support anonymisation/blind evaluation where policy requires it.
- Record rubric/version, examiner identity, marks, comments, submission time, moderation, correction reason and approval history.
- Require explicit conflict-of-interest declarations and prevent or route conflicting assignments for review.
- Protect examiner contact, bank and tax information as confidential financial/personal data. Restrict honorarium and TA/DA details to authorised finance roles.

### 34.3 Scanned answer sheets and cloud object storage

- Store scanned answer books in private object storage; prohibit public buckets, public ACLs and permanent public URLs.
- Encrypt objects in transit and at rest. Use institution-scoped object keys and opaque identifiers; do not place student names, PRNs or marks in object paths.
- Access must be mediated by an authenticated API that checks institution, exam, course, candidate, evaluator assignment, workflow state and purpose before issuing a short-lived signed URL or streaming content.
- Signed URLs must be short-lived, narrowly scoped, non-reusable where supported and excluded from logs/analytics/referrer leakage. Re-check authorization when a download or preview is requested.
- Calculate a cryptographic digest (e.g. SHA-256) at ingestion; store scan metadata, uploader, scanner/source, timestamp, page count, file type, size and integrity digest. Verify digest on retrieval or before evaluation where feasible.
- Preserve chain-of-custody events for scan, upload, indexing, replacement, access, annotation, evaluation, export, retention and deletion. Replacement must not silently erase the original evidence; apply retention/legal-hold policy.
- Malware-scan files, validate file signatures and MIME types, enforce size/page limits, isolate PDF rendering/OCR, and defend against malformed documents and decompression/resource-exhaustion attacks.
- Apply retention schedules, legal holds and secure deletion. Backups and replicas must follow the same classification and retention controls.

### 34.4 Academic progression and marks policy integrity

- Promotion, backlog, YD, Mid-Term, Re-Mid-Term, EndSem, Re-EndSem and Summer Term rules must be versioned, institution-scoped and effective-dated by programme/cohort/regulation.
- Only authorised academic governance roles may create or approve rule versions. A rule author must not self-approve where separation of duties applies.
- Store the exact rule version and calculation inputs used for each progression/result decision. Make decisions reproducible and auditable.
- Treat 30% Mid-Term, 40% Re-Mid-Term and one-grade-down Re-EndSem as institution-supplied examples, not global constants. Configuration changes require approval and must not silently recalculate published outcomes.
- Corrections to published marks or progression decisions must use a controlled amendment workflow with reason, evidence, approver and before/after audit metadata.

### 34.5 Bulk Excel/CSV import and export

- Treat uploaded spreadsheets as untrusted input. Validate extension, MIME/signature, size, row/column counts, encoding and schema version; reject macro-enabled formats unless explicitly required and safely isolated.
- Defend against formula injection in exported CSV/Excel cells (e.g. values beginning with `=`, `+`, `-`, `@`, tabs or control characters). Escape or neutralise values according to the target format.
- Parse files in a constrained worker/process with time, memory and row limits. Do not execute formulas, macros, external links or embedded content.
- Preview and validate all rows before commit. Enforce server-side tenant and permission checks for every referenced entity; never trust institution IDs or user IDs supplied in a file.
- Use idempotency keys/batch identifiers, duplicate detection, transaction boundaries and explicit partial-success semantics. Return row-level errors without leaking unrelated records.
- Require elevated permissions and, for sensitive imports, maker-checker approval. Audit uploader, template/schema version, file digest, row counts, validation result, commit/rollback and export/download events.
- Exports must apply field allow-lists, masking, row limits and expiring access. Prevent spreadsheet exports from becoming an unaudited bulk data-exfiltration channel.

### 34.6 Budgeting, procurement and financial approvals

- Enforce institution, organisation-unit, cost-centre, fund and financial-period scope for budgets and commitments.
- Separate budget preparation, review, approval, allocation, revision and posting duties where required. A user must not approve their own budget or procurement request where maker-checker applies.
- Use transactional balance/commitment checks to prevent concurrent approvals from overspending a budget. Revalidate available budget at the point of approval and posting.
- Preserve approved budget versions and immutable revision history, with reason, actor, effective period and approval evidence.
- Protect supplier bank/tax details and procurement pricing from unauthorised disclosure. Restrict exports and audit changes to supplier/payment master data.

### 34.7 Accreditation and IQAC evidence

- Classify accreditation evidence according to its underlying data; a document containing student/staff PII or financial records retains that sensitivity even when attached to an IQAC metric.
- Apply criterion/metric ownership and reviewer/approver scopes. Department contributors should access only assigned evidence and reporting periods.
- Preserve source references, extraction time, data-owner confirmation, framework/version, metric formula and evidence digest to support traceability.
- Prevent alteration of submitted/approved accreditation packs without a controlled reopen/revision workflow. Record who changed each narrative, metric, attachment and submission state.
- External framework submissions and exports require explicit approval and data-minimisation review.

## 35. Digital marksheets, signatures and verifiable credential security

### 35.1 Trust lifecycle

A QR code, a digitally signed PDF and a W3C Verifiable Credential are distinct representations and must not be treated as interchangeable. Define the authoritative credential payload and the proof applied to it. The lifecycle must cover:

1. Result finalisation and approval under examination governance.
2. Credential eligibility check against the approved result state.
3. Issuer identity and authority validation.
4. Credential generation with unique, non-guessable identifier and schema/version.
5. Cryptographic signing using an institution-controlled key.
6. Secure delivery to the student and optional wallet.
7. Independent verification of issuer, signature/proof, claims and current status.
8. Suspension, revocation, supersession, correction and reissuance.
9. Key rotation, expiry, compromise response and historical verification.

### 35.2 PDF marksheets and QR codes

- Generate PDFs from an approved, immutable result snapshot; do not query mutable marks independently during rendering.
- Sign the PDF or a canonical credential payload and bind the signed payload to the PDF using a documented, verifiable mechanism. Record the signature algorithm, signer certificate/issuer, signing time and document digest.
- QR codes should contain only an opaque credential reference or a minimal verification URL. Do not encode the student's full marks, DOB, address, PRN or other personal data in the QR payload.
- The verification endpoint must resist enumeration, scraping and automated bulk lookup through high-entropy identifiers, rate limits, abuse monitoring and minimal responses.
- Provide a clear distinction between valid, invalid, revoked, suspended, superseded, expired and unverifiable credentials. A successful QR scan alone is not proof of authenticity.
- Ensure PDF signatures remain verifiable after download/print workflows and document any limitations for scanned or printed copies.

### 35.3 Signing key custody and compromise

- Use a dedicated key per institution or approved issuer boundary; do not share a single private key across unrelated institutions.
- Keep private keys outside source control, application databases and mobile/web bundles. Prefer managed KMS/HSM-backed signing where available; enforce least-privilege signing service access and dual control for sensitive key operations.
- Define key generation, activation, rotation, backup/recovery, archival, expiry and destruction procedures. Keep public keys/certificates and key identifiers available for historical verification.
- Maintain a key-compromise playbook: disable compromised key, identify affected issuance period, publish key/status warnings, revoke or suspend impacted credentials as appropriate, reissue using a new key and preserve audit evidence.
- Do not assume that revoking a signing key automatically revokes every credential; define credential status and trust-list semantics separately.

### 35.4 Digital credential privacy and independent verification

- Adopt an interoperable credential model (evaluate W3C Verifiable Credentials Data Model 2.0 and suitable proof formats) only after documenting issuer, holder, verifier, schema, proof, status and privacy requirements.
- Support data minimisation and selective disclosure where the chosen format/proof mechanism supports it. Avoid unnecessary central logging of verifier queries and credential presentations.
- Provide verifier responses that disclose only the requested claims and validity/status. Do not expose internal student records, unrelated marks or sensitive attributes.
- Require student/holder control over sharing where applicable, with clear consent and purpose. Define guardian/minor handling according to institutional policy and applicable law.
- Prevent replay and presentation tampering through nonce/challenge, audience/domain binding and expiry where supported by the selected protocol.
- Define status-list availability, cache freshness, privacy leakage, revocation latency and offline-verification limitations.

### 35.5 Required comparative evaluation before claiming blockchain value

Blockchain is optional and must not be introduced merely because an audit or credential feature exists. Compare a conventional design (append-only audit, hash chain, independently signed checkpoints and protected key custody) against any proposed distributed ledger using documented trust assumptions and attack scenarios.

At minimum evaluate:

- Detection of modification, deletion, insertion, reordering and replay of events.
- Resistance to a privileged database administrator rewriting history, including the limits of hash chaining without external checkpoints.
- Key compromise, validator/consensus compromise, collusion and governance failure assumptions.
- Verification latency, throughput, storage growth, operational cost and recovery complexity.
- Privacy leakage, metadata correlation, right-to-erasure/retention conflicts and off-chain data handling.
- Credential verification latency, status freshness, revocation behaviour and verifier availability.

A research claim requires reproducible experiments, defined datasets/workloads, baseline implementation, threat model, metrics, limitations and evidence. Do not describe the system as immutable, blockchain-secured or tamper-proof without specifying the exact guarantee and assumptions.

## 36. Security test cases for new capabilities

The following tests are mandatory before production release of the corresponding features:

| Area | Minimum security test scenarios | Expected result |
|---|---|---|
| Examination paper | Unassigned user access; cross-institution ID substitution; expired release link; self-approval; unauthorised download; paper replacement | Deny or reject; no data leak; immutable audit evidence |
| Examiner assignment | External examiner enumerates candidates; accesses unassigned course; conflicts of interest; expired appointment | Deny out-of-scope access; require explicit assignment and valid state |
| Scanned answer sheets | Guess object key; replay expired signed URL; replace scan; tamper file after ingestion; malformed PDF | Access denied or integrity failure detected; audit and alert |
| Progression rules | Change rule after result publication; unapproved rule version; concurrent calculation; manual override without reason | Published outcomes remain stable; authorised version and auditable correction required |
| Bulk import/export | Formula injection; oversized file; malformed workbook; cross-tenant references; duplicate replay; unauthorised export | Safely reject/neutralise; enforce limits, tenant scope and audit |
| Budget/procurement | Self-approval; concurrent budget consumption; cross-cost-centre access; supplier bank detail disclosure | Deny or safely serialize; preserve approval and audit trail |
| Digital credential | Alter PDF; invalid signature; revoked credential; compromised key; QR enumeration; verifier data over-disclosure | Invalid/status result clearly shown; minimal disclosure and abuse controls |
| Accreditation evidence | Contributor accesses unassigned criterion; modifies approved pack; exports personal data | Deny or require controlled reopen; audit and minimise disclosure |

## 37. Research and product assurance separation

Research prototypes for blockchain, digital credentials, privacy-preserving proofs or alternative trust architectures must be isolated from production student records until they pass security, privacy, legal, interoperability and operational review. Use synthetic or appropriately anonymised datasets. Research evaluation must not be represented as production certification or regulatory compliance. Product release decisions remain governed by the security release gates in this document.
