<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Facades\Storage;

/**
 * Unified file metadata record. Each row represents one stored version of a
 * file. Tenant isolation is enforced through institution_id (nullable for
 * personal files such as profile photos).
 */
class File extends Model
{
    protected $table = 'file_metadata';
    protected $fillable = [
        'institution_id',
        'user_id',
        'collection',
        'name',
        'disk',
        'path',
        'mime_type',
        'size_bytes',
        'checksum_sha256',
        'version',
        'is_current',
        'metadata',
        'created_by',
    ];

    protected $casts = [
        'size_bytes' => 'integer',
        'version' => 'integer',
        'is_current' => 'boolean',
        'metadata' => 'array',
        'created_at' => 'datetime',
        'updated_at' => 'datetime',
    ];

    public function institution(): BelongsTo
    {
        return $this->belongsTo(Institution::class);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function uploader(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    /**
     * Full URL for publicly-served files (logos, profile photos). Returns null
     * for private documents — those must be served through the download
     * endpoint with permission checks.
     */
    public function publicUrl(): ?string
    {
        if ($this->disk !== 'public') {
            return null;
        }
        return Storage::disk('public')->url($this->path);
    }

    /**
     * Whether this file is publicly accessible without a signed/permission
     * download endpoint.
     */
    public function isPubliclyAccessible(): bool
    {
        return $this->disk === 'public';
    }
}
