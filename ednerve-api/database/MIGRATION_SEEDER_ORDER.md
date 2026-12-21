# Database Migration and Seeder Order

## Migration execution

All migration files use the `2026_12_08_XXXXXX` timestamp prefix and a
continuous sequence. Laravel executes them in filename order.

`student_enrolments` is created immediately after `applications`, because it
references `student_profiles`, `admission_applicants`, `applications`,
programmes, academic sessions, sections, faculties, schools and academic units.

The former `add_pre_enrolment_fee_fields_to_applications` migration has been
removed. Its four fields and index are defined directly in
`create_applications_table`:

- `pre_enrolment_user_id`
- `first_year_fee_assessed_at`
- `first_year_fee_assessed_by`
- `first_year_fee_total`
- index `applications_pre_enrolment_user_idx`

No additive/alter migration is retained in this database migration set.

## Student identity and enrolment model

- `student_profiles`: one institution-level student/person profile.
- `admission_applicants`: applicant account and verification record.
- `applications`: individual application attempts.
- `student_enrolments`: one row per actual programme admission/enrolment.
  A student can therefore have multiple programme enrolments over time.
- PRN and enrolment numbers are stored on the relevant enrolment row, along
  with snapshots of the academic codes and identifier rule used at issuance.

The migration intentionally does not invent or seed official PRNs. Institution
identifier rules and official academic codes must be configured/verified before
issuing production identifiers.

## Seeder execution

`DatabaseSeeder` order:

1. `InstitutionSeeder`
2. `SubjectCategorySeeder`
3. `RoleSeeder`
4. `PermissionSeeder`
5. `AdmissionWorkflowPermissionSeeder`
6. `AcademicUnitSeeder`
7. `UserSeeder`
8. `AcademicSnapshotSeeder`
9. `AdmissionSeeder`
10. `AdmissionFormSeeder`
11. `StudentSeeder`
12. `FinanceSeeder`
13. `TimetableAttendanceSeeder`
14. `ExaminationSeeder`
15. `QuestionBankSeeder`
16. `PlatformSettingsSeeder`
17. `ExamDefaultsSeeder`
18. `AdmissionDemoApplicantsSeeder` (non-production only)

`StudentSeeder` now creates an idempotent demo `student_enrolments` row for
each seeded student profile. The demo enrolment number is clearly marked as
demo data; PRN remains null. Existing profile programme/session fields are
left intact for compatibility with current application code, while the new
table becomes the programme-admission history source for subsequent work.

`AdmissionDemoApplicantsSeeder` remains guarded against production execution.
