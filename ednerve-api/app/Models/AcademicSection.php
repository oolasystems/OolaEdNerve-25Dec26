<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class AcademicSection extends Model
{
    protected $fillable = [
        'institution_id',
        'academic_session_id',
        'programme_id',
        'semester',
        'kind',
        'is_auto_generated',
        'code',
        'name',
        'capacity',
        'status',
    ];

    protected $casts = [
        'semester' => 'integer',
        'capacity' => 'integer',
        'is_auto_generated' => 'boolean',
    ];

    public function academicSession(): BelongsTo
    {
        return $this->belongsTo(AcademicSession::class, 'academic_session_id');
    }

    public function students(): HasMany
    {
        return $this->hasMany(StudentProfile::class, 'academic_section_id');
    }

    public function programme(): BelongsTo
    {
        return $this->belongsTo(Programme::class);
    }
}
