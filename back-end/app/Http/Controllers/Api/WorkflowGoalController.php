<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Models\WorkflowGoal;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class WorkflowGoalController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $weekIso = (string) $request->query('week_iso', now()->startOfWeek()->toDateString());
        $user = $request->user();

        $query = WorkflowGoal::query()
            ->with('updater:id,name')
            ->whereDate('week_iso', $weekIso);

        if (! $user->isManager()) {
            $scopes = array_filter(['Global', $user->dept]);
            $query->whereIn('scope', $scopes);
        } elseif ($request->filled('scope')) {
            $query->where('scope', (string) $request->query('scope'));
        }

        return response()->json([
            'week_iso' => $weekIso,
            'data' => $query->orderBy('id')->get(),
        ]);
    }

    public function upsert(Request $request): JsonResponse
    {
        $validScopes = array_merge(['Global'], User::DEPARTMENTS);

        $validated = $request->validate([
            'week_iso' => ['nullable', 'date'],
            'scope' => ['required', Rule::in($validScopes)],
            'body' => ['required', 'string'],
        ]);

        $weekIso = (string) ($validated['week_iso'] ?? now()->startOfWeek()->toDateString());

        $goal = WorkflowGoal::query()->updateOrCreate(
            ['week_iso' => $weekIso, 'scope' => $validated['scope']],
            ['body' => trim((string) $validated['body']), 'updated_by' => $request->user()->id]
        );

        $goal->load('updater:id,name');

        return response()->json([
            'message' => "Objectif \"{$goal->scope}\" enregistré.",
            'data' => $goal,
        ]);
    }
}
