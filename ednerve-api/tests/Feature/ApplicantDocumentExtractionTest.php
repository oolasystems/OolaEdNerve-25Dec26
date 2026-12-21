<?php

namespace Tests\Feature;

use App\Services\ApplicantDocumentExtractionService;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class ApplicantDocumentExtractionTest extends TestCase
{
    private function configureExtraction(): void
    {
        Storage::fake('private');
        Storage::disk('private')->put('admissions/1/applications/1/scan.pdf', '%PDF-1.4 scanned');

        Config::set('services.nvidia.api_key', 'test-key');
        Config::set('services.nvidia.base_url', 'https://integrate.api.nvidia.com/v1');
        Config::set('services.nvidia.document_extraction_model', 'nvidia/test-vl');

        Http::fake([
            'https://integrate.api.nvidia.com/v1/chat/completions' => Http::response([
                'choices' => [[
                    'message' => ['content' => json_encode([
                        'first_name' => 'Aarav',
                        'subjects' => [
                            ['subject_name' => 'Mathematics', 'maximum_marks' => 100, 'marks_obtained' => 95],
                        ],
                    ])],
                ]],
            ]),
        ]);
    }

    public function test_scanned_pdf_uses_rendered_pages_when_poppler_exits_non_zero(): void
    {
        $this->configureExtraction();

        // Poppler commonly exits non-zero when a single page is malformed even
        // though the remaining pages were rendered. Those pages must be used
        // instead of discarding the whole document.
        $service = new class extends ApplicantDocumentExtractionService
        {
            protected function runPdfProcess(array $command): array
            {
                $prefix = (string) end($command);
                file_put_contents($prefix . '-01.png', 'rendered-page-bytes');

                return [
                    'successful' => false,
                    'output' => '',
                    'error' => 'Syntax Error: page 3',
                    'exit_code' => 1,
                ];
            }
        };

        $result = $service->extract(
            'private',
            'admissions/1/applications/1/scan.pdf',
            'application/pdf',
            'marksheet_10th'
        );

        $this->assertSame('Aarav', $result['first_name']);
        $this->assertSame('Mathematics', $result['subjects'][0]['subject_name']);
        Http::assertSent(function ($request): bool {
            $url = $request->data()['messages'][0]['content'][1]['image_url']['url'] ?? '';

            return str_starts_with($url, 'data:image/png;base64,');
        });
    }

    public function test_scanned_pdf_retries_page_by_page_when_the_batch_renders_nothing(): void
    {
        $this->configureExtraction();

        $service = new class extends ApplicantDocumentExtractionService
        {
            /** @var list<array<int, string>> */
            public array $calls = [];

            protected function runPdfProcess(array $command): array
            {
                $this->calls[] = $command;
                $prefix = (string) end($command);

                // The batch command renders pages 1-5; per-page retries render
                // one page each.
                if ($command[2] === '1' && $command[4] === '5') {
                    return [
                        'successful' => false,
                        'output' => '',
                        'error' => 'Syntax Error: broken page',
                        'exit_code' => 1,
                    ];
                }

                file_put_contents($prefix . '-01.png', 'page-bytes');

                return [
                    'successful' => true,
                    'output' => '',
                    'error' => '',
                    'exit_code' => 0,
                ];
            }
        };

        $result = $service->extract(
            'private',
            'admissions/1/applications/1/scan.pdf',
            'application/pdf',
            'marksheet_10th'
        );

        // One failed batch followed by five single-page attempts.
        $this->assertCount(6, $service->calls);
        $this->assertSame('Aarav', $result['first_name']);
    }
}
