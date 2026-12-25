<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\File;
use App\Models\User;
use App\Services\AuditService;
use App\Services\FileStorageService;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;

/**
 * Shared file-storage API.
 *
 * Endpoints are permission-checked inside FileStorageService. Public assets
 * (institution logos, profile photos) are served on the `public` disk; private
 * documents are served only through this controller's download/preview
 * endpoints after tenant and role authorization.
 */
class FileController extends Controller
{
    public function __construct(
        private readonly FileStorageService $storage,
        private readonly AuditService $audit
    ) {}

    /**
     * Upload a file to a named collection.
     *
     * Body: multipart/form-data with `file`, `collection`,
     * optional `institution_id`, optional `metadata` (JSON string).
     */
    public function upload(Request $request)
    {
        $user = $request->user();

        $data = $request->validate([
            'file' => ['required', 'file'],
            'collection' => ['required', 'string'],
            'institution_id' => ['sometimes', 'nullable', 'integer', 'exists:institutions,id'],
            'metadata' => ['sometimes', 'nullable', 'string'],
        ]);

        $metadata = $data['metadata'] ?? null;
        if (! is_array($metadata)) {
            $metadata = [];
        }

        $institutionId = $data['institution_id'] ?? null;

        // Tenant guard: non-platform actors may only reference their own
        // institution for institution-scoped collections.
        if ($institutionId && ! $user->isPlatformAdmin()) {
            abort_unless(
                $user->isInstitutionUser() && $user->institution_id === (int) $institutionId,
                403,
                'You may only upload files for your own institution.'
            );
        }

        $stored = $this->storage->upload(
            $request->file('file'),
            $data['collection'],
            $user->id,
            $institutionId,
            $metadata
        );

        $this->audit->record(
            $request,
            'file.uploaded',
            'file',
            $stored,
            null,
            [
                'collection' => $stored->collection,
                'name' => $stored->name,
                'size_bytes' => $stored->size_bytes,
                'mime_type' => $stored->mime_type,
                'version' => $stored->version,
            ],
            'File uploaded to collection ' . $stored->collection,
            $stored->institution_id,
            $user->id
        );

        return response()->json([
            'message' => 'File uploaded successfully.',
            'file' => $this->fileResource($stored),
        ], 201);
    }

    /**
     * Return metadata for a file.
     */
    public function show(Request $request, int $id)
    {
        $record = $this->storage->get($id, $request->user());

        return response()->json([
            'file' => $this->fileResource($record),
        ]);
    }

    /**
     * Download a file (private documents require authorization).
     */
    public function download(Request $request, int $id)
    {
        return $this->storage->download($id, $request->user());
    }

    /**
     * Preview a file inline (public assets served directly).
     */
    public function preview(Request $request, int $id)
    {
        return $this->storage->preview($id, $request->user());
    }

    /**
     * Replace the current version of a file.
     */
    public function replace(Request $request, int $id)
    {
        $user = $request->user();

        $data = $request->validate([
            'file' => ['required', 'file'],
            'metadata' => ['sometimes', 'nullable', 'string'],
        ]);

        $metadata = $data['metadata'] ?? null;
        if (! is_array($metadata)) {
            $metadata = [];
        }

        $record = $this->storage->get($id, $user);

        // Tenant guard for replacement.
        if ($record->institution_id && ! $user->isPlatformAdmin()) {
            abort_unless(
                $user->isInstitutionUser() && $user->institution_id === $record->institution_id,
                403,
                'You may only replace files for your own institution.'
            );
        }

        $replaced = $this->storage->replace(
            $id,
            $request->file('file'),
            $user,
            $metadata
        );

        $this->audit->record(
            $request,
            'file.replaced',
            'file',
            $replaced,
            null,
            [
                'collection' => $replaced->collection,
                'name' => $replaced->name,
                'version' => $replaced->version,
                'previous_version' => $replaced->version - 1,
            ],
            'File replaced in collection ' . $replaced->collection,
            $replaced->institution_id,
            $user->id
        );

        return response()->json([
            'message' => 'File replaced successfully.',
            'file' => $this->fileResource($replaced),
        ]);
    }

    /**
     * Remove the current version of a file.
     */
    public function destroy(Request $request, int $id)
    {
        $user = $request->user();
        $record = $this->storage->get($id, $user);

        $this->storage->remove($id, $user);

        $this->audit->record(
            $request,
            'file.removed',
            'file',
            null,
            [
                'collection' => $record->collection,
                'name' => $record->name,
                'version' => $record->version,
            ],
            null,
            'File removed from collection ' . $record->collection,
            $record->institution_id,
            $user->id
        );

        return response()->json([
            'message' => 'File removed successfully.',
        ]);
    }

    /**
     * List files with optional filters.
     *
     * Query params: collection, institution_id, per_page.
     */
    public function index(Request $request)
    {
        $user = $request->user();

        $data = $request->validate([
            'collection' => ['sometimes', 'nullable', 'string'],
            'institution_id' => ['sometimes', 'nullable', 'integer', 'exists:institutions,id'],
            'per_page' => ['sometimes', 'nullable', 'integer', 'min:1', 'max:100'],
        ]);

        // Non-platform actors can only list their own institution's files
        // (plus their personal profile photos).
        $institutionId = $data['institution_id'] ?? null;
        if ($institutionId && ! $user->isPlatformAdmin()) {
            abort_unless(
                $user->isInstitutionUser() && $user->institution_id === (int) $institutionId,
                403,
                'You may only list files for your own institution.'
            );
        }

        $files = $this->storage->list(
            $user,
            $institutionId,
            $data['collection'] ?? null,
            true,
            $data['per_page'] ?? 25
        );

        return response()->json([
            'files' => $files->getCollection()->map(fn ($f) => $this->fileResource($f))->values()->all(),
            'pagination' => [
                'current_page' => $files->currentPage(),
                'last_page' => $files->lastPage(),
                'per_page' => $files->perPage(),
                'total' => $files->total(),
            'from' => $files->firstItem(),
            'to' => $files->lastItem(),
            ],
        ]);
    }

    /* ------------------------------------------------------------------ */
    /* Helpers                                                            */
    /* ------------------------------------------------------------------ */

    private function fileResource(File $file): array
    {
        return [
            'id' => $file->id,
            'collection' => $file->collection,
            'name' => $file->name,
            'disk' => $file->disk,
            'mime_type' => $file->mime_type,
            'size_bytes' => $file->size_bytes,
            'checksum_sha256' => $file->checksum_sha256,
            'version' => $file->version,
            'is_current' => $file->is_current,
            'is_public' => $file->isPubliclyAccessible(),
            'preview_url' => $file->isPubliclyAccessible()
                ? route('files.preview', $file->id)
                : route('files.preview', $file->id),
            'download_url' => route('files.download', $file->id),
            'metadata' => $file->metadata,
            'created_by' => $file->created_by,
            'created_at' => $file->created_at?->toIso8601String(),
            'institution_id' => $file->institution_id,
            'user_id' => $file->user_id,
        ];
    }
}
