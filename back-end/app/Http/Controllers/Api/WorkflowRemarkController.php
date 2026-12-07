<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\WorkflowRemark;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class WorkflowRemarkController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        $weekIso = (string) $request->query('week_iso', now()->startOfWeek()->toDateString());

        $query = WorkflowRemark::query()
            ->with('user:id,name,dept')
            ->whereDate('week_iso', $weekIso);

        if (! $user->isManager()) {
            $query->where('user_id', $user->id);
        }

        return response()->json([
            'week_iso' => $weekIso,
            'data' => $query->orderBy('id')->get(),
        ]);
    }

    public function upsert(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'week_iso' => ['nullable', 'date'],
            'body' => ['required', 'string'],
        ]);

        $weekIso = (string) ($validated['week_iso'] ?? now()->startOfWeek()->toDateString());
        $user = $request->user();

        $remark = WorkflowRemark::query()->updateOrCreate(
            ['week_iso' => $weekIso, 'user_id' => $user->id],
            ['body' => trim((string) $validated['body'])]
        );

        $remark->load('user:id,name,dept');

        return response()->json([
            'message' => 'Analyse hebdomadaire enregistrée.',
            'data' => $remark,
        ]);
    }
}
