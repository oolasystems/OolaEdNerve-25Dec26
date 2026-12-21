<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\ValidationException;

class CurriculumPdfImportService
{
    /**
     * Extract curriculum rows from text already read from the PDF by the
     * browser's PDF.js/OCR pipeline. The NVIDIA key never leaves Laravel.
     */
    public function extract(string $documentText): array
    {
        $provider = (string) config('services.nvidia.provider', 'nvidia');
        if ($provider !== 'nvidia') {
            throw ValidationException::withMessages([
                'file' => 'The configured AI provider is not supported by the curriculum importer.',
            ]);
        }

        $apiKey = (string) config('services.nvidia.api_key');
        $baseUrl = rtrim((string) config('services.nvidia.base_url'), '/');
        $model = (string) config('services.nvidia.model');

        if ($apiKey === '' || $baseUrl === '' || $model === '') {
            throw ValidationException::withMessages([
                'file' => 'NVIDIA AI extraction is not configured. Check the NVIDIA settings in the API server .env file.',
            ]);
        }

        $prompt = <<<'PROMPT'
You are extracting a university/college course structure from curriculum document text.

Return ONLY a JSON object matching the supplied schema.
Rules:
- Preserve course codes and course names exactly as printed. Do not invent codes.
- Include every listed course, including theory, practical/lab, tutorial, workshop, internship, project, dissertation, seminar and value-added courses.
- Do not merge courses or remove repeated rows. Preserve semester headings and curriculum group/pattern identifiers.
- Infer study_year only when the document explicitly identifies it (for example, First Year = 1). Otherwise use 1 only if the document clearly covers a single first-year section; otherwise use null.
- curriculum_code should preserve a printed group/pattern (for example GROUP_A or GROUP_B); use DEFAULT only when no group/pattern is present.
- entry_type must be regular unless the document explicitly identifies lateral entry.
- Use null for unknown optional numeric values and 0 for unknown teaching hours.
- Do not treat total credits/marks as per-course values.
- If a course code is absent, return an empty string. Do not manufacture one.
- Use the printed semester number. Do not infer semester from course order.
PROMPT;

        $schema = [
            'type' => 'object',
            'additionalProperties' => false,
            'properties' => [
                'programme_name' => ['type' => 'string'],
                'programme_code' => ['type' => 'string'],
                'study_year' => ['type' => ['integer', 'null']],
                'curriculum_code' => ['type' => 'string'],
                'entry_type' => ['type' => 'string', 'enum' => ['regular', 'lateral_entry']],
                'semesters' => [
                    'type' => 'array',
                    'items' => [
                        'type' => 'object',
                        'additionalProperties' => false,
                        'properties' => [
                            'semester' => ['type' => 'integer'],
                            'courses' => [
                                'type' => 'array',
                                'items' => [
                                    'type' => 'object',
                                    'additionalProperties' => false,
                                    'properties' => [
                                        'course_code' => ['type' => 'string'],
                                        'course_name' => ['type' => 'string'],
                                        'course_type' => ['type' => 'string'],
                                        'credits' => ['type' => ['number', 'null']],
                                        'lecture_hours' => ['type' => 'integer'],
                                        'tutorial_hours' => ['type' => 'integer'],
                                        'practical_hours' => ['type' => 'integer'],
                                        'experiential_hours' => ['type' => 'integer'],
                                        'theory_marks' => ['type' => ['number', 'null']],
                                        'practical_marks' => ['type' => ['number', 'null']],
                                        'oral_marks' => ['type' => ['number', 'null']],
                                        'duration_weeks' => ['type' => ['number', 'null']],
                                    ],
                                    'required' => [
                                        'course_code', 'course_name', 'course_type', 'credits',
                                        'lecture_hours', 'tutorial_hours', 'practical_hours',
                                        'experiential_hours', 'theory_marks', 'practical_marks',
                                        'oral_marks', 'duration_weeks',
                                    ],
                                ],
                            ],
                        ],
                        'required' => ['semester', 'courses'],
                    ],
                ],
            ],
            'required' => [
                'programme_name', 'programme_code', 'study_year',
                'curriculum_code', 'entry_type', 'semesters',
            ],
        ];

        try {
            $response = Http::withToken($apiKey)
                ->acceptJson()
                ->timeout((int) config('services.nvidia.timeout', 120))
                ->retry((int) config('services.nvidia.max_retries', 2), 500, throw: false)
                ->post($baseUrl.'/chat/completions', [
                    'model' => $model,
                    'messages' => [
                        ['role' => 'system', 'content' => $prompt],
                        ['role' => 'user', 'content' => "Extract the curriculum structure from the following PDF text:\n\n".$documentText],
                    ],
                    'temperature' => 0.1,
                    'top_p' => 0.7,
                    'max_tokens' => 12000,
                    'stream' => false,
                    // This is a structured extraction task, not a reasoning task.
                    // Nemotron can spend the completion budget on hidden reasoning and
                    // return an empty message.content when thinking is enabled.
                    'chat_template_kwargs' => ['enable_thinking' => false],
                    'response_format' => [
                        'type' => 'json_schema',
                        'json_schema' => [
                            'name' => 'curriculum_extraction',
                            'strict' => true,
                            'schema' => $schema,
                        ],
                    ],
                ]);
        } catch (\Throwable $exception) {
            Log::warning('NVIDIA curriculum extraction request failed.', [
                'exception' => $exception::class,
                'message' => $exception->getMessage(),
            ]);

            throw ValidationException::withMessages([
                'file' => 'The AI service could not be reached. Please retry in a moment.',
            ]);
        }

        if (!$response->successful()) {
            Log::warning('NVIDIA curriculum extraction returned an unsuccessful response.', [
                'status' => $response->status(),
            ]);

            $message = match ($response->status()) {
                401, 403 => 'NVIDIA rejected the API credentials. Verify the NVIDIA API key on the API server.',
                429 => 'The NVIDIA AI service is busy or rate-limited. Please wait briefly and retry.',
                default => 'NVIDIA could not analyse this PDF text. Please retry or use a clearer document.',
            };

            throw ValidationException::withMessages(['file' => $message]);
        }

        $choice = $response->json('choices.0', []);
        $message = is_array($choice) ? ($choice['message'] ?? []) : [];
        $content = is_array($message) ? ($message['content'] ?? null) : null;

        // Keep compatibility with providers that return text content parts.
        if (is_array($content)) {
            $content = collect($content)
                ->filter(fn ($part) => is_array($part) && ($part['type'] ?? null) === 'text')
                ->pluck('text')
                ->implode("\n");
        }

        if (!is_string($content) || trim($content) === '') {
            $finishReason = is_array($choice) ? ($choice['finish_reason'] ?? 'unknown') : 'unknown';
            $reasoningLength = is_array($message) && is_string($message['reasoning_content'] ?? null)
                ? mb_strlen($message['reasoning_content'])
                : 0;

            // Diagnostic metadata only: never log the uploaded curriculum text,
            // generated content, authorization header, or API key.
            Log::warning('NVIDIA curriculum extraction returned no final content.', [
                'finish_reason' => $finishReason,
                'message_fields' => is_array($message) ? array_keys($message) : [],
                'reasoning_characters' => $reasoningLength,
                'completion_tokens' => $response->json('usage.completion_tokens'),
                'request_id' => $response->json('id'),
            ]);

            $errorMessage = $finishReason === 'length'
                ? 'NVIDIA used its response limit before completing the course structure. Please retry; if the PDF is large, split it into smaller sections.'
                : 'NVIDIA did not return course data. Please retry.';

            throw ValidationException::withMessages(['file' => $errorMessage]);
        }

        $data = json_decode($content, true);
        if (!is_array($data) || !isset($data['semesters']) || !is_array($data['semesters'])) {
            Log::warning('NVIDIA curriculum extraction returned invalid JSON.');
            throw ValidationException::withMessages([
                'file' => 'The AI service returned an unreadable course structure. Please retry.',
            ]);
        }

        return $data;
    }
}
