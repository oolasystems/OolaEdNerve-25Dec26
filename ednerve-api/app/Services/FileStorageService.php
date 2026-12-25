<?php

namespace App\Services;

use App\Models\File;
use App\Models\Institution;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

/**
 * Shared, tenant-aware file-storage foundation.
 *
 * Centralizes upload, retrieval, replacement, versioning and removal of all
 * stored files across OolaEdNerve. Public assets (institution logos, profile
 * photos) live on the `public` disk; sensitive documents (applicant/student
 * records) live on the `private` disk and are only served through the
 * permission-checked download endpoint.
 *
 * Every stored file is recorded in `file_metadata` with tenant isolation
 * (institution_id), ownership (user_id), version history and checksum.
 */
class FileStorageService
{
    /**
     * Per-collection validation and storage rules.
     *
     * max_kb is in kilobytes. mimes are lowercased extensions without dots.
     */
    private const COLLECTIONS = [
        'institution_logo' => [
            'disk' => 'public',
            'mimes' => ['jpg', 'jpeg', 'png', 'webp'],
            'max_kb' => 2048,
            'path_template' => 'institution-logos/{institution_id}',
        ],
        'profile_photo' => [
            'disk' => 'public',
            'mimes' => ['jpg', 'jpeg', 'png', 'webp'],
            'max_kb' => 2048,
            'path_template' => 'profile-photos/{user_id}',
        ],
        'student_document' => [
            'disk' => 'private',
            'mimes' => ['pdf', 'jpg', 'jpeg', 'png'],
            'max_kb' => 10240,
            'path_template' => 'student-documents/{institution_id}/{user_id}',
        ],
        'applicant_document' => [
            'disk' => 'private',
            'mimes' => ['pdf', 'jpg', 'jpeg', 'png', 'webp'],
            'max_kb' => 10240,
            'path_template' => 'admission-documents/{institution_id}/{user_id}',
        ],
    ];

    /**
     * Upload a file and register its metadata.
     *
     * @throws ValidationException when the file fails type/size validation
     */
    public function upload(
        UploadedFile $file,
        string $collection,
        int $userId,
        ?int $institutionId = null,
        array $metadata = []
    ): File {
        $rule = $this->resolveRule($collection);

        // Validate MIME type by extension and declared MIME.
        $extension = strtolower($file->getClientOriginalExtension() ?? $file->guessExtension() ?? 'bin');
        $declaredMime = $file->getMimeType() ?: 'application/octet-stream';
        if (! in_array($extension, $rule['mimes'], true)) {
            throw ValidationException::withMessages([
                'file' => ['Unsupported file type. Allowed: ' . implode(', ', $rule['mimes']) . '.'],
            ]);
        }
        if (! $this->mimeIsAllowed($declaredMime, $rule['mimes'])) {
            throw ValidationException::withMessages([
                'file' => ['The file MIME type does not match an allowed type.'],
            ]);
        }

        // Size validation (max_kb is kilobytes).
        $maxBytes = (int) $rule['max_kb'] * 1024;
        if ($file->getSize() > $maxBytes) {
            throw ValidationException::withMessages([
                'file' => ['File size exceeds the ' . (int) ($rule['max_kb'] / 1024) . ' MB limit.'],
            ]);
        }

        // Tenant-aware storage path.
        $directory = $this->buildPath($rule['path_template'], [
            '{institution_id}' => $institutionId ?? 'personal',
            '{user_id}' => $userId,
        ]);
        $filename = $file->hashName();

        $disk = $rule['disk'];
        $stored = (string) $file->storeAs($directory, $filename, $disk);

        if (!$stored || ! Storage::disk($disk)->exists($stored)) {
            throw ValidationException::withMessages([
                'file' => ['The file could not be stored. Please try again.'],
            ]);
        }

        $checksum = hash_file('sha256', $file->getRealPath());

        // Determine next version for this collection/owner.
        $version = (int) File::where('collection', $collection)
            ->when($institutionId, fn ($q) => $q->where('institution_id', $institutionId))
            ->when(! $institutionId, fn ($q) => $q->where('user_id', $userId)->whereNull('institution_id'))
            ->max('version') + 1;

        // Supersede any existing current version for this collection/owner.
        File::where('collection', $collection)
            ->when($institutionId, fn ($q) => $q->where('institution_id', $institutionId))
            ->when(! $institutionId, fn ($q) => $q->where('user_id', $userId)->whereNull('institution_id'))
            ->where('is_current', true)
            ->update(['is_current' => false]);

        $fileRecord = File::create([
            'institution_id' => $institutionId,
            'user_id' => $userId,
            'collection' => $collection,
            'name' => $file->getClientOriginalName(),
            'disk' => $disk,
            'path' => $stored,
            'mime_type' => $declaredMime,
            'size_bytes' => $file->getSize(),
            'checksum_sha256' => $checksum,
            'version' => $version,
            'is_current' => true,
            'metadata' => $metadata,
            'created_by' => $userId,
        ]);

        return $fileRecord->fresh();
    }

