<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\CrmKanbanTask;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class KanbanTaskController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $column = $request->query('column_name', $request->query('column'));
        $priority = $request->query('priority');
        $search = $request->query('search', $request->query('q'));

        $query = CrmKanbanTask::query()->with('client:id,name,ice');

        if (is_string($column) && $column !== '' && $column !== 'all') {
            $query->where('column_name', $column);
        }

        if (is_string($priority) && $priority !== '' && $priority !== 'all') {
            $query->where('priority', $priority);
        }

        if (is_string($search) && trim($search) !== '') {
            $term = '%'.trim($search).'%';
            $query->where(function ($sub) use ($term): void {
                $sub->where('title', 'like', $term)
                    ->orWhere('client_name', 'like', $term)
                    ->orWhere('assignee', 'like', $term);
            });
        }

        $tasks = $query->orderByDesc('id')->paginate($this->resolvePerPage($request, 50));

        return response()->json([
            'data' => $tasks->items(),
            'meta' => [
                'current_page' => $tasks->currentPage(),
                'last_page' => $tasks->lastPage(),
                'per_page' => $tasks->perPage(),
                'total' => $tasks->total(),
            ],
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $this->validateTask($request, false);

        if (empty($validated['client_id'])) {
            $validated['client_id'] = $this->resolveClientIdByName((string) $validated['client_name']);
        }

        $task = CrmKanbanTask::query()->create($validated);
        $task->load('client:id,name,ice');

        return response()->json([
            'message' => 'Tâche ajoutée au Kanban.',
            'data' => $task,
        ], 201);
    }

    public function show(CrmKanbanTask $kanbanTask): JsonResponse
    {
        $kanbanTask->load('client:id,name,ice');

        return response()->json(['data' => $kanbanTask]);
    }

    public function update(Request $request, CrmKanbanTask $kanbanTask): JsonResponse
    {
        $validated = $this->validateTask($request, $request->isMethod('patch'));
        $kanbanTask->update($validated);

        return response()->json([
            'message' => 'Tâche Kanban mise à jour.',
            'data' => $kanbanTask->fresh(['client:id,name,ice']),
        ]);
    }

    public function moveColumn(Request $request, CrmKanbanTask $kanbanTask): JsonResponse
    {
        $columnInput = $request->input('column_name', $request->input('column'));
        $request->merge(['column_name' => $columnInput]);

        $validated = $request->validate([
            'column_name' => ['required', Rule::in(CrmKanbanTask::COLUMNS)],
        ]);

        $kanbanTask->update(['column_name' => $validated['column_name']]);

        return response()->json([
            'message' => 'Tâche déplacée.',
            'data' => $kanbanTask->fresh(['client:id,name,ice']),
        ]);
    }

    public function destroy(CrmKanbanTask $kanbanTask): JsonResponse
    {
        $kanbanTask->delete();

        return response()->json(['message' => 'Tâche supprimée.']);
    }

    /**
     * @return array<string, mixed>
     */
    private function validateTask(Request $request, bool $isPatch): array
    {
        $aliases = [];
        if (! $request->has('client_name') && $request->has('clientName')) {
            $aliases['client_name'] = $request->input('clientName');
        }
        if (! $request->has('column_name') && $request->has('column')) {
            $aliases['column_name'] = $request->input('column');
        }
        if (! $request->has('due_date') && $request->has('dueDate')) {
            $aliases['due_date'] = $request->input('dueDate');
        }
        if (! $request->has('client_id') && $request->has('clientId')) {
            $aliases['client_id'] = $request->input('clientId');
        }
        if ($aliases !== []) {
            $request->merge($aliases);
        }

        $req = $isPatch ? 'sometimes|required' : 'required';

        $validated = $request->validate([
            'client_id' => ['nullable', 'integer', 'exists:crm_clients,id'],
            'title' => [$req, 'string', 'max:255'],
            'client_name' => [$req, 'string', 'max:255'],
            'service' => [$req, 'string', 'max:100'],
            'priority' => ['nullable', Rule::in(CrmKanbanTask::PRIORITIES)],
            'column_name' => ['nullable', Rule::in(CrmKanbanTask::COLUMNS)],
            'assignee' => [$req, 'string', 'max:120'],
            'due_date' => ['nullable', 'string', 'max:50'],
        ]);

        return $this->applyColumnDefaults($validated, [
            'priority' => 'med',
            'column_name' => 'todo',
        ], ! $isPatch);
    }
}
