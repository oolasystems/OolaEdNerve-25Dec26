<?php

namespace App\BulkData;

use App\BulkData\Contracts\BulkDataDefinition;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use PhpOffice\PhpSpreadsheet\Cell\Coordinate;
use PhpOffice\PhpSpreadsheet\Cell\DataType;
use PhpOffice\PhpSpreadsheet\IOFactory;
use PhpOffice\PhpSpreadsheet\Spreadsheet;
use PhpOffice\PhpSpreadsheet\Writer\Xlsx;
use RuntimeException;
use Symfony\Component\HttpFoundation\BinaryFileResponse;
use Throwable;

class BulkDataFileService
{
    public const MAX_ROWS = 5000;
    public const MAX_FILE_KB = 10240;

    /**
     * Parse a CSV or XLSX import file and map its rows to the definition's columns.
     *
     * @return array{headers: array<int, string>, rows: array<int, array<string, mixed>>}
     */
    public function parse(UploadedFile $file, BulkDataDefinition $definition): array
    {
        $size = $file->getSize();

        if ($size !== false && $size !== null && $size > self::MAX_FILE_KB * 1024) {
            throw new RuntimeException('The uploaded file exceeds the 10 MB limit.');
        }

        $extension = strtolower($file->getClientOriginalExtension());

        if (!in_array($extension, ['csv', 'xlsx'], true)) {
            throw new RuntimeException('Only CSV and XLSX files are supported.');
        }

        $path = $file->getRealPath();

        if ($path === false || !is_file($path) || !is_readable($path)) {
            throw new RuntimeException('The uploaded file could not be read. Please upload it again.');
        }

        try {
            $identifiedType = IOFactory::identify($path);
        } catch (Throwable $exception) {
            throw new RuntimeException(
                'The uploaded file is not a valid CSV or XLSX file.',
                0,
                $exception
            );
        }

        $expectedType = $extension === 'csv' ? 'Csv' : 'Xlsx';

        if ($identifiedType !== $expectedType) {
            throw new RuntimeException(
                $extension === 'csv'
                    ? 'The file contents do not match the .csv extension.'
                    : 'The file contents do not match the .xlsx extension.'
            );
        }

        try {
            $reader = IOFactory::createReader($expectedType);
            $reader->setReadDataOnly(true);

            $spreadsheet = $reader->load($path);

            try {
                $raw = $spreadsheet->getSheet(0)->toArray(null, true, true, false);
            } finally {
                $spreadsheet->disconnectWorksheets();
            }
        } catch (Throwable $exception) {
            throw new RuntimeException(
                'The uploaded file could not be parsed. Please check the file and try again.',
                0,
                $exception
            );
        }

        if (count($raw) < 2) {
            throw new RuntimeException('The file must contain a header row and at least one data row.');
        }

        $expectedHeaders = array_keys($definition->columns());
        $headers = array_map(
            static fn ($value): string => trim((string) $value),
            $raw[0]
        );

        if (isset($headers[0])) {
            $headers[0] = preg_replace('/^\xEF\xBB\xBF/', '', $headers[0]) ?? $headers[0];
        }

        if (in_array('', $headers, true)) {
            throw new RuntimeException(
                'The header row contains an empty column name. Use the downloaded template without renaming or removing required headers.'
            );
        }

        $normalizedHeaders = array_map(
            static fn (string $header): string => mb_strtolower($header),
            $headers
        );

        if (count($normalizedHeaders) !== count(array_unique($normalizedHeaders))) {
            throw new RuntimeException(
                'The header row contains duplicate column names. Each column name must appear only once.'
            );
        }

        $missing = array_values(array_diff($expectedHeaders, $headers));
        $unknown = array_values(array_diff($headers, $expectedHeaders));

        if ($missing || $unknown) {
            $messages = [];

            if ($missing) {
                $messages[] = 'Missing columns: ' . implode(', ', $missing) . '.';
            }

            if ($unknown) {
                $messages[] = 'Unknown columns: ' . implode(', ', $unknown) . '.';
            }

            throw new RuntimeException(implode(' ', $messages));
        }

        $rows = [];

        foreach (array_slice($raw, 1) as $index => $values) {
            $row = [];

            foreach ($headers as $columnIndex => $header) {
                $row[$header] = $values[$columnIndex] ?? null;
            }

            $isEmpty = true;

            foreach ($row as $value) {
                if ($value !== null && trim((string) $value) !== '') {
                    $isEmpty = false;
                    break;
                }
            }

            if ($isEmpty) {
                continue;
            }

            if (count($rows) >= self::MAX_ROWS) {
                throw new RuntimeException('The file exceeds the maximum of 5,000 non-empty data rows.');
            }

            $row['_row_number'] = $index + 2;
            $rows[] = $row;
        }

        if ($rows === []) {
            throw new RuntimeException('The file does not contain any non-empty data rows.');
        }

        return [
            'headers' => $headers,
            'rows' => $rows,
        ];
    }

