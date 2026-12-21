<?php

namespace App\Http\Controllers\Api;

use App\BulkData\BulkDataFileService;
use App\BulkData\BulkDataRegistry;
use App\BulkData\Contracts\BulkDataDefinition;
use App\Models\BulkDataImport;
use App\Models\User;
use App\Services\AuditService;
use Illuminate\Database\QueryException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use RuntimeException;
use Throwable;

class BulkDataController
{
    public function __construct(
        private readonly BulkDataRegistry $registry,
        private readonly BulkDataFileService $files,
        private readonly AuditService $audit,
    ) {}

    public function resources(): JsonResponse
    {
        return response()->json(['data' => $this->registry->all()]);
    }

    public function template(Request $request, string $resource)
    {
        $definition = $this->registry->get($resource);
        $format = strtolower((string) $request->query('format', 'xlsx'));
        if ($format === 'csv') {
            return $this->csvTemplate($definition);
        }
        if ($format === 'pdf') {
            return $this->pdfTemplate($definition);
        }
        if ($format !== 'xlsx') {
            throw ValidationException::withMessages(['format' => 'Format must be pdf, csv or xlsx.']);
        }
        return $this->files->template($definition, $request->user());
    }

    public function export(Request $request, string $resource)
    {
        $definition = $this->registry->get($resource);
        $format = strtolower((string) $request->query('format', 'xlsx'));
        if ($format === 'csv') {
            return $this->csvExport($definition, $request->user());
        }
        if ($format === 'pdf') {
            return $this->pdfExport($definition, $request->user());
        }
        if ($format !== 'xlsx') {
            throw ValidationException::withMessages(['format' => 'Format must be pdf, csv or xlsx.']);
        }
        return $this->files->export($definition, $request->user());
    }

    public function preview(Request $request, string $resource): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();
        if (!$user || !$user->isInstitutionUser() || !$user->institution_id) {
            return response()->json(['message' => 'An institution user account is required.'], 403);
        }
        $definition = $this->registry->get($resource);
        $request->validate([
            'file' => ['required', 'file', 'max:10240'],
            'programme_ids' => ['sometimes', 'array', 'max:100'],
            'programme_ids.*' => ['integer', 'distinct'],
        ]);

        try {
            $parsed = $this->files->parse($request->file('file'), $definition);
        } catch (Throwable $exception) {
            $message = $exception instanceof RuntimeException
                ? $exception->getMessage()
                : 'The uploaded file could not be read. Please use the downloaded CSV or XLSX template.';
            throw ValidationException::withMessages(['file' => $message]);
        }

        // For course-structure files, selected target programmes are an optional
        // convenience: rows with no programme_code are expanded for each selected
        // institution-owned programme. Explicit programme_code values remain intact.
        if ($resource === 'programme_course_structures' && $request->filled('programme_ids')) {
            $programmeIds = array_values(array_unique(array_map('intval', $request->input('programme_ids', []))));
            $programmes = \App\Models\Programme::query()
                ->where('institution_id', $user->institution_id)
                ->whereIn('id', $programmeIds)
                ->get(['id', 'code']);
            if ($programmes->count() !== count($programmeIds)) {
                throw ValidationException::withMessages(['programme_ids' => 'One or more selected programmes do not belong to this institution.']);
            }
            $expanded = [];
            foreach ($parsed['rows'] as $sourceRow) {
                $programmeCode = trim((string) ($sourceRow['programme_code'] ?? ''));
                if ($programmeCode !== '') {
                    $expanded[] = $sourceRow;
                    continue;
                }
                foreach ($programmes as $programme) {
                    $copy = $sourceRow;
                    $copy['programme_code'] = $programme->code;
                    $expanded[] = $copy;
                }
            }
            if (count($expanded) > 5000) {
                throw ValidationException::withMessages(['file' => 'Selecting multiple programmes expands this file beyond the 5,000-row import limit. Split the file or select fewer programmes.']);
            }
            $parsed['rows'] = $expanded;
        }