    /**
     * Get the metadata record for a file if the caller may access it.
     *
     * Access rules:
     *  - institution_logo: institution_admin of the institution, or platform admin.
     *  - profile_photo: the owner, or institution_admin of the owner's institution.
     *  - student/applicant documents: the owner, or institution staff of the
     *    document's institution.
     *
     * @throws \Illuminate\Http\Exceptions\HttpResponseException (403/404)
     */
    public function get(int $fileId, User $actor): ?File
    {
        $record = File::where('id', $fileId)->where('is_current', true)->first();
        abort_if(!$record, 404, 'File not found.');

        $this->authorizeAccess($record, $actor);

        return $record;
    }

    /**
     * Stream a file for download, permission-checked.
     */
    public function download(int $fileId, User $actor)
    {
        $record = $this->get($fileId, $actor);

        $disk = Storage::disk($record->disk);
        abort_if(!$disk->exists($record->path), 404, 'File is unavailable on storage.');

        $contents = $disk->get((string) $record->path);

        return response($contents, 200, [
            'Content-Type' => $record->mime_type ?: 'application/octet-stream',
            'Content-Disposition' => 'attachment; filename="' . $record->name . '"',
            'Content-Length' => $record->size_bytes ?? strlen($contents),
        ]);
    }

    /**
     * Stream a file for inline preview. Public assets are served directly;
     * private documents are served only to authorized callers.
     */
    public function preview(int $fileId, User $actor)
    {
        $record = $this->get($fileId, $actor);

        $disk = Storage::disk($record->disk);
        abort_if(!$disk->exists($record->path), 404, 'File is unavailable on storage.');

        $contents = $disk->get((string) $record->path);

        return response($contents, 200, [
            'Content-Type' => $record->mime_type ?: 'application/octet-stream',
            'Content-Disposition' => 'inline; filename="' . $record->name . '"',
            'Content-Length' => $record->size_bytes ?? strlen($contents),
        ]);
    }

    /**
     * Replace the current version of a file with a new upload, preserving
     * version history.
     */
    public function replace(
        int $fileId,
        UploadedFile $file,
        User $actor,
        array $metadata = []
    ): File {
        $record = $this->get($fileId, $actor);

        // Only the owner or an institution admin of the owning institution may
        // replace.
        $this->authorizeReplace($record, $actor);

        $collection = $record->collection;
        $institutionId = $record->institution_id;
        $userId = $record->user_id;

        $rule = $this->resolveRule($collection);
        $extension = strtolower($file->getClientOriginalExtension() ?? $file->guessExtension() ?? 'bin');
        $declaredMime = $file->getMimeType() ?: 'application/octet-stream';

        if (! in_array($extension, $rule['mimes'], true)) {
            throw ValidationException::withMessages([
                'file' => ['Unsupported file type. Allowed: ' . implode(', ', $rule['mimes']) . '.'],
            ]);
        }
        if (! $this->mimeIsAllowed($declaredMime, $rule['mimes'])) {
            throw ValidationException::withMessages([
                'file' => ['The file MIME type does not match an allowed type.'],
            ]);
        }
        $maxBytes = (int) $rule['max_kb'] * 1024;
        if ($file->getSize() > $maxBytes) {
            throw ValidationException::withMessages([
                'file' => ['File size exceeds the ' . (int) ($rule['max_kb'] / 1024) . ' MB limit.'],
            ]);
        }

        $newVersion = (int) $record->version + 1;
        $path = $this->buildPath($rule['path_template'], [
            '{institution_id}' => $institutionId ?? 'personal',
            '{user_id}' => $userId,
        ]) . '/' . $file->hashName();

        $disk = $rule['disk'];
        $stored = $file->storeAs(
            dirname($path),
            basename($path),
            $disk
        );

        if (!$stored || ! Storage::disk($disk)->exists($stored)) {
            throw ValidationException::withMessages([
                'file' => ['The replacement file could not be stored. Please try again.'],
            ]);
        }

        $checksum = hash_file('sha256', $file->getRealPath());

        // Mark the previous version non-current.
        $record->update(['is_current' => false]);

        $newRecord = File::create([
            'institution_id' => $institutionId,
            'user_id' => $userId,
            'collection' => $collection,
            'name' => $file->getClientOriginalName(),
            'disk' => $disk,
            'path' => $stored,
            'mime_type' => $declaredMime,
            'size_bytes' => $file->getSize(),
            'checksum_sha256' => $checksum,
            'version' => $newVersion,
            'is_current' => true,
            'metadata' => array_merge($record->metadata ?? [], $metadata),
            'created_by' => $actor->id,
        ]);

        // Remove the old file from disk now that a replacement is committed.
        try {
            Storage::disk($record->disk)->delete($record->path);
        } catch (\Throwable $e) {
            // Do not fail the replacement if the old file cannot be removed.
            report($e);
        }

        return $newRecord->fresh();
    }

