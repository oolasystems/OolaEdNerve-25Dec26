# OolaEdNerve — Product and Engineering Documentation

**Product:** OolaEdNerve — AI-ready Higher Education ERP  
**Owner:** Oola Systems  
**Documentation baseline:** 19 December 2026

This directory contains the canonical documents used to define, design, architect, plan, secure, implement and verify OolaEdNerve. Use the exact filenames below; dated or numbered working copies are historical source material, not parallel sources of truth.

## Start here

Read the documents in this order:

1. [`document-index.md`](document-index.md) — documentation catalogue, authority, ownership and maintenance rules.
2. [`product-checklist.md`](product-checklist.md) — complete product scope and feature-level implementation/verification register.
3. [`design.md`](design.md) — personas, workspaces, navigation, user journeys, functional behaviour and UX requirements.
4. [`architecture.md`](architecture.md) — API-first modular monolith, technology, domain boundaries, tenancy, data, integrations and deployment.
5. [`security.md`](security.md) — normative security, privacy, AI, integration and secure-operations requirements.
6. [`plan.md`](plan.md) — delivery phases, dependencies, priorities, sequencing and release gates.
7. [`api-unit-test.md`](api-unit-test.md) — Laravel API/backend test strategy and evidence requirements.
8. [`web-unit-test.md`](web-unit-test.md) — React web unit, component, integration and workflow test strategy.
9. [`mobile-unit-test.md`](mobile-unit-test.md) — React Native/Expo mobile test strategy and evidence requirements.

## Product components

OolaEdNerve has three managed product components:

- **Web application:** institution administration, staff operations and applicable applicant, student and guardian self-service.
- **Mobile application:** mobile-appropriate role-based experiences aligned with the same product domains and API contracts.
- **EdNerve API platform:** a first-class product component and separately managed deliverable. It is the authoritative backend for business rules, authentication, authorization, institution isolation, data access, workflows and integrations. It serves Web, Mobile and approved external consumers; it is not a separate end-user workspace.

The product scope and status of all three components are maintained in `product-checklist.md`.

## Source-of-truth rules

- Product features, scope and feature status: `product-checklist.md`.
- Personas, user experience, navigation and intended business workflows: `design.md`.
- Technical architecture, module boundaries, tenancy, data and integrations: `architecture.md`.
- Security and privacy requirements: `security.md`.
- Delivery phases, dependencies and priorities: `plan.md`.
- API/backend test strategy and evidence: `api-unit-test.md`.
- Web test strategy and evidence: `web-unit-test.md`.
- Mobile test strategy and evidence: `mobile-unit-test.md`.
- Documentation catalogue and cross-document governance: `document-index.md`.

For implementation facts, inspect current source code, migrations, configuration and runtime behaviour, and retain fresh test/deployment/UAT evidence. Documentation describes the approved baseline and requirements; it does not certify implementation or production readiness.

## Architecture baseline

The initial system is an **API-first modular monolith**. Keep clear domain/module boundaries and shared platform capabilities. Consider selective domain-aligned microservice extraction only when supported by measurable scaling, release, reliability, security, ownership or integration needs and an approved Architecture Decision Record. Do not introduce distributed-service complexity prematurely.

The tenancy baseline is Design A: one tenant is one university or college; organization units are divisions within that institution. The backend enforces institution and organization-unit scope. Do not introduce multi-institution switching or a `tenant_user` pivot without an approved architecture and security decision.

## Status and evidence

Use the status vocabulary defined in `document-index.md` and `product-checklist.md`. A page, route, model, migration, test file or design description does not alone prove a feature is complete. A local test/build result does not prove production readiness.

For material verification claims, record the commit, environment, runtime/tool versions, exact command, result counts, coverage where applicable, and remaining exclusions. Use `[P]` only when current production evidence exists.

## Documentation maintenance

When a feature, workflow, API contract, data model, permission, integration, release gate or implementation status changes, update the relevant canonical documents in the same change. Use `document-index.md` to determine cross-document impact and ownership.

Keep one authoritative copy of each document. Add supporting records such as `quality-and-operations.md`, `api-contracts.md`, `data-dictionary.md`, `uat-and-acceptance.md`, `known-issues.md`, `release-notes/` or `architecture-decision-records/` only when their content and maintenance owner are established. Do not create duplicate roadmaps, feature-status registers or architecture descriptions.

`changelog.md`, if present, is a historical record; it is not the live task list or source of current feature status.