        $seen = [];
        $valid = 0;
        $invalid = 0;
        $errors = [];
        $previewRows = [];
        foreach ($parsed['rows'] as $row) {
            $rowNumber = (int) $row['_row_number'];
            unset($row['_row_number']);
            $rowErrors = $definition->validateRow($row, $user);
            $identity = $definition->rowIdentity($row);
            if ($identity !== null) {
                $identityKey = mb_strtolower(trim($identity));
                if (isset($seen[$identityKey])) {
                    $rowErrors[] = 'Duplicate row in uploaded file (same record key as row ' . $seen[$identityKey] . ').';
                } else {
                    $seen[$identityKey] = $rowNumber;
                }
            }
            if ($rowErrors) {
                $invalid++;
                $errors[] = ['row' => $rowNumber, 'messages' => array_values(array_unique($rowErrors))];
            } else {
                $valid++;
            }
            $previewRows[] = ['row' => $rowNumber, 'data' => $row, 'valid' => !$rowErrors, 'errors' => $rowErrors];
        }

        $import = BulkDataImport::create([
            'institution_id' => $user->institution_id,
            'user_id' => $user->id,
            'resource_key' => $resource,
            'original_filename' => mb_substr($request->file('file')->getClientOriginalName(), 0, 255),
            'status' => 'previewed',
            'total_rows' => count($previewRows),
            'valid_rows' => $valid,
            'invalid_rows' => $invalid,
            'preview_data' => $previewRows,
            'row_errors' => $errors,
        ]);

