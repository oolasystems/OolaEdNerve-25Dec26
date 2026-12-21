# OolaEdNerve Documentation Register

**Document ID:** OEN-DOC-001  
**Version:** 1.1  
**Status:** Canonical documentation register  
**Owner:** Oola Systems  
**Product:** OolaEdNerve — AI-ready Higher Education ERP  
**Last consolidated:** 19 December 2026  
**Applies to:** Product scope, architecture, Web, Mobile, API, security, delivery planning and quality assurance

---

## 1. Purpose

This register defines the authoritative documentation set for OolaEdNerve. It identifies each canonical document, its authority, intended use, dependencies and update triggers.

The canonical files are intended to be maintained in the repository's `root/docs` directory. Use the exact filenames listed below. Numbered attachments, dated working copies and older drafts are source material or historical records; they must not become competing sources of truth.

The documentation describes intended product scope, design, architecture, controls and delivery strategy. It does not, by itself, prove that a capability is implemented or production-ready. Current source code, migrations, configuration, deployed behaviour, test output and institutional acceptance evidence determine implementation status.

## 2. Canonical documentation set

| Canonical file | Document authority and purpose | Update when |
|---|---|---|
| `README.md` | Entry point to the documentation set; reading order, navigation and high-level source-of-truth rules. | Canonical documents are added, renamed, retired or their authority/reading order changes. |
| `document-index.md` | This register: document catalogue, ownership, authority, dependencies, status vocabulary and maintenance rules. | The documentation set, document responsibilities or governance rules change. |
| `product-checklist.md` | Authoritative product scope and feature-level delivery/verification register for Web, Mobile and the EdNerve API platform. | A feature is added, changed, implemented, verified, deferred or retired. |
| `design.md` | Authoritative product and experience design: personas, workspaces, navigation, user journeys, functional behaviour, interaction patterns and UX acceptance criteria. | A user group, workflow, business interaction, navigation structure or experience requirement changes. |
| `architecture.md` | Authoritative technical architecture: API-first modular monolith, technology, domain boundaries, tenancy, data ownership, integrations, deployment topology and future evolution. | A technical boundary, technology, data model, integration, deployment topology or architecture decision changes. |
| `plan.md` | Authoritative delivery roadmap: workstreams, phases, priorities, dependencies, sequencing, milestones and exit/release gates. | Scope, priority, dependency, sequencing, milestone or release target changes. |
| `security.md` | Normative security, privacy and secure-operations baseline for API, Web, Mobile, data, AI, integrations and infrastructure. It defines requirements, not implementation status. | A threat, control, access model, data category, provider, deployment practice or security requirement changes. |
| `api-unit-test.md` | Backend/API test strategy, test inventory, domain coverage, security and tenancy test expectations, execution commands and evidence requirements. | API routes, services, contracts, business rules, test inventory or backend tooling changes. |
| `web-unit-test.md` | Web unit, component, integration and workflow-regression strategy, inventory priorities, static gates and evidence requirements. | Web routes, components, workflows, test inventory or frontend tooling changes. |
| `mobile-unit-test.md` | Mobile test strategy, device/platform coverage, workflow and security test expectations, execution commands and evidence requirements. | Mobile features, platform targets, device integrations, test inventory or mobile tooling changes. |

### Product component interpretation

OolaEdNerve is delivered through three managed product components:

1. **Web application** — institution administration, staff operations and applicable applicant/student/guardian self-service.
2. **Mobile application** — mobile-appropriate role-based experiences using the same product domain concepts and approved API contracts.
3. **EdNerve API platform** — a first-class product component and separately managed deliverable. It provides authoritative business rules, identity, authorization, institution isolation, data access, workflows and integrations for Web, Mobile and approved external consumers. It is not a separate end-user workspace.

The API is therefore included in product scope and delivery tracking in `product-checklist.md`, with its technical design in `architecture.md`, security requirements in `security.md`, and test strategy in `api-unit-test.md`.

## 3. Document authority and conflict resolution

Use the following hierarchy by subject:

| Subject | Authoritative document |
|---|---|
| Product feature scope and feature status | `product-checklist.md` |
| User experience, personas, navigation and intended workflows | `design.md` |
| Technical architecture, module boundaries, tenancy and integrations | `architecture.md` |
| Security, privacy and secure operational requirements | `security.md` |
| Delivery phases, priorities and sequencing | `plan.md` |
| API/backend test strategy and evidence | `api-unit-test.md` |
| Web test strategy and evidence | `web-unit-test.md` |
| Mobile test strategy and evidence | `mobile-unit-test.md` |
| Documentation catalogue and governance | `document-index.md` |
| Documentation entry point and reading guidance | `README.md` |

Apply these rules when documents disagree:

1. Identify the subject and consult the authoritative document in the table above.
2. Check whether the disagreement reflects an approved newer decision or an outdated working copy.
3. Do not silently resolve a material architecture, security, business-rule or scope conflict by editing only one document.
4. Update all affected canonical documents in the same change where practical.
5. Record material architecture decisions in an Architecture Decision Record (ADR), when the ADR repository/process is established.
6. Mark superseded content as historical or remove it only after checking repository references and preserving required history.
7. Source code, database migrations, deployed configuration, runtime behaviour and fresh test evidence remain authoritative for claims about what is actually implemented.
8. A design requirement, route, page, migration, model or test file alone is not proof of a complete feature.

## 4. Supporting records

The following records may be added when there is real content and a clear owner. They are not prerequisites for using the canonical set, and should not be created as empty placeholders.

| Supporting record | Purpose | Related canonical documents |
|---|---|---|
| `quality-and-operations.md` | Release procedures, deployment, monitoring, backup/restore, support, incident operations and runbooks. | `plan.md`, `security.md`, all test documents |
| `api-contracts.md` | Versioned endpoint catalogue, request/response conventions, examples, error formats and compatibility policy. | `architecture.md`, `api-unit-test.md` |
| `data-dictionary.md` | Business definitions, entity ownership, relationships, sensitive-data classification and data lifecycle. | `architecture.md`, `security.md`, `product-checklist.md` |
| `uat-and-acceptance.md` | Role-based end-to-end scenarios, institution acceptance criteria, sign-off and evidence. | `design.md`, `product-checklist.md`, `plan.md` |
| `known-issues.md` | Reproducible defects, impact, workarounds, owners, target dates and resolution evidence. | `product-checklist.md`, `plan.md` |
| `release-notes/` | User-visible release history, deployment notes and migration summaries. | `plan.md`, `product-checklist.md` |
| `architecture-decision-records/` | Dated decisions with context, options, decision, consequences and supersession. | `architecture.md`, `plan.md`, `security.md` |
| `integration-register.md` | Provider/system inventory, purpose, data exchanged, credentials ownership, failure handling and lifecycle. | `architecture.md`, `security.md`, `product-checklist.md` |

Keep one authoritative copy of each supporting record. Do not duplicate full architecture, roadmap, feature-status or test-content tables across documents.

## 5. Status and evidence vocabulary

The product checklist uses feature-delivery status markers. Apply them consistently:

| Marker | Meaning |
|---|---|
| `[P]` | Production verified with dated evidence in the intended production environment. |
| `[L]` | Implemented and locally verified with dated evidence; production verification may remain open. |
| `[~]` | Partial implementation or incomplete verification. |
| `[?]` | Current source/runtime inspection is required because evidence is insufficient or inconsistent. |
| `[ ]` | Not implemented or no reliable implementation evidence exists. |
| `[D]` | Explicitly deferred from the current delivery scope. |
| `[X]` | Retired or superseded. |

Where percentages are used in `product-checklist.md`, treat them as indicative feature estimates, not audited measurements. Do not average feature percentages to claim overall product completion.

For security controls, use the evidence states defined in `security.md`: Not assessed, Planned, Implemented — unverified, Locally verified, Production verified, Exception accepted, or Not applicable.

