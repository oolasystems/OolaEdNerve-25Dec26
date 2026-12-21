# Configurable Student Identifiers

## Overview
OolaEdNerve uses `StudentIdentifierService` to issue institution-specific PRNs. Identifier rules are stored in `institutions.student_identifier_configuration` as JSON. The service is institution-agnostic; university-specific behaviour is expressed through configuration and optional official-code mappings.

## Supported components
- `static`: literal prefix/text
- `year`: `YY` or `YYYY` (one year component only)
- `level`, `faculty`, `school`, `department`, `programme`: academic master codes, optionally translated through `prn_code_mappings`
- `sequence`: one institution-scoped sequence component with configurable length and start value

The rule supports a global separator and an optional `separator_before` per component. Sequence scope can be institution-wide or grouped by year/level/faculty/school/department/programme.

## JSPM initial rule
InstitutionSeeder configures JSPM's known structural format:
`level(1) + year(2) + school(2) + programme(2) + sequence(4)`.
Level, school and programme components require active mappings. The seeder deliberately does not invent the institution's official numeric mapping values; the institution administrator must enter the verified codes.

## Default rule for other seeded institutions
The seeded default is `STU-{INSTITUTION}-{YYYY}-{SEQUENCE(6)}`. It is a configurable initial system identifier, not a claim about the institution's official external PRN policy.

## Issuance and immutability
- Successful admission creates one `student_enrolments` row per application.
- PRN is issued against that enrolment and stored in `student_enrolments.prn`.
- The exact rule and resolved components are saved to `identifier_rule_snapshot` and `identifier_components_snapshot`.
- Repeated issue calls return the already-issued PRN without recalculating it.
- The legacy `student_profiles.registration_number` is populated only when empty and when the identifier fits its legacy 40-character column. Programme-specific history remains in `student_enrolments`.
- The sequence counter is stored in `student_identifier_sequences`; an institution-row lock serializes counter initialization and allocation, and a unique PRN constraint prevents duplicates.

## API
- `GET /api/admissions/prn-mappings`: returns the identifier rule, mappings, programme/session options and audit history.
- `PUT /api/admissions/student-identifier-configuration`: validates and saves the institution rule.
- `PUT /api/admissions/prn-mappings`: saves institution-scoped official-code mappings.
- `POST /api/admissions/prn-mappings/preview`: previews a rule for an institution-owned programme and academic session.

All endpoints require `admissions.enrollment.approve` and derive institution scope from the authenticated user.