    /**
     * Generate the XLSX import template.
     */
    public function template(BulkDataDefinition $definition, User $user): BinaryFileResponse
    {
        $spreadsheet = new Spreadsheet();

        try {
            $sheet = $spreadsheet->getActiveSheet();
            $sheet->setTitle('Import Template');

            $columns = $definition->columns();
            $headers = array_keys($columns);

            foreach ($headers as $index => $header) {
                $column = Coordinate::stringFromColumnIndex($index + 1);
                $sheet->setCellValueExplicit($column . '1', (string) $header, DataType::TYPE_STRING);
                $sheet->getColumnDimension($column)->setAutoSize(true);
            }

            $exampleRow = $definition->exampleRow();

            foreach ($headers as $index => $header) {
                $cell = Coordinate::stringFromColumnIndex($index + 1) . '2';
                $value = $exampleRow[$header] ?? null;
                $sheet->setCellValueExplicit($cell, (string) ($value ?? ''), DataType::TYPE_STRING);
            }

            if ($headers !== []) {
                $lastColumn = Coordinate::stringFromColumnIndex(count($headers));
                $sheet->getStyle('A1:' . $lastColumn . '1')->getFont()->setBold(true);
            }

            $instructions = $spreadsheet->createSheet();
            $instructions->setTitle('Instructions');

            $instructionRows = [
                ['Column', 'Label', 'Required', 'Type', 'Description'],
            ];

            foreach ($columns as $key => $column) {
                $instructionRows[] = [
                    (string) $key,
                    (string) ($column['label'] ?? $key),
                    !empty($column['required']) ? 'Yes' : 'No',
                    (string) ($column['type'] ?? 'text'),
                    (string) ($column['description'] ?? ''),
                ];
            }

            $instructions->fromArray($instructionRows, null, 'A1');

            foreach (range('A', 'E') as $letter) {
                $instructions->getColumnDimension($letter)->setAutoSize(true);
            }

            $references = $definition->referenceData($user);

            if (is_array($references) || $references instanceof \Traversable) {
                if (count(is_array($references) ? $references : iterator_to_array($references)) > 0) {
                    $referenceSheet = $spreadsheet->createSheet();
                    $referenceSheet->setTitle('Reference Data');
                    $rowNumber = 1;

                    foreach ($references as $name => $values) {
                        $referenceSheet->setCellValueExplicit(
                            'A' . $rowNumber,
                            (string) $name,
                            DataType::TYPE_STRING
                        );
                        $rowNumber++;

                        if ($values === null) {
                            $rowNumber++;
                            continue;
                        }

                        if (!is_iterable($values)) {
                            $values = [$values];
                        }

                        foreach ($values as $value) {
                            if (is_array($value) || is_object($value)) {
                                $value = json_encode($value, JSON_PARTIAL_OUTPUT_ON_ERROR) ?: '';
                            }

                            $referenceSheet->setCellValueExplicit(
                                'A' . $rowNumber,
                                is_scalar($value) ? (string) $value : '',
                                DataType::TYPE_STRING
                            );
                            $rowNumber++;
                        }

                        $rowNumber++;
                    }

                    $referenceSheet->getColumnDimension('A')->setAutoSize(true);
                }
            } elseif ($references !== null && $references !== '') {
                $referenceSheet = $spreadsheet->createSheet();
                $referenceSheet->setTitle('Reference Data');
                $referenceSheet->setCellValueExplicit('A1', (string) $references, DataType::TYPE_STRING);
                $referenceSheet->getColumnDimension('A')->setAutoSize(true);
            }

            return $this->streamWorkbook(
                $spreadsheet,
                $definition->key() . '_template.xlsx'
            );
        } catch (Throwable $exception) {
            $spreadsheet->disconnectWorksheets();
            throw $exception;
        }
    }

