<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use RuntimeException;
use Symfony\Component\Process\Exception\ProcessStartFailedException;
use Symfony\Component\Process\Exception\ProcessTimedOutException;
use Symfony\Component\Process\Process;

class ApplicantDocumentExtractionService
{
    /**
     * Extract suggestions from an applicant document through the configured NVIDIA
     * OpenAI-compatible chat-completions endpoint. Extracted values are never trusted
     * until the applicant reviews and saves them.
     */
    public function extract(string $disk, string $path, string $mimeType, string $documentType): array
    {
        $apiKey = (string) config('services.nvidia.api_key');
        if ($apiKey === '') {
            throw new RuntimeException('Document extraction is not configured. Set NVIDIA_API_KEY.');
        }

        $contents = Storage::disk($disk)->get($path);
        if ($contents === null || $contents === '') {
            throw new RuntimeException('The uploaded document could not be read.');
        }

        $prompt = $this->instructions($documentType);
        if ($mimeType === 'application/pdf') {
            $documentText = $this->extractPdfText($contents);
            if ($documentText !== null) {
                $content = [
                    ['type' => 'text', 'text' => $prompt . "\n\nDOCUMENT TEXT:\n" . mb_substr($documentText, 0, 50000)],
                ];
            } else {
                // Scanned PDFs have no text layer. Render their pages and send them
                // to the configured NVIDIA vision model instead of abandoning extraction.
                $content = array_merge(
                    [['type' => 'text', 'text' => $prompt . "\n\nRead the attached PDF page images in page order."]],
                    $this->renderPdfPagesAsImages($contents)
                );
            }
        } elseif (str_starts_with($mimeType, 'image/')) {
            $dataUrl = 'data:' . $mimeType . ';base64,' . base64_encode($contents);
            $content = [
                ['type' => 'text', 'text' => $prompt],
                ['type' => 'image_url', 'image_url' => ['url' => $dataUrl, 'detail' => 'high']],
            ];
        } else {
            throw new RuntimeException('AI extraction supports PDF and image documents only. Please enter the details manually.');
        }

        $baseUrl = rtrim((string) config('services.nvidia.base_url'), '/');
        $endpoint = str_ends_with($baseUrl, '/chat/completions')
            ? $baseUrl
            : $baseUrl . '/chat/completions';

        $response = Http::withToken($apiKey)
            ->acceptJson()
            ->timeout((int) config('services.nvidia.document_extraction_timeout', 120))
            ->post($endpoint, [
                'model' => config('services.nvidia.document_extraction_model'),
                'temperature' => 0.1,
                'max_tokens' => 3000,
                'stream' => false,
                'messages' => [[
                    'role' => 'user',
                    'content' => $content,
                ]],
            ]);

        if (!$response->successful()) {
            report(new RuntimeException('NVIDIA document extraction request failed: HTTP ' . $response->status()));
            throw new RuntimeException('NVIDIA AI document extraction failed. Please retry or enter the details manually.');
        }

        $output = $response->json('choices.0.message.content');
        if (is_array($output)) {
            $output = collect($output)
                ->filter(fn ($item) => ($item['type'] ?? null) === 'text')
                ->pluck('text')
                ->implode("\n");
        }

        if (!is_string($output) || trim($output) === '') {
            throw new RuntimeException('NVIDIA AI could not read this document. Please enter the details manually.');
        }

        $decoded = json_decode($this->extractJson($output), true);
        if (!is_array($decoded)) {
            throw new RuntimeException('NVIDIA AI returned an unreadable result. Please retry or enter the details manually.');
        }

        return $this->normalise($decoded, $documentType);
    }

