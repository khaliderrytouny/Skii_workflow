<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\CrmDailyTask;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class DailyTaskController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = CrmDailyTask::query();

        if ($request->filled('task_date')) {
            $query->whereDate('task_date', (string) $request->query('task_date'));
        }

        if ($request->has('done')) {
            $query->where('done', filter_var($request->query('done'), FILTER_VALIDATE_BOOLEAN));
        }

        $tasks = $query->orderBy('done')->orderByDesc('id')->get();

        return response()->json(['data' => $tasks]);
    }

    public function store(Request $request): JsonResponse
    {
        if (! $request->has('scheduled_time') && $request->has('time')) {
            $request->merge(['scheduled_time' => $request->input('time')]);
        }

        $validated = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'assignee' => ['required', 'string', 'max:120'],
            'scheduled_time' => ['nullable', 'string', 'max:20'],
            'priority' => ['nullable', Rule::in(CrmDailyTask::PRIORITIES)],
            'done' => ['nullable', 'boolean'],
            'task_date' => ['nullable', 'date'],
        ]);

        $attributes = $this->applyColumnDefaults($validated, [
            'scheduled_time' => now()->format('H:i'),
            'priority' => 'med',
            'done' => false,
            'task_date' => now()->toDateString(),
        ], true);

        $task = CrmDailyTask::query()->create($attributes);

        return response()->json([
            'message' => 'Tâche ajoutée pour aujourd’hui.',
            'data' => $task,
        ], 201);
    }

    public function update(Request $request, CrmDailyTask $dailyTask): JsonResponse
    {
        if (! $request->has('scheduled_time') && $request->has('time')) {
            $request->merge(['scheduled_time' => $request->input('time')]);
        }

        $validated = $request->validate([
            'title' => ['sometimes', 'required', 'string', 'max:255'],
            'assignee' => ['sometimes', 'required', 'string', 'max:120'],
            'scheduled_time' => ['nullable', 'string', 'max:20'],
            'priority' => ['nullable', Rule::in(CrmDailyTask::PRIORITIES)],
            'done' => ['nullable', 'boolean'],
            'task_date' => ['nullable', 'date'],
        ]);

        $attributes = $this->applyColumnDefaults($validated, [
            'priority' => 'med',
            'done' => false,
        ], false);

        $dailyTask->update($attributes);

        return response()->json([
            'message' => 'Tâche quotidienne mise à jour.',
            'data' => $dailyTask->fresh(),
        ]);
    }

    public function toggle(CrmDailyTask $dailyTask): JsonResponse
    {
        $dailyTask->update(['done' => ! $dailyTask->done]);

        return response()->json([
            'message' => $dailyTask->done ? 'Tâche marquée comme terminée.' : 'Tâche réouverte.',
            'data' => $dailyTask->fresh(),
        ]);
    }

    public function destroy(CrmDailyTask $dailyTask): JsonResponse
    {
        $dailyTask->delete();

        return response()->json(['message' => 'Tâche quotidienne supprimée.']);
    }
}
