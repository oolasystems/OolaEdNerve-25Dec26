<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class VisitingFacultyDocument extends Model
{
    protected $fillable = [
        'institution_id', 'external_person_id', 'appointment_id',
        'document_type', 'original_name', 'storage_path', 'mime_type',
        'size_bytes', 'checksum_sha256', 'status', 'verified_by', 'verification_note',
    ];
    protected $casts = [
        'size_bytes' => 'integer',
        'status' => 'string',
    ];

    public function institution(): BelongsTo { return $this->belongsTo(Institution::class); }
    public function externalPerson(): BelongsTo { return $this->belongsTo(ExternalPersonProfile::class, 'external_person_id'); }
    public function appointment(): BelongsTo { return $this->belongsTo(VisitingFacultyAppointment::class); }
    public function verifier(): BelongsTo { return $this->belongsTo(User::class, 'verified_by'); }
}
