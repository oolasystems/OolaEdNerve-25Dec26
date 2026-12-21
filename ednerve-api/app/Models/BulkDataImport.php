<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class BulkDataImport extends Model
{
    protected $fillable = [
        'institution_id', 'user_id', 'resource_key', 'original_filename', 'status',
        'total_rows', 'valid_rows', 'invalid_rows', 'imported_rows', 'failed_rows',
        'preview_data', 'row_errors', 'started_at', 'completed_at',
    ];

    protected function casts(): array
    {
        return [
            'preview_data' => 'array',
            'row_errors' => 'array',
            'started_at' => 'datetime',
            'completed_at' => 'datetime',
        ];
    }

    public function institution(): BelongsTo { return $this->belongsTo(Institution::class); }
    public function user(): BelongsTo { return $this->belongsTo(User::class); }
}
