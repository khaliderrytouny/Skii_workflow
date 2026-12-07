<?php

namespace App\Http\Controllers;

use App\Models\CrmClient;
use App\Models\WorkflowSpace;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

abstract class Controller
{
    /**
     * Clamp pagination page size between 1 and $max.
     */
    protected function resolvePerPage(Request $request, int $default = 15, int $max = 100): int
    {
        return max(1, min((int) $request->query('per_page', $default), $max));
    }

    /**
     * Resolve an optional CRM client foreign key by exact client name.
     */
    protected function resolveClientIdByName(?string $name): ?int
    {
        if ($name === null || trim($name) === '') {
            return null;
        }

        $id = CrmClient::query()->where('name', trim($name))->value('id');

        return $id !== null ? (int) $id : null;
    }

    /**
     * Generate the next sequential prefixed code (e.g. PRJ-0130, DEV-0246, INV-0892).
     */
    protected function nextSequentialCode(string $table, string $column, string $prefix, int $startAt, int $padLength = 4): string
    {
        $existing = DB::table($table)
            ->where($column, 'like', $prefix.'%')
            ->pluck($column);

        $maxNumber = $startAt - 1;
        foreach ($existing as $code) {
            $suffix = substr((string) $code, strlen($prefix));
            if (ctype_digit($suffix)) {
                $maxNumber = max($maxNumber, (int) $suffix);
            }
        }

        return $prefix.str_pad((string) ($maxNumber + 1), $padLength, '0', STR_PAD_LEFT);
    }

    /**
     * Apply non-null default values on create or when an explicit null is passed.
     *
     * @param  array<string, mixed>  $validated
     * @param  array<string, mixed>  $defaults
     * @return array<string, mixed>
     */
    protected function applyColumnDefaults(array $validated, array $defaults, bool $isCreate): array
    {
        foreach ($defaults as $column => $default) {
            $isNull = array_key_exists($column, $validated) && $validated[$column] === null;
            if ($isNull || ($isCreate && ! array_key_exists($column, $validated))) {
                $validated[$column] = $default;
            }
        }

        return $validated;
    }

    /**
     * Verify all selected Workflow spaces are active and contain the target collaborator.
     *
     * @param  list<int>  $spaceIds
     */
    protected function verifyCollaboratorSpaces(int $userId, array $spaceIds): ?string
    {
        if ($spaceIds === []) {
            return null;
        }

        $validCount = WorkflowSpace::query()
            ->whereIn('id', $spaceIds)
            ->where('is_active', true)
            ->whereHas('members', fn ($q) => $q->where('users.id', $userId))
            ->count();

        if ($validCount !== count($spaceIds)) {
            return 'Le collaborateur doit être membre des projets ou groupes sélectionnés.';
        }

        return null;
    }
}
