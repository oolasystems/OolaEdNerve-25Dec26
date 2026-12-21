# OolaEdNerve Bulk Data Framework

## Status

This is the reusable backend foundation. It intentionally does not register Academic, Admission, Finance or other entity adapters yet. Those adapters will be added in the next milestone after the shared engine is reviewed. Until an adapter is registered, the resource catalogue is empty and resource-specific endpoints return 404.

## Dependency

`phpoffice/phpspreadsheet` is added to `composer.json` as `^5.4`. Run the following from `ednerve-api` to resolve the lock file and install it:

```bash
composer update phpoffice/phpspreadsheet --with-dependencies
```

The deployment build must install from the updated `composer.lock` after this command. Check that the PHP extensions required by PhpSpreadsheet (notably `ext-zip`, `ext-xml`, `ext-xmlreader`, `ext-xmlwriter`, and `ext-mbstring`) are enabled on the target host.

## API contract

All routes are authenticated institution routes and pass through the existing institution permission middleware:

- `GET /api/bulk-data/resources` — registered resources.
- `GET /api/bulk-data/{resource}/template?format=xlsx|csv` — blank template.
- `GET /api/bulk-data/{resource}/export?format=xlsx|csv` — current institution records.
- `POST /api/bulk-data/{resource}/preview` — multipart upload using field `file`; validates and persists a preview.
- `POST /api/bulk-data/imports/{id}/confirm` — confirms a previewed import.
- `GET /api/bulk-data/imports` — institution import history.
- `GET /api/bulk-data/imports/{id}` — import detail and row errors.

Limits in this initial foundation: CSV/XLSX only, 10 MB maximum file size, 5,000 non-empty rows, first worksheet is the data sheet. XLSX templates contain an Instructions sheet and optional Reference Data sheet.

## Registering an entity adapter

Implement `App\BulkData\Contracts\BulkDataDefinition`. The adapter must provide a stable resource key, labels/columns, example row, reference data, row validation, an institution-scoped export query, an insert-only import operation, and a row identity. Register adapters in `AppServiceProvider::boot()` (or a dedicated module provider) through the singleton registry, for example:

```php
app(\App\BulkData\BulkDataRegistry::class)->register(
    new \App\BulkData\Definitions\Academic\ProgrammeBulkDataDefinition()
);
```

Definitions are explicitly whitelisted; clients cannot choose model classes or arbitrary database tables. `AbstractInstitutionBulkDataDefinition` is available for Eloquent models with an `institution_id` column, but each adapter remains responsible for tenant-safe validation and writes.

## Import behaviour

Preview stores normalized rows, row numbers, validation messages and summary counts in `bulk_data_imports`. No domain records are written during preview. Confirmation only accepts a preview belonging to the same authenticated user and institution, locks the import row to prevent duplicate confirmation, and invokes each definition's insert-only `importRow()` in its own transaction. Existing records are never automatically updated. Failed row messages are intentionally generic to avoid exposing SQL or sensitive implementation details; full exceptions are reported to the server log.

## Permissions

Three permissions are added to the permission catalogue and institution administrator grants:

- `bulk_data.view`
- `bulk_data.export`
- `bulk_data.import`

Run the existing PermissionSeeder as part of the normal permission-catalogue seeding process before granting these capabilities to other institutional roles.

## Next milestone

Add Academic adapters in dependency order: faculties, schools, departments/academic units, programmes, subjects, programme-subject structures, subject components and prerequisites. Add filtered export support and module-specific update modes only after insert-only imports are proven.


## Academic Master adapters (December 2026)

The first registered resources are `faculties`, `schools`, `academic_units`, `programmes`, `subjects`, and `programme_course_structures`. Related records are referenced by institution-scoped codes (not database IDs). Imports are insert-only, resolve references within the authenticated institution, validate the existing programme duration and curriculum uniqueness rules, and write an `academic.bulk_data.imported` audit event for each inserted record.

The React `BulkDataPanel` is shared by the Academic Hierarchy, Subject Master, Programmes, and Programme Course Structure pages. It provides CSV/XLSX templates and exports, validation preview, explicit import confirmation, and recent import history.


## Independent curriculum groups and semester mappings (10 December 2026)

`programme_subjects.curriculum_code` is the stable identifier for an independently maintained curriculum pattern/group. The bulk-import column remains named `curriculum_code` for API and file compatibility; its template label is **Curriculum Group Code**. Examples include `GROUP_A`, `GROUP_B`, `2026_PATTERN_A`, or `DEFAULT`.

A programme may therefore map the same institution-wide Subject Master record into more than one curriculum group and assign it a different semester in each group. The database uniqueness key already includes `curriculum_code`, so no schema migration is required for this capability. The same subject may appear once per `(institution, programme, subject, entry_type, curriculum_code)` combination; a duplicate within the same group is rejected even if the duplicate row specifies another semester.

Import guidance:
- Create Subject Master records once and reuse their `subject_code` in every group.
- Set `curriculum_code` on every course-structure row; omitted values resolve to `DEFAULT`.
- Use a distinct group code only for a genuinely distinct curriculum pattern.
- Semester is validated against the programme's configured duration independently for every row.
- No automatic semester swapping or assumptions about group patterns are applied.
- Group identifiers are normalized to uppercase and limited to letters, numbers, dots, underscores and hyphens.

The JSPM B.Tech First Year Group A and Group B course-structure PDFs supplied on 10 December 2026 are suitable validation scenarios. Their semester allocations differ in multiple places; they should be imported as separate group codes, not transformed using a blanket opposite-semester rule.