        return response()->json([
            'message' => 'File validated. Review the preview before confirming the import.',
            'data' => [
                'import_id' => $import->id,
                'resource' => $definition->label(),
                'filename' => $import->original_filename,
                'total_rows' => $import->total_rows,
                'valid_rows' => $valid,
                'invalid_rows' => $invalid,
                'rows' => $previewRows,
                'errors' => $errors,
                'has_more_preview_rows' => count($previewRows) > 100,
            ],
        ]);
    }

    /**
     * Persist administrator-edited preview rows and re-run all server-side
     * validation. Client-provided valid/errors flags are deliberately ignored.
     */
    public function updatePreview(Request $request, int $importId): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();
        $validated = $request->validate([
            'rows' => ['required', 'array', 'min:1', 'max:5000'],
            'rows.*.row' => ['required', 'integer', 'min:1'],
            'rows.*.data' => ['required', 'array'],
        ]);

        $import = BulkDataImport::query()
            ->where('institution_id', $user->institution_id)
            ->where('user_id', $user->id)
            ->where('status', 'previewed')
            ->findOrFail($importId);

        $definition = $this->registry->get($import->resource_key);
        $seen = [];
        $previewRows = [];
        $errors = [];
        $valid = 0;
        $invalid = 0;

        foreach ($validated['rows'] as $submittedRow) {
            $rowNumber = (int) $submittedRow['row'];
            $data = $submittedRow['data'];
            $rowErrors = $definition->validateRow($data, $user);
            $identity = $definition->rowIdentity($data);
            if ($identity !== null) {
                $identityKey = mb_strtolower(trim($identity));
                if (isset($seen[$identityKey])) {
                    $rowErrors[] = 'Duplicate row in uploaded file (same record key as row ' . $seen[$identityKey] . ').';
                } else {
                    $seen[$identityKey] = $rowNumber;
                }
            }

            $rowErrors = array_values(array_unique($rowErrors));
            if ($rowErrors) {
                $invalid++;
                $errors[] = ['row' => $rowNumber, 'messages' => $rowErrors];
            } else {
                $valid++;
            }
            $previewRows[] = [
                'row' => $rowNumber,
                'data' => $data,
                'valid' => !$rowErrors,
                'errors' => $rowErrors,
            ];
        }

        $import->update([
            'total_rows' => count($previewRows),
            'valid_rows' => $valid,
            'invalid_rows' => $invalid,
            'preview_data' => $previewRows,
            'row_errors' => $errors,
        ]);

        return response()->json([
            'message' => 'Edited preview saved and revalidated.',
            'data' => [
                'import_id' => $import->id,
                'filename' => $import->original_filename,
                'total_rows' => count($previewRows),
                'valid_rows' => $valid,
                'invalid_rows' => $invalid,
                'rows' => $previewRows,
                'errors' => $errors,
                'has_more_preview_rows' => count($previewRows) > 100,
            ],
        ]);
    }

    public function commit(Request $request, int $importId): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();
        $import = DB::transaction(function () use ($user, $importId) {
            $locked = BulkDataImport::query()
                ->where('institution_id', $user->institution_id)
                ->where('user_id', $user->id)
                ->lockForUpdate()
                ->findOrFail($importId);

            if ($locked->status !== 'previewed') {
                return null;
            }
            if (!$locked->valid_rows) {
                return false;
            }

            $locked->update(['status' => 'processing', 'started_at' => now()]);
            return $locked;
        });

        if ($import === null) {
            return response()->json(['message' => 'This import is already processing or is no longer available for confirmation.'], 409);
        }
        if ($import === false) {
            return response()->json(['message' => 'There are no valid rows to import. Correct the file and upload it again.'], 422);
        }

        $definition = $this->registry->get($import->resource_key);
        $imported = 0;
        $failed = 0;
        $errors = $import->row_errors ?? [];

        foreach ($import->preview_data ?? [] as $previewRow) {
            if (empty($previewRow['valid'])) {
                continue;
            }

            try {
                DB::transaction(function () use (
                    $definition,
                    $previewRow,
                    $user,
                    $request,
                    $import
                ) {
                    $record = $definition->importRow($previewRow['data'], $user);

                    if ($record) {
                        $module = str_starts_with($import->resource_key, 'admission_')
                            ? 'admissions'
                            : 'academic';

                        $this->audit->record(
                            $request,
                            event: $module . '.bulk_data.imported',
                            module: $module,
                            subject: $record,
                            newValues: $record->toArray(),
                            institutionId: $user->institution_id
                        );
                    }
                });

                $imported++;
            } catch (Throwable $exception) {
                $failed++;
                $errors[] = [
                    'row' => $previewRow['row'] ?? null,
                    'messages' => [$this->safeImportError($exception)],
                ];
                report($exception);
            }
        }

        $status = $failed === 0 && $import->invalid_rows === 0
            ? 'completed'
            : ($imported > 0 ? 'completed_with_errors' : 'failed');

        $import->update([
            'status' => $status,
            'imported_rows' => $imported,
            'failed_rows' => $failed,
            'row_errors' => $errors,
            'preview_data' => null,
            'completed_at' => now(),
        ]);

        return response()->json([
            'message' => 'Import processing finished.',
            'data' => [
                'import_id' => $import->id,
                'status' => $status,
                'total_rows' => $import->total_rows,
                'imported_rows' => $imported,
                'invalid_rows' => $import->invalid_rows,
                'failed_rows' => $failed,
                'errors' => $errors,
            ],
        ]);
    }

    public function history(Request $request): JsonResponse
    {
        $user = $request->user();
        $query = BulkDataImport::query()
            ->with('user:id,name')
            ->where('institution_id', $user->institution_id)
            ->latest();
        if ($request->filled('resource')) $query->where('resource_key', $request->string('resource'));
        return response()->json($query->paginate(min(max((int) $request->query('per_page', 20), 1), 100)));
    }

    public function showImport(Request $request, int $importId): JsonResponse
    {
        $user = $request->user();
        $import = BulkDataImport::query()
            ->with('user:id,name')
            ->where('institution_id', $user->institution_id)
            ->findOrFail($importId);
        return response()->json(['data' => $import]);
    }

    /**
     * PDF template with the same fields and example row as the CSV/XLSX template.
     * Kept dependency-free so shared-hosting deployments do not need a new renderer.
     */
    private function pdfTemplate(BulkDataDefinition $definition)
    {
        $columns = $definition->columns();
        $example = $definition->exampleRow();
        $lines = [
            'Use this document as a printable data-entry template.',
            'For electronic imports, fill the matching Excel or CSV template.',
            'Required fields are marked with an asterisk.',
            '',
            'FIELD REFERENCE',
        ];
        foreach ($columns as $key => $meta) {
            $label = (string) ($meta['label'] ?? str_replace('_', ' ', $key));
            $required = !empty($meta['required']) ? ' *' : '';
            $description = trim((string) ($meta['description'] ?? ''));
            $lines[] = $label . $required . ' [' . $key . ']' . ($description !== '' ? ' - ' . $description : '');
        }
        $lines[] = '';
        $lines[] = 'EXAMPLE ROW';
        foreach ($columns as $key => $meta) {
            $lines[] = (string) ($meta['label'] ?? $key) . ': ' . (string) ($example[$key] ?? '');
        }
        return $this->renderSimplePdf(
            strtoupper($definition->label()) . ' - DATA TEMPLATE',
            $lines,
            $definition->key() . '_template.pdf'
        );
    }

    private function pdfExport(BulkDataDefinition $definition, User $user)
    {
        $headers = array_keys($definition->columns());
        $lines = [
            'Institution data export generated ' . now()->format('Y-m-d H:i:s'),
            'Resource: ' . $definition->label(),
            '',
        ];
        $query = $definition->exportQuery($user);
        $keyName = $query->getModel()->getQualifiedKeyName();
        $count = 0;
        foreach ($query->lazyById(250, $keyName) as $record) {
            $row = $definition->exportRow($record);
            $count++;
            $lines[] = 'Record ' . $count;
            foreach ($headers as $header) {
                $value = $row[$header] ?? '';
                if ($value instanceof \DateTimeInterface) $value = $value->format('Y-m-d H:i:s');
                if (!is_scalar($value) && $value !== null) $value = '';
                $lines[] = $header . ': ' . (string) ($value ?? '');
            }
            $lines[] = str_repeat('-', 72);
        }
        if ($count === 0) $lines[] = 'No records found.';
        array_unshift($lines, 'Total records: ' . $count, '');
        return $this->renderSimplePdf(
            strtoupper($definition->label()) . ' - DATA EXPORT',
            $lines,
            $definition->key() . '_export_' . now()->format('Ymd_His') . '.pdf'
        );
    }

    /**
     * Small dependency-free PDF text renderer. It paginates long templates/exports
     * and transliterates unsupported glyphs for the built-in Helvetica font.
     */
    private function renderSimplePdf(string $title, array $lines, string $filename)
    {
        $allLines = [$title, str_repeat('=', min(90, max(20, strlen($title)))), ...$lines];
        $wrapped = [];
        foreach ($allLines as $line) {
            $line = (string) $line;
            $line = function_exists('iconv')
                ? (iconv('UTF-8', 'ASCII//TRANSLIT//IGNORE', $line) ?: '')
                : preg_replace('/[^\\x20-\\x7E]/', '?', $line);
            foreach (explode("\n", wordwrap($line, 105, "\n", true)) as $part) $wrapped[] = $part;
        }
        $pages = array_chunk($wrapped, 48);
        if (!$pages) $pages = [['']];
        $objects = [];
        $pageObjectIds = [];
        $fontId = 3 + (count($pages) * 2);
        $objects[1] = '<< /Type /Catalog /Pages 2 0 R >>';
        $kids = [];
        foreach ($pages as $index => $pageLines) {
            $pageId = 3 + ($index * 2);
            $contentId = $pageId + 1;
            $pageObjectIds[] = $pageId;
            $kids[] = $pageId . ' 0 R';
            $stream = "BT\n/F1 9 Tf\n42 800 Td\n";
            foreach ($pageLines as $lineIndex => $line) {
                if ($lineIndex > 0) $stream .= "0 -15 Td\n";
                $escaped = str_replace(['\\\\', '(', ')'], ['\\\\\\\\', '\\\\(', '\\\\)'], $line);
                $stream .= '(' . $escaped . ") Tj\n";
            }
            $stream .= "ET";
            $objects[$pageId] = '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 ' . $fontId . ' 0 R >> >> /Contents ' . $contentId . ' 0 R >>';
            $objects[$contentId] = '<< /Length ' . strlen($stream) . " >>\nstream\n" . $stream . "\nendstream";
        }
        $objects[2] = '<< /Type /Pages /Kids [' . implode(' ', $kids) . '] /Count ' . count($pages) . ' >>';
        $objects[$fontId] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>';
        ksort($objects);
        $pdf = "%PDF-1.4\n";
        $offsets = [0];
        foreach ($objects as $id => $object) {
            $offsets[$id] = strlen($pdf);
            $pdf .= $id . " 0 obj\n" . $object . "\nendobj\n";
        }
        $xref = strlen($pdf);
        $maxId = max(array_keys($objects));
        $pdf .= "xref\n0 " . ($maxId + 1) . "\n0000000000 65535 f \n";
        for ($id = 1; $id <= $maxId; $id++) {
            $pdf .= isset($offsets[$id])
                ? sprintf("%010d 00000 n \n", $offsets[$id])
                : "0000000000 00000 f \n";
        }
        $pdf .= "trailer\n<< /Size " . ($maxId + 1) . " /Root 1 0 R >>\nstartxref\n" . $xref . "\n%%EOF";
        return response($pdf, 200, [
            'Content-Type' => 'application/pdf',
            'Content-Disposition' => 'attachment; filename="' . $filename . '"',
            'Content-Length' => (string) strlen($pdf),
        ]);
    }

    private function csvTemplate(BulkDataDefinition $definition)
    {
        $headers = array_keys($definition->columns());
        $example = $definition->exampleRow();
        return response()->streamDownload(function () use ($headers, $example) {
            $output = fopen('php://output', 'w');
            fputcsv($output, $headers);
            fputcsv($output, array_map(fn($key) => $this->safeCsvValue($example[$key] ?? ''), $headers));
            fclose($output);
        }, $definition->key() . '_template.csv', ['Content-Type' => 'text/csv; charset=UTF-8']);
    }

    private function csvExport(BulkDataDefinition $definition, User $user)
    {
        $headers = array_keys($definition->columns());
        $query = $definition->exportQuery($user);
        $keyName = $query->getModel()->getQualifiedKeyName();

        return response()->streamDownload(function () use (
            $query,
            $headers,
            $keyName,
            $definition
        ) {
            $output = fopen('php://output', 'w');

            fputcsv($output, $headers);

            foreach ($query->lazyById(500, $keyName) as $record) {
                $exportRow = $definition->exportRow($record);

                fputcsv(
                    $output,
                    array_map(
                        fn($key) => $this->safeCsvValue($exportRow[$key] ?? null),
                        $headers
                    )
                );
            }

            fclose($output);
        }, $definition->key() . '_export_' . now()->format('Ymd_His') . '.csv', [
            'Content-Type' => 'text/csv; charset=UTF-8',
        ]);
    }

    private function safeCsvValue(mixed $value): string
    {
        if ($value instanceof \DateTimeInterface) {
            $value = $value->format('Y-m-d H:i:s');
        }
        $value = is_scalar($value) ? (string) $value : '';
        return preg_match('/^[\s]*[=+@\-]/u', $value) ? "'" . $value : $value;
    }

    private function safeImportError(Throwable $exception): string
    {
        if ($exception instanceof ValidationException) return 'The row failed business validation.';
        if ($exception instanceof QueryException) return 'The row conflicts with existing data or a related record.';
        return 'The row could not be imported. Check its values and references.';
    }
}