For test results, record the exact commit, environment, runtime/tool versions, command, passed/failed/skipped counts, coverage where applicable, and known exclusions. Never infer a passing test from the existence of a test file or infer production readiness from local success.

## 6. Cross-document maintenance rules

When a change affects more than one concern, update all relevant documents together. Examples:

| Change | Documents to review/update |
|---|---|
| New module or feature | `product-checklist.md`, `design.md`, `architecture.md`, `plan.md`, applicable test documents and `security.md` |
| New user journey or navigation option | `design.md`, `product-checklist.md`, `web-unit-test.md`, `mobile-unit-test.md` |
| New API route, contract or domain service | `architecture.md`, `api-unit-test.md`, `product-checklist.md`, `security.md`; add/update `api-contracts.md` when maintained |
| New table, relationship or migration | `architecture.md`, `security.md`, `api-unit-test.md`, `product-checklist.md`; add/update `data-dictionary.md` when maintained |
| New role, permission or tenant-scope rule | `security.md`, `architecture.md`, `design.md`, `product-checklist.md`, relevant API/Web/Mobile test documents |
| New AI provider or external integration | `architecture.md`, `security.md`, `product-checklist.md`, `plan.md`, `api-unit-test.md` and integration register when maintained |
| Release or feature verification | `product-checklist.md`, applicable test document, `plan.md` and `quality-and-operations.md` when maintained |
| Change in delivery priority or dependency | `plan.md`, `product-checklist.md` and affected design/architecture/test documents |
| New test tooling or test inventory | Corresponding API, Web or Mobile test document; update `README.md` only if the canonical set or navigation changes |

## 7. Architecture and product principles that documentation must preserve

All canonical documents must remain consistent with these approved baseline principles:

- The initial architecture is an **API-first modular monolith**. Microservices are a selective future option, not an immediate implementation requirement or a target to split every module.
- Domain boundaries should be explicit and capable of supporting future extraction where justified by operational, scaling, security, ownership or release needs.
- Design A tenancy remains the baseline: one tenant represents one university/college; organization units are divisions within that institution. Do not introduce institution switching or a `tenant_user` pivot without an approved architecture and security decision.
- The backend/API is authoritative for authentication, authorization, institution isolation, business rules, workflow transitions and consequential calculations.
- Web and Mobile share domain concepts and approved API contracts while retaining device-appropriate experiences.
- Product scope and implementation status must remain distinct. Planned or documented capability is not automatically implemented.
- Preserve existing production data and API compatibility during incremental change. Destructive migrations require explicit review, backup and rollback planning.
- AI output is untrusted and reviewable. AI must not independently perform consequential academic, financial, security or administrative decisions.

## 8. Ownership and review cadence

| Responsibility | Accountability |
|---|---|
| Product Owner | Product scope, priorities, acceptance criteria, institutional business rules and risk acceptance. |
| Technical Lead / Enterprise Architect | Architecture, module boundaries, technical standards, dependencies, ADRs and architecture consistency. |
| Security owner / reviewer | Security requirements, threat review, control evidence, exceptions and release security review. |
| Domain/module owners | Functional accuracy, workflow rules, data quality, test scenarios and UAT evidence. |
| API/Web/Mobile engineering owners | Source alignment, test strategy, implementation evidence and client/API compatibility. |
| Delivery contributors | Keep affected canonical documents aligned with material code, test and configuration changes. |

Review the documentation:
- at the start and end of each delivery phase;
- during release planning and before production release;
- when product scope, institutional policy or regulatory obligations change;
- after a material security incident or architecture decision;
- at least quarterly for architecture, design, plan and product scope; and
- whenever a canonical document becomes inconsistent with the current approved baseline.

## 9. Source material and historical copies

The current canonical set consolidates the latest supplied architecture, design, product checklist, plan, security standard and API/Web/Mobile test strategy documents. Dated and numbered source attachments may be retained as historical inputs.

Do not overwrite or delete historical copies solely because a newer canonical document exists. First check repository references, commit history, open work and any institution-specific content. The canonical filenames in Section 2 are the only active documentation references unless this register is formally revised.
