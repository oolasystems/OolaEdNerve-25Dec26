<?php

namespace App\BulkData;

use App\BulkData\Contracts\BulkDataDefinition;
use InvalidArgumentException;

class BulkDataRegistry
{
    /** @var array<string, BulkDataDefinition> */
    private array $definitions = [];

    public function register(BulkDataDefinition $definition): void
    {
        $key = $definition->key();
        if (!preg_match('/^[a-z][a-z0-9_-]{1,63}$/', $key)) {
            throw new InvalidArgumentException("Invalid bulk data resource key: {$key}");
        }
        if (isset($this->definitions[$key])) {
            throw new InvalidArgumentException("Bulk data resource already registered: {$key}");
        }
        $this->definitions[$key] = $definition;
    }

    public function get(string $key): BulkDataDefinition
    {
        return $this->definitions[$key]
            ?? abort(404, "Bulk data resource [{$key}] is not available.");
    }

    /** @return array<int, array{key:string,label:string}> */
    public function all(): array
    {
        return collect($this->definitions)
            ->map(fn (BulkDataDefinition $definition) => [
                'key' => $definition->key(),
                'label' => $definition->label(),
            ])->values()->all();
    }
}
