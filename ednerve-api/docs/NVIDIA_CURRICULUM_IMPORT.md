# NVIDIA Curriculum PDF Import

The Programme page's AI-assisted course-structure importer now uses the Laravel API as the only AI provider client.

## Request flow

1. React uses PDF.js to extract embedded text from the selected PDF.
2. Pages with little/no embedded text are rendered in the browser and processed with Tesseract OCR.
3. React posts the extracted text to `POST /api/curriculum-pdf/preview`.
4. Laravel calls NVIDIA NIM `POST /chat/completions` using the server-side NVIDIA API key and a strict JSON Schema response format. Thinking is disabled for this extraction request so the completion budget is used for the final structured course data.
5. React sends the extracted course rows to `POST /api/curriculum-pdf/match` for institution-scoped Subject Master matching.
6. An administrator reviews/edits the preview and explicitly confirms using `POST /api/curriculum-pdf/commit`.

The PDF itself and the NVIDIA key are not sent from the browser to NVIDIA. OCR remains browser-side; the AI inference is server-side. The request uses `chat_template_kwargs.enable_thinking=false`; otherwise Nemotron may spend the output-token budget on reasoning and return an empty final `message.content`.

## API server environment

Set these values in the API deployment's `.env` (do not commit the real key):

```dotenv
AI_PROVIDER=nvidia
NVIDIA_API_KEY=your_server_side_key
NVIDIA_BASE_URL=https://integrate.api.nvidia.com/v1
NVIDIA_MODEL=nvidia/nemotron-3.5-super-vl-120b-a12b
AI_TIMEOUT=120
AI_MAX_RETRIES=2
```

After changing `.env` on the Laravel server, clear/rebuild cached configuration:

```bash
php artisan config:clear
php artisan config:cache
```

The application reads the values through `config/services.php`; do not call `env()` directly from application services.

## Upload constraints

- PDF file size: 30 MB maximum in the browser.
- PDF pages: 150 maximum.
- Extracted text sent to the API: 250,000 characters maximum.
- Scanned documents use English Tesseract OCR in the current implementation. OCR output should be checked carefully, especially course codes, credits and marks.
- Course codes absent from the source receive a visible `PDF-S...` temporary code in the review grid. Replace it with the institution's official code before committing if required.

## Security and trial-use warning

The NVIDIA key must remain on the Laravel server. Use synthetic or public curriculum samples while evaluating NVIDIA's hosted trial API. Do not send confidential institutional documents, student/applicant records, or other sensitive personal data unless the applicable NVIDIA service contract expressly permits it. NVIDIA's API trial terms describe trial access as evaluation-only and not production use; production requires an appropriate paid/subscribed service and institutional privacy/security review.

## Verification

The API feature test mocks the NVIDIA HTTP response; it does not require a live NVIDIA key. The frontend build/lint and Laravel test suite should be run in the actual project environments before deployment.
