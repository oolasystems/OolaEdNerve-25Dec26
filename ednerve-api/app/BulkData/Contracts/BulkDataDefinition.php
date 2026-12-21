<?php
namespace App\BulkData\Contracts;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
interface BulkDataDefinition
{
    public function key(): string;
    public function label(): string;
    public function columns(): array;
    public function exampleRow(): array;
    public function referenceData(User $user): array;
    public function validateRow(array $row, User $user): array;
    public function exportQuery(User $user): Builder;
    public function exportRow($record): array;
    public function importRow(array $row, User $user): ?Model;
    public function rowIdentity(array $row): ?string;
}
