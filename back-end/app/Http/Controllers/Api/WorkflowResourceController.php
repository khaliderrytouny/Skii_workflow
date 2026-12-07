<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\WorkflowResource;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class WorkflowResourceController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        $query = WorkflowResource::query()->with('creator:id,name');

        if (! $request->boolean('include_inactive', false) || ! $user->isManager()) {
            $query->where('is_active', true);
        }

        if (! $user->isManager()) {
            $spaceTokens = $user->spaces()
                ->where('is_active', true)
                ->pluck('workflow_spaces.id')
                ->map(fn ($id) => "space:{$id}")
                ->all();

            $visibleTokens = array_merge(['all'], $spaceTokens);
            if ($user->dept !== null && $user->dept !== '') {
                $visibleTokens[] = "dept:{$user->dept}";
            }

            $query->whereIn('visibility', $visibleTokens);
        }

        if ($request->filled('category') && $request->query('category') !== 'all') {
            $query->where('category', (string) $request->query('category'));
        }

        return response()->json([
            'data' => $query->orderByDesc('id')->get(),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $aliases = [];
        if (! $request->has('category') && $request->has('cat')) {
            $aliases['category'] = $request->input('cat');
        }
        if (! $request->has('visibility') && $request->has('vis')) {
            $aliases['visibility'] = $request->input('vis');
        }
        if (! $request->has('description') && $request->has('desc')) {
            $aliases['description'] = $request->input('desc');
        }
        if ($aliases !== []) {
            $request->merge($aliases);
        }

        $validated = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'category' => ['required', 'string', 'max:80'],
            'url' => ['required', 'string', 'max:1000', 'starts_with:https://'],
            'description' => ['nullable', 'string'],
            'visibility' => ['nullable', 'string', 'max:120'],
        ], [
            'url.starts_with' => 'Fournir un lien HTTPS valide (commençant par https://).',
        ]);

        $resource = WorkflowResource::query()->create([
            'title' => trim((string) $validated['title']),
            'category' => trim((string) $validated['category']),
            'url' => trim((string) $validated['url']),
            'description' => isset($validated['description']) ? trim((string) $validated['description']) : null,
            'visibility' => $validated['visibility'] ?? 'all',
            'is_active' => true,
            'created_by' => $request->user()->id,
        ]);

        $resource->load('creator:id,name');

        return response()->json([
            'message' => 'Ressource ajoutée au Drive interne.',
            'data' => $resource,
        ], 201);
    }

    public function disable(WorkflowResource $resource): JsonResponse
    {
        $resource->update(['is_active' => false]);

        return response()->json([
            'message' => 'Ressource retirée.',
            'data' => $resource->fresh('creator:id,name'),
        ]);
    }
}
