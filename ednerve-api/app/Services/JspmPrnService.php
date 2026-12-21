<?php

namespace App\Services;

use App\Models\StudentProfile;
use RuntimeException;

/**
 * @deprecated Use StudentIdentifierService and a programme-specific StudentEnrolment.
 * Kept temporarily for compatibility with integrations that still call this class.
 */
class JspmPrnService
{
    public function __construct(private readonly StudentIdentifierService $identifiers) {}

    public function generate(StudentProfile $student, int $admissionYear): string
    {
        if ($student->registration_number) return $student->registration_number;
        throw new RuntimeException(
            'Legacy profile-only PRN generation is no longer supported. Generate identifiers against a StudentEnrolment.'
        );
    }
}
