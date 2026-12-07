<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Models\WorkflowSpace;
use App\Models\WorkflowTask;
use App\Models\WorkflowTemplate;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class WorkflowTemplateController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = WorkflowTemplate::query()->with(['user:id,name,dept', 'spaces:id,kind,name,is_active']);

        if (! $request->boolean('include_inactive', false)) {
            $query->where('is_active', true);
        }

        return response()->json([
            'data' => $query->orderBy('id')->get(),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        if (! $request->has('space_ids') && $request->has('sp')) {
            $request->merge(['space_ids' => $request->input('sp')]);
        }
        if (! $request->has('user_id') && $request->has('uid')) {
            $request->merge(['user_id' => $request->input('uid')]);
        }

        $validated = $request->validate([
            'user_id' => ['required', 'integer', Rule::exists('users', 'id')->where('role', 'team')->where('is_active', true)],
            'title' => ['required', 'string', 'max:255'],
            'detail' => ['nullable', 'string'],
            'space_ids' => ['nullable', 'array'],
            'space_ids.*' => ['integer', 'exists:workflow_spaces,id'],
        ]);

        $spaceIds = array_values(array_unique(array_map('intval', $validated['space_ids'] ?? [])));

        if ($error = $this->verifyCollaboratorSpaces((int) $validated['user_id'], $spaceIds)) {
            return response()->json(['message' => $error], 422);
        }

        $template = DB::transaction(function () use ($validated, $spaceIds): WorkflowTemplate {
            $tpl = WorkflowTemplate::query()->create([
                'user_id' => $validated['user_id'],
                'title' => trim((string) $validated['title']),
                'detail' => isset($validated['detail']) ? trim((string) $validated['detail']) : null,
                'is_active' => true,
            ]);

            $tpl->spaces()->sync($spaceIds);

            return $tpl->load(['user:id,name,dept', 'spaces:id,kind,name']);
        });

        return response()->json([
            'message' => 'Modèle récurrent créé.',
            'data' => $template,
        ], 201);
    }

    public function disable(WorkflowTemplate $template): JsonResponse
    {
        $template->update(['is_active' => false]);

        return response()->json([
            'message' => 'Modèle désactivé.',
            'data' => $template->fresh(['user:id,name,dept', 'spaces:id,kind,name']),
        ]);
    }

    /**
     * Generate missing weekly tasks from active recurring templates for active collaborators.
     */
    public function generateWeekly(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'week_iso' => ['nullable', 'date'],
        ]);

        $weekDate = Carbon::parse($validated['week_iso'] ?? now()->startOfWeek()->toDateString())->startOfWeek();
        $weekIso = $weekDate->toDateString();
        $dueFriday = $weekDate->copy()->addDays(4)->toDateString();

        $createdTasks = DB::transaction(function () use ($weekIso, $dueFriday): array {
            $activeUsers = User::query()
                ->where('role', 'team')
                ->where('is_active', true)
                ->pluck('id')
                ->all();

            $existingTemplateIds = WorkflowTask::query()
                ->whereDate('week_iso', $weekIso)
                ->whereNotNull('template_id')
                ->pluck('template_id')
                ->all();

            $templates = WorkflowTemplate::query()
                ->where('is_active', true)
                ->whereIn('user_id', $activeUsers)
                ->whereNotIn('id', $existingTemplateIds)
                ->with(['spaces' => fn ($q) => $q->where('is_active', true)->with('members:id')])
                ->get();

            $generated = [];

            foreach ($templates as $tpl) {
                $validSpaceIds = $tpl->spaces
                    ->filter(fn (WorkflowSpace $sp) => $sp->members->contains('id', $tpl->user_id))
                    ->pluck('id')
                    ->all();

                $task = WorkflowTask::query()->create([
                    'week_iso' => $weekIso,
                    'user_id' => $tpl->user_id,
                    'template_id' => $tpl->id,
                    'title' => $tpl->title,
                    'detail' => $tpl->detail,
                    'due_date' => $dueFriday,
                    'status' => 'todo',
                ]);

                if ($validSpaceIds !== []) {
                    $task->spaces()->sync($validSpaceIds);
                }

                $generated[] = $task->load(['user:id,name,dept', 'spaces:id,kind,name']);
            }

            return $generated;
        });

        $count = count($createdTasks);

        return response()->json([
            'message' => "{$count} action(s) générée(s) pour cette semaine.",
            'count' => $count,
            'data' => $createdTasks,
        ]);
    }
}
