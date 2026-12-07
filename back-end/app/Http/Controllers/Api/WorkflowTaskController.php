<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\WorkflowTask;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class WorkflowTaskController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        $weekIso = $request->query('week_iso');
        $status = $request->query('status');
        $dept = $request->query('dept');
        $spaceId = $request->query('space_id');

        $query = WorkflowTask::query()
            ->with(['user:id,name,email,role,dept', 'validator:id,name,role', 'spaces:id,kind,name']);

        if (is_string($weekIso) && $weekIso !== '') {
            $query->whereDate('week_iso', $weekIso);
        }

        if (is_string($status) && $status !== '' && $status !== 'all') {
            $query->where('status', $status);
        }

        if (is_string($spaceId) && ctype_digit($spaceId)) {
            $query->whereHas('spaces', fn ($q) => $q->where('workflow_spaces.id', (int) $spaceId));
        }

        if (! $user->isManager()) {
            $query->where('user_id', $user->id);
        } else {
            if ($request->filled('user_id') && ctype_digit((string) $request->query('user_id'))) {
                $query->where('user_id', (int) $request->query('user_id'));
            }
            if (is_string($dept) && $dept !== '' && $dept !== 'all') {
                $query->whereHas('user', fn ($q) => $q->where('dept', $dept));
            }
        }

        return response()->json([
            'data' => $query->orderBy('due_date')->orderByDesc('id')->get(),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        if (! $request->has('user_id') && $request->has('uid')) {
            $request->merge(['user_id' => $request->input('uid')]);
        }
        if (! $request->has('space_ids') && $request->has('sp')) {
            $request->merge(['space_ids' => $request->input('sp')]);
        }
        if (! $request->has('due_date') && $request->has('due')) {
            $request->merge(['due_date' => $request->input('due')]);
        }

        $validated = $request->validate([
            'week_iso' => ['nullable', 'date'],
            'user_id' => ['required', 'integer', Rule::exists('users', 'id')->where('role', 'team')->where('is_active', true)],
            'title' => ['required', 'string', 'max:255'],
            'detail' => ['nullable', 'string'],
            'due_date' => ['required', 'date'],
            'space_ids' => ['nullable', 'array'],
            'space_ids.*' => ['integer', 'exists:workflow_spaces,id'],
        ]);

        $spaceIds = array_values(array_unique(array_map('intval', $validated['space_ids'] ?? [])));

        if ($error = $this->verifyCollaboratorSpaces((int) $validated['user_id'], $spaceIds)) {
            return response()->json(['message' => $error], 422);
        }

        $weekIso = (string) ($validated['week_iso'] ?? now()->startOfWeek()->toDateString());

        $task = DB::transaction(function () use ($validated, $weekIso, $spaceIds): WorkflowTask {
            $task = WorkflowTask::query()->create([
                'week_iso' => $weekIso,
                'user_id' => $validated['user_id'],
                'title' => trim((string) $validated['title']),
                'detail' => isset($validated['detail']) ? trim((string) $validated['detail']) : null,
                'due_date' => $validated['due_date'],
                'status' => 'todo',
            ]);

            $task->spaces()->sync($spaceIds);

            return $task->load(['user:id,name,email,role,dept', 'spaces:id,kind,name']);
        });

        return response()->json([
            'message' => 'Action clé attribuée.',
            'data' => $task,
        ], 201);
    }

    public function updateSpaces(Request $request, WorkflowTask $task): JsonResponse
    {
        if (! $request->has('space_ids') && $request->has('sp')) {
            $request->merge(['space_ids' => $request->input('sp')]);
        }

        $validated = $request->validate([
            'space_ids' => ['required', 'array'],
            'space_ids.*' => ['integer', 'exists:workflow_spaces,id'],
        ]);

        $spaceIds = array_values(array_unique(array_map('intval', $validated['space_ids'])));

        if ($error = $this->verifyCollaboratorSpaces($task->user_id, $spaceIds)) {
            return response()->json(['message' => $error], 422);
        }

        $task->spaces()->sync($spaceIds);

        return response()->json([
            'message' => 'Associations mises à jour.',
            'data' => $task->fresh(['user:id,name,email,role,dept', 'spaces:id,kind,name']),
        ]);
    }

    /**
     * Collaborator updates progress or submits a task for validation review.
     */
    public function submit(Request $request, WorkflowTask $task): JsonResponse
    {
        $user = $request->user();

        if ($task->user_id !== $user->id || $task->status === 'done') {
            return response()->json(['message' => 'Action introuvable ou déjà validée.'], 403);
        }

        $validated = $request->validate([
            'links' => ['nullable', 'string'],
            'note' => ['nullable', 'string'],
            'review' => ['nullable', 'boolean'],
            'status' => ['nullable', Rule::in(['todo', 'doing', 'blocked', 'review'])],
        ]);

        $nextStatus = ($validated['review'] ?? false)
            ? 'review'
            : ($validated['status'] ?? $task->status);

        $task->update([
            'status' => $nextStatus,
            'links' => array_key_exists('links', $validated) ? trim((string) ($validated['links'] ?? '')) : $task->links,
            'note' => array_key_exists('note', $validated) ? trim((string) ($validated['note'] ?? '')) : $task->note,
        ]);

        return response()->json([
            'message' => $nextStatus === 'review' ? 'Action soumise pour validation.' : 'Progression enregistrée.',
            'data' => $task->fresh(['user:id,name,email,role,dept', 'spaces:id,kind,name']),
        ]);
    }

    /**
     * Enforce strict validation ownership: CEO validates Développement; RO validates other poles.
     */
    public function validateTask(Request $request, WorkflowTask $task): JsonResponse
    {
        $actor = $request->user();
        $task->load('user');

        if (! $actor->canValidateDepartment($task->user?->dept)) {
            return response()->json(['message' => 'Validation non autorisée pour votre rôle.'], 403);
        }

        if ($task->status !== 'review') {
            return response()->json(['message' => 'Seule une action en statut review peut être validée.'], 422);
        }

        $validated = $request->validate([
            'status' => ['required', Rule::in(['done', 'correction'])],
            'feedback' => ['nullable', 'required_if:status,correction', 'string'],
        ], [
            'feedback.required_if' => 'Un commentaire est requis lors d’une demande de correction.',
        ]);

        $task->update([
            'status' => $validated['status'],
            'feedback' => isset($validated['feedback']) ? trim((string) $validated['feedback']) : null,
            'validated_by' => $actor->id,
            'validated_at' => now(),
        ]);

        return response()->json([
            'message' => $validated['status'] === 'done' ? 'Action validée.' : 'Demande de correction envoyée.',
            'data' => $task->fresh(['user:id,name,email,role,dept', 'validator:id,name,role', 'spaces:id,kind,name']),
        ]);
    }

    public function destroy(WorkflowTask $task): JsonResponse
    {
        $task->delete();

        return response()->json(['message' => 'Action supprimée.']);
    }
}
