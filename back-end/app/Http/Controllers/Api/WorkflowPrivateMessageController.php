<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Models\WorkflowPrivateMessage;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class WorkflowPrivateMessageController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        $query = WorkflowPrivateMessage::query()
            ->with(['collaborator:id,name,dept', 'sender:id,name,role']);

        if ($user->role === 'team') {
            $query->where('collaborator_id', $user->id);
        } elseif ($request->filled('collaborator_id') && ctype_digit((string) $request->query('collaborator_id'))) {
            $query->where('collaborator_id', (int) $request->query('collaborator_id'));
        }

        return response()->json([
            'data' => $query->orderBy('id')->get(),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $actor = $request->user();

        $validated = $request->validate([
            'collaborator_id' => ['nullable', 'integer'],
            'body' => ['required', 'string'],
        ]);

        $targetId = $actor->role === 'team'
            ? $actor->id
            : (int) ($validated['collaborator_id'] ?? 0);

        $isValidCollaborator = User::query()
            ->where('id', $targetId)
            ->where('role', 'team')
            ->where('is_active', true)
            ->exists();

        if (! $isValidCollaborator) {
            return response()->json(['message' => 'Destinataire collaborateur invalide.'], 422);
        }

        $msg = WorkflowPrivateMessage::query()->create([
            'collaborator_id' => $targetId,
            'from_user_id' => $actor->id,
            'body' => trim((string) $validated['body']),
        ]);

        $msg->load(['collaborator:id,name,dept', 'sender:id,name,role']);

        return response()->json([
            'message' => 'Message privé envoyé.',
            'data' => $msg,
        ], 201);
    }
}