    /**
     * Returns extracted text, or null when the PDF is image-only and needs OCR/vision.
     */
    private function extractPdfText(string $contents): ?string
    {
        $temporaryPath = tempnam(sys_get_temp_dir(), 'ednerve-admission-');
        if ($temporaryPath === false) {
            throw new RuntimeException('Unable to prepare the PDF for extraction.');
        }

        try {
            file_put_contents($temporaryPath, $contents);
            try {
                $process = new Process(['pdftotext', '-layout', $temporaryPath, '-']);
                $process->setTimeout(30);
                $process->run();

                if ($process->isSuccessful() && trim($process->getOutput()) !== '') {
                    return $process->getOutput();
                }
            } catch (\Symfony\Component\Process\Exception\ProcessStartFailedException|\Symfony\Component\Process\Exception\ProcessFailedException $exception) {
                // Poppler text extraction is optional; use page rendering below.
            }

            return null;
        } finally {
            @unlink($temporaryPath);
        }
    }

    /**
     * Render up to five pages at a readable resolution for NVIDIA multimodal extraction.
     * Requires Poppler's pdftoppm binary on the API host.
     */
    private function renderPdfPagesAsImages(string $contents): array
    {
        $temporaryPath = tempnam(sys_get_temp_dir(), 'ednerve-admission-pdf-');
        if ($temporaryPath === false) {
            throw new RuntimeException('Unable to prepare the scanned PDF for AI extraction.');
        }

        $prefix = $temporaryPath . '-page';
        try {
            if (file_put_contents($temporaryPath, $contents) === false) {
                throw new RuntimeException('Unable to prepare the scanned PDF for AI extraction.');
            }

            // Poppler can exit non-zero when one page is malformed even though
            // the other pages rendered correctly, so inspect the produced files
            // before treating the exit code as fatal.
            $process = $this->runPdfProcess([
                'pdftoppm', '-f', '1', '-l', '5', '-png', '-r', '160',
                $temporaryPath, $prefix,
            ]);
            $pages = $this->renderedPages($prefix);

            if ($pages === [] && !$process['successful']) {
                // Retry page by page: a single unreadable page must not discard
                // the readable pages of a scanned marksheet.
                for ($page = 1; $page <= 5; $page++) {
                    $this->runPdfProcess([
                        'pdftoppm', '-f', (string) $page, '-l', (string) $page,
                        '-png', '-r', '160', $temporaryPath, $prefix . '-' . $page,
                    ]);
                    $pages = array_merge($pages, $this->renderedPages($prefix . '-' . $page));
                }
            }

            if ($pages === []) {
                if ($this->pdfIsEncrypted($temporaryPath)) {
                    throw new RuntimeException('This PDF is password-protected. Upload an unlocked PDF or the document pages as JPG/PNG images.');
                }

                Log::warning('Applicant document PDF rendering failed', [
                    'exit_code' => $process['exit_code'],
                    'stderr' => mb_substr(trim($process['error']), 0, 2000),
                ]);

                throw new RuntimeException('Unable to render scanned PDF pages. Please upload clear JPG/PNG page images or try another PDF.');
            }

            sort($pages, SORT_NATURAL);

            return array_map(function (string $pagePath): array {
                $bytes = file_get_contents($pagePath);
                if ($bytes === false || $bytes === '') {
                    throw new RuntimeException('A rendered PDF page could not be read.');
                }

                return [
                    'type' => 'image_url',
                    'image_url' => [
                        'url' => 'data:image/png;base64,' . base64_encode($bytes),
                        'detail' => 'high',
                    ],
                ];
            }, $pages);
        } finally {
            @unlink($temporaryPath);
            foreach (glob($prefix . '*.png') ?: [] as $pagePath) {
                @unlink($pagePath);
            }
        }
    }

    /**
     * @return array{successful: bool, output: string, error: string, exit_code: int|null}
     */
    protected function runPdfProcess(array $command): array
    {
        try {
            $process = new Process($command);
            $process->setTimeout(90);
            $process->run();
        } catch (ProcessStartFailedException) {
            throw new RuntimeException('Scanned PDF extraction requires Poppler pdftoppm on the API server. Install Poppler or upload the document pages as JPG/PNG.');
        } catch (ProcessTimedOutException) {
            throw new RuntimeException('Scanned PDF rendering took too long. Upload the pages as JPG/PNG images or a smaller PDF.');
        }

        return [
            'successful' => $process->isSuccessful(),
            'output' => $process->getOutput(),
            'error' => $process->getErrorOutput(),
            'exit_code' => $process->getExitCode(),
        ];
    }

