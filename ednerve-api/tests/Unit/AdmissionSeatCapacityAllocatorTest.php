<?php

namespace Tests\Unit;

use App\Services\AdmissionSeatCapacityAllocator;
use InvalidArgumentException;
use PHPUnit\Framework\TestCase;

class AdmissionSeatCapacityAllocatorTest extends TestCase
{
    public function test_previous_round_offers_and_acceptances_reduce_remaining_pools(): void
    {
        $result = (new AdmissionSeatCapacityAllocator())->remaining(
            10,
            [
                ['category' => 'SC', 'seats' => 3],
                ['category' => 'ST', 'seats' => 2],
            ],
            [
                (object) ['seat_pool' => 'reserved', 'seat_category' => 'SC', 'total' => 1],
                (object) ['seat_pool' => 'open', 'seat_category' => null, 'total' => 2],
                // Legacy allocations have no pool and must not increase capacity.
                (object) ['seat_pool' => null, 'seat_category' => null, 'total' => 1],
            ],
        );

        $this->assertSame(['sc' => 2, 'st' => 2], $result['reserved_available']);
        $this->assertSame(2, $result['open_available']);
        $this->assertSame(4, $result['occupied_total']);
        $this->assertSame(6, $result['open_available'] + array_sum($result['reserved_available']));
    }

    public function test_reserved_category_cannot_exceed_its_configured_seat_count(): void
    {
        $result = (new AdmissionSeatCapacityAllocator())->remaining(
            8,
            [['category' => 'SC', 'seats' => 2]],
            [(object) ['seat_pool' => 'reserved', 'seat_category' => 'SC', 'total' => 3]],
        );

        $this->assertSame(0, $result['reserved_available']['sc']);
        $this->assertSame(5, $result['open_available']);
    }

    public function test_reserved_policy_cannot_exceed_intake_capacity(): void
    {
        $this->expectException(InvalidArgumentException::class);

        (new AdmissionSeatCapacityAllocator())->remaining(
            5,
            [
                ['category' => 'SC', 'seats' => 3],
                ['category' => 'ST', 'seats' => 3],
            ],
            [],
        );
    }
}
