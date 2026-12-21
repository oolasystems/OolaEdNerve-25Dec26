<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\Relations\MorphMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable
{
    use HasApiTokens, HasFactory, Notifiable;

    protected $fillable = [
        'account_type',
        'institution_id',
        'name',
        'email',
        'phone',
        'password',
        'profile_photo',
        'status',
        'email_verified_at',
        'phone_verified_at',
        'last_login_at',
    ];

    protected $hidden = [
        'password',
        'remember_token',
    ];

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'phone_verified_at' => 'datetime',
            'last_login_at' => 'datetime',
            'password' => 'hashed',
        ];
    }

    public function institution(): BelongsTo
    {
        return $this->belongsTo(Institution::class);
    }

    public function studentProfile(): HasOne
    {
        return $this->hasOne(StudentProfile::class);
    }

    public function roleAssignments(): HasMany
    {
        return $this->hasMany(UserRoleAssignment::class);
    }

    public function activeRoleAssignments(): HasMany
    {
        $query = $this->roleAssignments();

        if ($this->isInstitutionUser()) {
            $query->where('institution_id', $this->institution_id);
        }

        return $query
            ->where('status', 'active')
            ->where(function ($query) {
                $query->whereNull('starts_at')
                    ->orWhereDate('starts_at', '<=', today());
            })
            ->where(function ($query) {
                $query->whereNull('ends_at')
                    ->orWhereDate('ends_at', '>=', today());
            });
    }

    public function mfaSecret(): HasOne
    {
        return $this->hasOne(UserMfaSecret::class);
    }

    public function hasMfaEnabled(): bool
    {
        return $this->mfaSecret()
            ->whereNotNull('confirmed_at')
            ->exists();
    }

    public function requiresPrivilegedMfa(): bool
    {
        if ($this->isPlatformAdmin()) {
            return true;
        }

        return $this->hasRole('institution_admin')
            || $this->hasRole('examination_officer');
    }

    public function notifications(): MorphMany
    {
        return $this->morphMany(\App\Models\Notification::class, 'notifiable')->latest();
    }

    public function isPlatformAdmin(): bool
    {
        return $this->account_type === 'platform'
            && $this->institution_id === null;
    }

    public function isInstitutionUser(): bool
    {
        return $this->account_type === 'institution'
            && $this->institution_id !== null;
    }

    public function hasRole(string $roleCode): bool
    {
        if (! $this->isInstitutionUser()) {
            return false;
        }

        return $this->activeRoleAssignments()
            ->whereHas('role', function ($query) use ($roleCode) {
                $query->where('code', $roleCode)
                    ->where('status', 'active');
            })
            ->exists();
    }

    public function isInstitutionAdmin(): bool
    {
        return $this->hasRole('institution_admin');
    }

    public function isFaculty(): bool
    {
        return $this->hasRole('faculty')
            || $this->hasRole('hod')
            || $this->hasRole('dean');
    }

    public function facultyAcademicUnitIds(): array
    {
        if (! $this->isInstitutionUser() || ! $this->isFaculty()) {
            return [];
        }

        return $this->activeRoleAssignments()
            ->whereNotNull('academic_unit_id')
            ->whereHas('role', fn ($query) => $query->whereIn('code', ['faculty', 'hod', 'dean']))
            ->pluck('academic_unit_id')
            ->map(fn ($id) => (int) $id)
            ->unique()
            ->values()
            ->all();
    }

    public function effectivePermissionCodes(): array
    {
        if (! $this->isInstitutionUser()) {
            return [];
        }

        return $this->activeRoleAssignments()
            ->whereHas('role', fn ($roleQuery) => $roleQuery->where('status', 'active'))
            ->with(['role.permissions' => function ($query) {
                $query->where('permissions.status', 'active');
            }])
            ->get()
            ->flatMap(fn ($assignment) => $assignment->role?->permissions?->pluck('code') ?? [])
            ->unique()
            ->values()
            ->all();
    }

    public function hasPermission(string $permissionCode): bool
    {
        if (! $this->isInstitutionUser()) {
            return false;
        }

        return $this->activeRoleAssignments()
            ->whereHas('role', fn ($roleQuery) => $roleQuery->where('status', 'active'))
            ->whereHas('role.permissions', function ($permissionQuery) use ($permissionCode) {
                $permissionQuery
                    ->where('permissions.code', $permissionCode)
                    ->where('permissions.status', 'active');
            })
            ->exists();
    }

    public function studentPortalSummary(): ?array
    {
        if (! $this->isInstitutionUser() || ! $this->hasRole('student')) {
            return null;
        }

        $profile = $this->studentProfile()
            ->where('institution_id', $this->institution_id)
            ->with([
                'programme:id,code,name',
                'academicSession:id,code,name',
            ])
            ->first([
                'id',
                'user_id',
                'registration_number',
                'programme_id',
                'academic_session_id',
                'enrollment_status',
            ]);

        if (! $profile) {
            return null;
        }

        return [
            'registration_number' => $profile->registration_number,
            'enrollment_status' => $profile->enrollment_status,
            'programme' => $profile->programme ? [
                'id' => $profile->programme->id,
                'code' => $profile->programme->code,
                'name' => $profile->programme->name,
            ] : null,
            'academic_session' => $profile->academicSession ? [
                'id' => $profile->academicSession->id,
                'code' => $profile->academicSession->code,
                'name' => $profile->academicSession->name,
            ] : null,
        ];
    }
}