<?php

namespace App\BulkData\Definitions;

use App\BulkData\Contracts\BulkDataDefinition;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\Schema;
use LogicException;

/** Base helper for definitions backed by an institution_id scoped Eloquent model. */
abstract class AbstractInstitutionBulkDataDefinition implements BulkDataDefinition
{
    /** @return class-string<\Illuminate\Database\Eloquent\Model> */
    abstract protected function modelClass(): string;

    public function referenceData(User $user): array
    {
        return [];
    }

    public function exportQuery(User $user): Builder
    {
        $model = $this->modelClass();
        $instance = new $model();
        $query = $model::query();

        if (Schema::hasColumn($instance->getTable(), 'institution_id')) {
            if (!$user->institution_id) {
                throw new LogicException('An institution account is required for this data operation.');
            }
            $query->where($instance->getTable().'.institution_id', $user->institution_id);
        } else {
            throw new LogicException('Bulk data model must have institution_id for tenant isolation.');
        }

        return $query;
    }
}
