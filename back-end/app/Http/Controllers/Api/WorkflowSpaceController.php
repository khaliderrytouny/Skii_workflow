<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Models\WorkflowSpace;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class WorkflowSpaceController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        $query = WorkflowSpace::query()->with(['members:id,name,email,role,dept', 'creator:id,name']);

        if (! $user->isManager()) {
            $query->where('is_active', true)
                ->whereHas('members', fn ($q) => $q->where('users.id', $user->id));
        } else {
            if ($request->filled('kind') && $request->query('kind') !== 'all') {
                $query->where('kind', (string) $request->query('kind'));
            }
            if ($request->has('is_active')) {
                $query->where('is_active', filter_var($request->query('is_active'), FILTER_VALIDATE_BOOLEAN));
            }
        }

        return response()->json([
            'data' => $query->orderBy('id')->get(),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $this->validateSpace($request, null);

        $space = DB::transaction(function () use ($validated, $request): WorkflowSpace {
            $space = WorkflowSpace::query()->create([
                'kind' => $validated['kind'],
                'name' => trim((string) $validated['name']),
                'description' => isset($validated['description']) ? trim((string) $validated['description']) : null,
                'is_active' => $validated['is_active'] ?? true,
                'created_by' => $request->user()->id,
            ]);

            $space->members()->sync($validated['members'] ?? []);

            return $space->load(['members:id,name,email,role,dept', 'creator:id,name']);
        });

        return response()->json([
            'message' => 'Espace créé.',
            'data' => $space,
        ], 201);
    }

    public function show(Request $request, WorkflowSpace $space): JsonResponse
    {
        $user = $request->user();
        $space->load(['members:id,name,email,role,dept', 'creator:id,name']);

        if (! $user->isManager() && ! $space->members->contains('id', $user->id)) {
            return response()->json(['message' => 'Accès interdit à cet espace.'], 403);
        }

        return response()->json(['data' => $space]);
    }

    public function update(Request $request, WorkflowSpace $space): JsonResponse
    {
        $validated = $this->validateSpace($request, $space);

        DB::transaction(function () use ($validated, $space): void {
            $space->update([
                'kind' => $validated['kind'] ?? $space->kind,
                'name' => isset($validated['name']) ? trim((string) $validated['name']) : $space->name,
                'description' => array_key_exists('description', $validated)
                    ? ($validated['description'] !== null ? trim((string) $validated['description']) : null)
                    : $space->description,
                'is_active' => $validated['is_active'] ?? $space->is_active,
            ]);

            if (array_key_exists('members', $validated)) {
                $space->members()->sync($validated['members'] ?? []);
            }
        });

        return response()->json([
            'message' => 'Espace mis à jour.',
            'data' => $space->fresh(['members:id,name,email,role,dept', 'creator:id,name']),
        ]);
    }

    public function destroy(WorkflowSpace $space): JsonResponse
    {
        $space->delete();

        return response()->json(['message' => 'Espace supprimé.']);
    }

    /**
     * @return array<string, mixed>
     */
    private function validateSpace(Request $request, ?WorkflowSpace $space): array
    {
        if (! $request->has('description') && $request->has('desc')) {
            $request->merge(['description' => $request->input('desc')]);
        }

        $kind = (string) $request->input('kind', $space?->kind ?? 'project');
        $req = $space === null || $request->isMethod('put') ? 'required' : 'sometimes|required';

        $validated = $request->validate([
            'kind' => [$space === null ? 'required' : 'sometimes', Rule::in(WorkflowSpace::KINDS)],
            'name' => [
                $req,
                'string',
                'max:191',
                Rule::unique('workflow_spaces', 'name')
                    ->where(fn ($q) => $q->where('kind', $kind))
                    ->ignore($space?->id),
            ],
            'description' => ['nullable', 'string'],
            'is_active' => ['nullable', 'boolean'],
            'members' => ['nullable', 'array'],
            'members.*' => ['integer', Rule::exists('users', 'id')->where('role', 'team')->where('is_active', true)],
        ], [
            'members.*.exists' => 'Chaque membre d’espace doit être un collaborateur actif.',
        ]);

        if (isset($validated['members']) && is_array($validated['members'])) {
            $validated['members'] = array_values(array_unique(array_map('intval', $validated['members'])));
        }

        return $validated;
    }
}