    /** @return list<string> */
    private function renderedPages(string $prefix): array
    {
        return array_values(glob($prefix . '-*.png') ?: []);
    }

    private function pdfIsEncrypted(string $path): bool
    {
        try {
            $process = new Process(['pdfinfo', $path]);
            $process->setTimeout(20);
            $process->run();

            return $process->isSuccessful()
                && preg_match('/^Encrypted:\s+yes/mi', $process->getOutput()) === 1;
        } catch (\Throwable) {
            return false;
        }
    }

    private function instructions(string $documentType): string
    {
        return <<<PROMPT
Read this applicant-uploaded {$documentType} document. Extract only facts visibly printed on the document.
Return one JSON object only. Use null for missing or uncertain values; never infer gender, caste/category, marks, DOB, or identity details.
Schema:
{
 "full_name": string|null, "first_name": string|null, "middle_name": string|null, "last_name": string|null,
 "father_name": string|null, "mother_name": string|null, "date_of_birth": "YYYY-MM-DD"|null,
 "gender": string|null, "category": string|null, "certificate_number": string|null,
 "board_or_university": string|null, "institution_name": string|null, "qualification_name": string|null,
 "passing_year": integer|null, "roll_number": string|null, "result_status": string|null,
 "maximum_marks": number|null, "marks_obtained": number|null, "percentage": number|null,
 "stream_or_subjects": string|null,
 "exam_name": string|null, "exam_year": string|null, "registration_number": string|null,
 "paper_or_subject": string|null, "score": number|null, "maximum_score": number|null,
 "score_percentage": number|null, "percentile": number|null, "rank": integer|null,
 "subjects": [{"subject_name": string, "maximum_marks": number|null, "marks_obtained": number|null, "grade": string|null}]
}
For a caste/category certificate, extract category only when explicitly printed. For marksheets, extract subject-wise marks as shown and do not calculate a total or percentage unless printed. Preserve exact names and values. If a value is illegible, use null.
PROMPT;
    }

    private function extractJson(string $output): string
    {
        $output = trim($output);
        if (str_starts_with($output, '```')) {
            $output = preg_replace('/^```(?:json)?\s*|\s*```$/i', '', $output) ?? $output;
        }
        $start = strpos($output, '{');
        $end = strrpos($output, '}');

        return $start !== false && $end !== false && $end >= $start
            ? substr($output, $start, $end - $start + 1)
            : $output;
    }

    private function normalise(array $data, string $documentType): array
    {
        $allowed = [
            'full_name', 'first_name', 'middle_name', 'last_name', 'father_name', 'mother_name',
            'date_of_birth', 'gender', 'category', 'certificate_number', 'board_or_university',
            'institution_name', 'qualification_name', 'passing_year', 'roll_number', 'result_status',
            'maximum_marks', 'marks_obtained', 'percentage', 'stream_or_subjects', 'subjects',
            'exam_name', 'exam_year', 'registration_number', 'paper_or_subject', 'score',
            'maximum_score', 'score_percentage', 'percentile', 'rank',
        ];
        $result = array_intersect_key($data, array_flip($allowed));
        $result['document_type'] = $documentType;
        $result['confidence_note'] = 'NVIDIA AI-extracted suggestions. Verify every value against the original document before saving.';
        $result['subjects'] = array_values(array_filter(
            is_array($result['subjects'] ?? null) ? $result['subjects'] : [],
            fn ($subject) => is_array($subject) && !empty($subject['subject_name'])
        ));

        return $result;
    }
}
