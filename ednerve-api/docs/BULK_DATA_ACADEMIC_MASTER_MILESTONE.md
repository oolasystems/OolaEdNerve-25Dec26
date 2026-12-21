# Bulk Data Management — Academic Master Data Milestone

**Implementation baseline:** API archive `api(20261209-072330.zip)` and web source archive `src(20261209-072238.zip)` supplied on 9 December 2026.

## Included resources

| Resource key | Academic master | Parent/reference columns |
|---|---|---|
| `faculties` | Faculties | — |
| `schools` | Schools | `faculty_code` (optional) |
| `academic_units` | Departments / academic units | `faculty_code`, `school_code` (optional) |
| `programmes` | Programmes | `academic_unit_code` (optional) |
| `subjects` | Subjects | `academic_unit_code`, `subject_category_code` (optional) |
| `programme_course_structures` | Programme-to-subject curriculum mappings | `programme_code`, `subject_code` |

All references resolve by institution-scoped business codes. Database IDs are not required in import files. Reference worksheets list currently available codes for the selected institution.

## Workflow

1. Download a CSV or XLSX template.
2. Populate rows using the exact column headers and institution reference codes.
3. Upload the file; the API validates its structure, field values, related records, existing database duplicates, and duplicates within the file.
4. Review the row-level preview and validation errors.
5. Explicitly confirm. Only valid rows are inserted; invalid rows are skipped and remain visible in the import result.
6. Review recent import history and status.

Imports are insert-only; existing records are never silently updated. Each inserted academic record generates an `academic.bulk_data.imported` audit event. Import-level metadata and row errors are retained in `bulk_data_imports`.

## Safeguards

- Institution scoping is applied to every export query and reference lookup.
- Cross-institution parent/child references are rejected.
- Programme course structure imports enforce the programme semester duration, allowed entry/requirement types, numeric ranges, and existing curriculum mapping uniqueness.
- Maximum upload size: 10 MB. Maximum non-empty rows: 5,000.
- XLSX export writes string values as explicit text cells to avoid interpreting imported content as formulas.
- Preview is not a domain write. Confirmation is restricted to the same institution and user who created the preview, and an import cannot be confirmed twice.

## Frontend surfaces

The shared `BulkDataPanel` is included in:

- Institution → Academic Hierarchy (resource follows Faculties / Schools / Departments tab)
- Academic → Subject Master
- Academic → Programmes
- Academic → Programme Course Structure

## Permissions

The permission catalogue includes `bulk_data.view`, `bulk_data.export`, and `bulk_data.import`. Institution Administrators receive all three by default. Template/export operations require `bulk_data.export`; preview and confirmation require `bulk_data.import`; resource catalogue and history require `bulk_data.view`.

## Apply and verify

1. Overlay the API patch and web `src` patch on the current working tree.
2. Keep the locally updated `composer.lock` from the successful PhpSpreadsheet dependency update; this delivery intentionally does not replace it.
3. Confirm `phpoffice/phpspreadsheet` is installed (`composer show phpoffice/phpspreadsheet`).
4. Run `php artisan migrate` (non-destructive; creates the bulk import history table if it has not already been migrated).
5. Run `php artisan db:seed --class=PermissionSeeder` to sync the new permission catalogue and default grants.
6. Run `php artisan test --filter=BulkDataManagementTest`, then the complete backend suite.
7. From the web project root, run the frontend lint and production build.
8. Exercise one small CSV and one XLSX import per resource in a non-production institution; test invalid codes, duplicate codes, and a cross-institution reference before using production data.

## Validation status of this delivery

- PHP syntax checks: passed for all changed/new PHP files.
- TypeScript/TSX transpilation syntax checks: passed for all changed/new TSX files.
- PHPUnit: not executed in the artifact-building environment because Composer/vendor dependencies are not present there.
- Full frontend lint/build: not executed in the artifact-building environment because the web package manifest and installed dependencies were not part of the supplied `src/` archive.
- Production database or live tenant data: not accessed or modified.
