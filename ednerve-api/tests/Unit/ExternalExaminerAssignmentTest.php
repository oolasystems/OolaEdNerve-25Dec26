<?php

namespace Tests\Unit;

use App\Models\ExternalExaminerAssignment;
use PHPUnit\Framework\TestCase;

class ExternalExaminerAssignmentTest extends TestCase
{
    public function test_claim_total_includes_honorarium_ta_da_and_other_expenses(): void
    {
        $assignment = new ExternalExaminerAssignment([
            'honorarium' => '2500.00', 'ta_amount' => '450.50',
            'da_amount' => '300.00', 'other_expenses' => '99.50',
        ]);
        self::assertSame('3350.00', $assignment->claim_total);
    }
}
