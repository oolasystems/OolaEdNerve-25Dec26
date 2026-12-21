# OolaEdNerve Web — Unit and Component Test Strategy

**Version:** 1.0  
**Framework:** Vitest, React Testing Library, user-event (recorded baseline; verify package lock)  
**Status:** Strategy and evidence baseline

## 1. Purpose

Define reliable tests for React components, hooks, services, route guards, navigation, forms and user journeys. Web tests complement—not replace—API authorization and business-rule tests.

## 2. Scope and test levels

- **Unit:** pure utilities, formatters, calculations and state helpers.
- **Component:** rendering, accessible interactions, validation, loading/error/empty/success states.
- **Integration:** feature pages with mocked API client and router.
- **Workflow regression:** multi-step user journeys such as applicant submission, fee payment and approval.
- **Static gates:** TypeScript, ESLint and production build.

## 3. Recorded tooling baseline

The supplied frontend audit reports:
- Vitest with jsdom
- React Testing Library and user-event
- jest-dom/vitest matchers
- V8 coverage provider
- ESLint and TypeScript project configuration
- `npm test` and `npm run build` scripts

Confirm actual `package.json`, lockfile and Vitest configuration before relying on versions. The audit recorded 194 TS/TSX implementation files, 25 test files and 215 declared test blocks at that point; these are historical static counts, not current coverage or passing-test counts.

## 4. Test inventory priorities

| Priority | Areas | Required checks |
|---|---|---|
| P0 | Auth, permissions, shared API client, navigation resolver | Login/logout, denied routes/actions, token expiry, error handling |
| P1 | Applicant/public portal and Admissions | Registration, verification, document upload, OCR review, application submission, eligibility and merit workflows |
| P1 | Finance | Student fee dues, ledger, payment selection, adjustment, refunds, receipts, totals and formatting |
| P1 | Security | MFA, sessions, alerts, privileged actions and safe failure states |
| P2 | Academic, students, attendance, examinations | CRUD, validation, filters, tables, workflow states and access |
| P2 | Platform/institution administration | Roles, permissions, users, organization units and settings |
| P3 | Notifications, reports, IQAC and future modules | Delivery state, exports, evidence, framework-specific UI |

The audit showed several modules with no dedicated tests at the time, including finance, examinations, students, notifications and institutional administration. Refresh this map from the current source tree.

## 5. Critical UI assertions

### Navigation
- Menu items are shown only when the user has the required permission.
- Every visible menu item points to a valid route.
- Direct URL access is guarded, while the API remains authoritative.
- Student, parent and admin navigation expose the correct distinct capabilities.
- Responsive layouts preserve navigation and avoid overflow.

### Finance
- Due column displays outstanding, not assessed or paid amount.
- Paid column displays allocated payments only where relevant.
- Student and admin ledger show consistent fee-head breakup and academic session labels.
- Selected outstanding total equals the sum of selected positive balances.
- Paid rows are not selectable for payment.
- Partial payment and adjusted payable amounts are represented correctly.
- Button labels and totals do not overlap at common viewport widths.

### Admissions
- Validation messages are accessible and field-specific.
- Uploaded document types, limits and errors are displayed.
- AI-extracted data is reviewable before saving.
- Submission is protected against duplicate clicks.
- Approval/publish controls are hidden when unauthorized and API denial is handled.

## 6. Test conventions

- Query by accessible role/name/label before test IDs.
- Use `userEvent` for realistic interactions.
- Mock API boundaries, not the component's internal implementation.
- Assert user-visible outcomes rather than implementation details.
- Cover keyboard interaction and responsive states for critical pages.
- Keep fixtures representative but synthetic.
- Avoid weakening TypeScript or ESLint rules to make tests pass.

## 7. Execution commands

Run from `ednerve-web`:
```bash
npm ci
npm test
npx vitest run --coverage
npx tsc -b
npm run lint
npm run build
```
Use the scripts declared in the current package manifest. Ensure the Node version satisfies the lockfile. The supplied audit encountered a runtime mismatch (Node 22.16.0 versus package minimums above that version), so its environment did not produce trustworthy test, coverage, lint or build results.

## 8. Coverage and quality gates

Set thresholds after establishing a trustworthy baseline. Prioritize branch coverage for permission decisions, financial calculations and workflow transitions. Do not use source-file/test-file ratios as coverage.

Release acceptance:
- All critical journeys have tests.
- TypeScript, ESLint and production build pass.
- No ignored or skipped critical tests without documented reason.
- API failures and permission denials are handled safely.
- Coverage report and command output are retained with release evidence.

## 9. Evidence template

Record date, commit SHA, Node/npm versions, command, test files, tests passed/failed/skipped, coverage by statements/branches/functions/lines, lint/typecheck/build results and known exclusions.
