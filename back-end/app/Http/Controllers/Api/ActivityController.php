<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\CrmActivity;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ActivityController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $limit = max(1, min((int) $request->query('limit', 15), 50));

        $activities = CrmActivity::query()
            ->orderByDesc('id')
            ->limit($limit)
            ->get();

        return response()->json(['data' => $activities]);
    }
}