    /**
     * Generate an XLSX export of the definition's records.
     */
    public function export(BulkDataDefinition $definition, User $user): BinaryFileResponse
    {
        $spreadsheet = new Spreadsheet();

        try {
            $sheet = $spreadsheet->getActiveSheet();
            $sheet->setTitle('Export');

            $columns = $definition->columns();
            $headers = array_keys($columns);

            foreach ($headers as $index => $header) {
                $cell = Coordinate::stringFromColumnIndex($index + 1) . '1';
                $sheet->setCellValueExplicit($cell, (string) $header, DataType::TYPE_STRING);
            }

            $query = $definition->exportQuery($user);

            foreach ($query->lazyById(500) as $record) {
                $exportRow = $definition->exportRow($record);
                $targetRow = $sheet->getHighestRow() + 1;

                foreach ($headers as $index => $header) {
                    $value = $exportRow[$header] ?? null;
                    $cell = Coordinate::stringFromColumnIndex($index + 1) . $targetRow;

                    if (is_numeric($value) && !is_string($value)) {
                        $sheet->setCellValue($cell, $value);
                    } else {
                        $sheet->setCellValueExplicit(
                            $cell,
                            (string) ($value ?? ''),
                            DataType::TYPE_STRING
                        );
                    }
                }
            }

            if ($headers !== []) {
                $lastColumn = Coordinate::stringFromColumnIndex(count($headers));
                $sheet->getStyle('A1:' . $lastColumn . '1')->getFont()->setBold(true);

                for ($index = 1; $index <= count($headers); $index++) {
                    $sheet->getColumnDimension(
                        Coordinate::stringFromColumnIndex($index)
                    )->setAutoSize(true);
                }
            }

            return $this->streamWorkbook(
                $spreadsheet,
                $definition->key() . '_export_' . now()->format('Ymd_His') . '.xlsx'
            );
        } catch (Throwable $exception) {
            $spreadsheet->disconnectWorksheets();
            throw $exception;
        }
    }

    /**
     * Write the workbook to a temporary file and return a binary download response.
     */
    private function streamWorkbook(Spreadsheet $spreadsheet, string $filename): BinaryFileResponse
    {
        $temporaryPath = tempnam(sys_get_temp_dir(), 'ednerve_bulk_');

        if ($temporaryPath === false) {
            $spreadsheet->disconnectWorksheets();
            throw new RuntimeException('Unable to create a temporary file for the Excel workbook.');
        }

        try {
            $writer = new Xlsx($spreadsheet);
            $writer->save($temporaryPath);

            clearstatcache(true, $temporaryPath);

            if (!is_file($temporaryPath) || filesize($temporaryPath) === 0) {
                throw new RuntimeException('The Excel workbook was generated as an empty file.');
            }

            if (IOFactory::identify($temporaryPath) !== 'Xlsx') {
                throw new RuntimeException('The generated file is not a valid XLSX workbook.');
            }
        } catch (Throwable $exception) {
            if (is_file($temporaryPath)) {
                @unlink($temporaryPath);
            }

            throw new RuntimeException(
                'Unable to generate a valid Excel workbook. Check the PhpSpreadsheet installation and server logs.',
                0,
                $exception
            );
        } finally {
            $spreadsheet->disconnectWorksheets();
        }

        try {
            return response()->download(
                $temporaryPath,
                $filename,
                [
                    'Content-Type' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
                    'Cache-Control' => 'no-store, no-cache, must-revalidate',
                    'X-Content-Type-Options' => 'nosniff',
                ]
            )->deleteFileAfterSend(true);
        } catch (Throwable $exception) {
            if (is_file($temporaryPath)) {
                @unlink($temporaryPath);
            }

            throw $exception;
        }
    }
}