    /**
     * Remove the current version of a file and its storage object.
     *
     * Access rules match get(). Profile photos may be removed by their owner;
     * institution logos by an institution admin of the owning institution.
     */
    public function remove(int $fileId, User $actor): bool
    {
        $record = $this->get($fileId, $actor);

        $this->authorizeRemove($record, $actor);

        $record->update(['is_current' => false]);

        try {
            Storage::disk($record->disk)->delete($record->path);
        } catch (\Throwable $e) {
            report($e);
        }

        return true;
    }

    /**
     * List current files for a caller with optional filters.
     */
    public function list(
        User $actor,
        ?int $institutionId = null,
        ?string $collection = null,
        bool $currentOnly = true,
        int $perPage = 25
    ): \Illuminate\Contracts\Pagination\LengthAwarePaginator {
        $query = File::query();

        if ($currentOnly) {
            $query->where('is_current', true);
        }

        if ($collection) {
            $query->where('collection', $collection);
        }

        // Tenant scoping: institution admins see their institution's files;
        // personal files (profile photos) are scoped to the actor.
        if ($actor->isPlatformAdmin()) {
            if ($institutionId) {
                $query->where('institution_id', $institutionId);
            }
        } elseif ($actor->isInstitutionUser()) {
            $query->where(function ($q) use ($actor, $institutionId) {
                $q->where('institution_id', $actor->institution_id)
                    ->orWhere(function ($q2) use ($actor) {
                        $q2->where('user_id', $actor->id)
                            ->whereNull('institution_id');
                    });
            });
            if ($institutionId && $institutionId !== $actor->institution_id) {
                $query->where('institution_id', '!=', $actor->institution_id)->whereNull('id');
            }
        } else {
            $query->where('user_id', $actor->id)->whereNull('institution_id');
        }

        return $query->orderByDesc('id')->paginate($perPage);
    }

    /* ------------------------------------------------------------------ */
    /* Internal helpers                                                   */
    /* ------------------------------------------------------------------ */

    private function resolveRule(string $collection): array
    {
        $rule = self::COLLECTIONS[$collection] ?? null;
        abort_if(!$rule, 400, "Unknown file collection: {$collection}.");
        return $rule;
    }

    private function mimeIsAllowed(string $mime, array $allowedExtensions): bool
    {
        $map = [
            'jpg' => ['image/jpeg'],
            'jpeg' => ['image/jpeg'],
            'png' => ['image/png'],
            'webp' => ['image/webp'],
            'pdf' => ['application/pdf'],
        ];
        foreach ($allowedExtensions as $ext) {
            $expected = $map[$ext] ?? [];
            if (in_array($mime, $expected, true) || empty($expected)) {
                return true;
            }
        }
        return false;
    }

    private function buildPath(string $template, array $replacements): string
    {
        return str_replace(array_keys($replacements), array_values($replacements), $template);
    }

    /**
     * Authorize read access to a file record.
     */
    private function authorizeAccess(File $record, User $actor): void
    {
        switch ($record->collection) {
            case 'institution_logo':
                abort_unless(
                    $actor->isPlatformAdmin() ||
                    ($actor->isInstitutionUser() && $record->institution_id === $actor->institution_id),
                    403,
                    'You do not have permission to view this file.'
                );
                break;

            case 'profile_photo':
                abort_unless(
                    $record->user_id === $actor->id ||
                    ($actor->isInstitutionUser() && $record->user?->institution_id === $actor->institution_id),
                    403,
                    'You do not have permission to view this file.'
                );
                break;

            case 'student_document':
            case 'applicant_document':
                abort_unless(
                    $record->user_id === $actor->id ||
                    ($actor->isInstitutionUser() && $record->institution_id === $actor->institution_id),
                    403,
                    'You do not have permission to view this file.'
                );
                break;

            default:
                abort_unless(
                    $record->user_id === $actor->id ||
                    ($actor->isInstitutionUser() && $record->institution_id === $actor->institution_id),
                    403,
                    'You do not have permission to view this file.'
                );
        }
    }

    /**
     * Authorize replacement of a file record.
     */
    private function authorizeReplace(File $record, User $actor): void
    {
        // Replacement is allowed for the file owner or an institution admin of
        // the owning institution.
        abort_unless(
            $record->user_id === $actor->id ||
            ($actor->isInstitutionAdmin() && $record->institution_id === $actor->institution_id) ||
            $actor->isPlatformAdmin(),
            403,
            'You do not have permission to replace this file.'
        );
    }

    /**
     * Authorize removal of a file record.
     */
    private function authorizeRemove(File $record, User $actor): void
    {
        abort_unless(
            $record->user_id === $actor->id ||
            ($actor->isInstitutionAdmin() && $record->institution_id === $actor->institution_id) ||
            $actor->isPlatformAdmin(),
            403,
            'You do not have permission to remove this file.'
        );
    }
}
