<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\ProjectRequest;
use App\Models\CrmActivity;
use App\Models\CrmProject;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ProjectController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $status = $request->query('status');
        $search = $request->query('search', $request->query('q'));

        $query = CrmProject::query()->with('client:id,name,ice');

        if (is_string($status) && $status !== '' && $status !== 'all') {
            $query->where('status', $status);
        }

        if (is_string($search) && trim($search) !== '') {
            $term = '%'.trim($search).'%';
            $query->where(function ($sub) use ($term): void {
                $sub->where('code', 'like', $term)
                    ->orWhere('title', 'like', $term)
                    ->orWhere('client_name', 'like', $term)
                    ->orWhere('service', 'like', $term);
            });
        }

        $projects = $query->orderByDesc('id')->paginate($this->resolvePerPage($request, 20));

        return response()->json([
            'data' => $projects->items(),
            'meta' => [
                'current_page' => $projects->currentPage(),
                'last_page' => $projects->lastPage(),
                'per_page' => $projects->perPage(),
                'total' => $projects->total(),
            ],
        ]);
    }

    public function store(ProjectRequest $request): JsonResponse
    {
        $attributes = $this->applyColumnDefaults($request->validated(), [
            'team' => [],
            'progress' => 0,
            'budget' => 0,
            'status' => 'active',
        ], true);

        if (empty($attributes['code'])) {
            $attributes['code'] = $this->nextSequentialCode('crm_projects', 'code', 'PRJ-', 124);
        }

        if (empty($attributes['client_id']) && isset($attributes['client_name'])) {
            $attributes['client_id'] = $this->resolveClientIdByName((string) $attributes['client_name']);
        }

        $project = CrmProject::query()->create($attributes);
        $project->load('client:id,name,ice');

        CrmActivity::record('Nouveau projet', "{$project->title} · {$project->client_name}", 'green', 'project');

        return response()->json([
            'message' => 'Projet créé avec succès.',
            'data' => $project,
        ], 201);
    }

    public function show(CrmProject $project): JsonResponse
    {
        $project->load('client:id,name,ice');

        return response()->json(['data' => $project]);
    }

    public function update(ProjectRequest $request, CrmProject $project): JsonResponse
    {
        $attributes = $this->applyColumnDefaults($request->validated(), [
            'team' => [],
            'progress' => 0,
            'budget' => 0,
            'status' => 'active',
        ], false);

        if (array_key_exists('team', $attributes) && is_array($attributes['team'])) {
            $attributes['team'] = array_values($attributes['team']);
        }

        $project->update($attributes);

        return response()->json([
            'message' => 'Projet mis à jour avec succès.',
            'data' => $project->fresh(['client:id,name,ice']),
        ]);
    }

    public function destroy(CrmProject $project): JsonResponse
    {
        $project->delete();

        return response()->json(['message' => 'Projet supprimé avec succès.']);
    }
}
