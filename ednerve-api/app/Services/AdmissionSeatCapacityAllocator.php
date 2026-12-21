<?php

namespace App\Services;

final class AdmissionSeatCapacityAllocator
{
    /**
     * Calculate remaining reserved and open seats for a counselling round.
     *
     * $occupiedRows must contain only offered/accepted allocations for this
     * intake. A null seat_pool represents a legacy allocation and is counted
     * conservatively against the open pool.
     *
     * @param array<int, array{category:string,seats:int}> $rules
     * @param iterable<object|array> $occupiedRows
     * @return array{reserved_available:array<string,int>,open_available:int,occupied_total:int}
     */
    public function remaining(int $capacity, array $rules, iterable $occupiedRows): array
    {
        $reservedTotal = array_sum(array_map(static fn (array $rule): int => (int) $rule['seats'], $rules));
        if ($reservedTotal > $capacity) {
            throw new \InvalidArgumentException('Configured reserved seats exceed intake capacity.');
        }

        $reservedOccupied = [];
        $openOccupied = 0;
        $legacyOccupied = 0;
        $occupiedTotal = 0;

        foreach ($occupiedRows as $row) {
            $pool = is_array($row) ? ($row['seat_pool'] ?? null) : ($row->seat_pool ?? null);
            $category = is_array($row) ? ($row['seat_category'] ?? null) : ($row->seat_category ?? null);
            $count = (int) (is_array($row) ? ($row['total'] ?? 1) : ($row->total ?? 1));
            $occupiedTotal += $count;

            if ($pool === 'reserved' && $category !== null) {
                $key = strtolower(trim((string) $category));
                $reservedOccupied[$key] = ($reservedOccupied[$key] ?? 0) + $count;
            } elseif ($pool === 'open') {
                $openOccupied += $count;
            } else {
                $legacyOccupied += $count;
            }
        }

        $reservedAvailable = [];
        foreach ($rules as $rule) {
            $key = strtolower(trim((string) $rule['category']));
            $reservedAvailable[$key] = max(0, (int) $rule['seats'] - ($reservedOccupied[$key] ?? 0));
        }

        return [
            'reserved_available' => $reservedAvailable,
            'open_available' => max(0, $capacity - $occupiedTotal - array_sum($reservedAvailable)),
            'occupied_total' => $occupiedTotal,
        ];
    }
}
