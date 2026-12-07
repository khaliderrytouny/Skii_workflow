<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\CampaignRequest;
use App\Models\CrmActivity;
use App\Models\CrmCampaign;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CampaignController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $platform = $request->query('platform');
        $status = $request->query('status');
        $search = $request->query('search', $request->query('q'));

        $query = CrmCampaign::query()->with('client:id,name,ice');

        if (is_string($platform) && $platform !== '' && $platform !== 'all') {
            $query->where('platform', $platform);
        }

        if (is_string($status) && $status !== '' && $status !== 'all') {
            $query->where('status', $status);
        }

        if (is_string($search) && trim($search) !== '') {
            $term = '%'.trim($search).'%';
            $query->where(function ($sub) use ($term): void {
                $sub->where('name', 'like', $term)
                    ->orWhere('client_name', 'like', $term);
            });
        }

        $campaigns = $query->orderByDesc('id')->paginate($this->resolvePerPage($request, 20));

        return response()->json([
            'data' => $campaigns->items(),
            'meta' => [
                'current_page' => $campaigns->currentPage(),
                'last_page' => $campaigns->lastPage(),
                'per_page' => $campaigns->perPage(),
                'total' => $campaigns->total(),
                'summary' => $this->buildSummary(),
            ],
        ]);
    }

    public function store(CampaignRequest $request): JsonResponse
    {
        $attributes = $this->applyColumnDefaults($request->validated(), [
            'budget' => 0,
            'spent' => 0,
            'impressions' => 0,
            'clicks' => 0,
            'conversions' => 0,
            'roas' => 0,
            'status' => 'active',
        ], true);

        if (empty($attributes['client_id']) && isset($attributes['client_name'])) {
            $attributes['client_id'] = $this->resolveClientIdByName((string) $attributes['client_name']);
        }

        $campaign = CrmCampaign::query()->create($attributes);
        $campaign->load('client:id,name,ice');

        CrmActivity::record('Campagne lancée', "{$campaign->name} ({$campaign->platform})", 'amber', 'campaign');

        return response()->json([
            'message' => "Campagne \"{$campaign->name}\" lancée.",
            'data' => $campaign,
        ], 201);
    }

    public function show(CrmCampaign $campaign): JsonResponse
    {
        $campaign->load('client:id,name,ice');

        return response()->json(['data' => $campaign]);
    }

    public function update(CampaignRequest $request, CrmCampaign $campaign): JsonResponse
    {
        $attributes = $this->applyColumnDefaults($request->validated(), [
            'budget' => 0,
            'spent' => 0,
            'impressions' => 0,
            'clicks' => 0,
            'conversions' => 0,
            'roas' => 0,
            'status' => 'active',
        ], false);

        $campaign->update($attributes);

        return response()->json([
            'message' => 'Campagne mise à jour.',
            'data' => $campaign->fresh(['client:id,name,ice']),
        ]);
    }

    public function toggleStatus(CrmCampaign $campaign): JsonResponse
    {
        $nextStatus = $campaign->status === 'active' ? 'paused' : 'active';
        $campaign->update(['status' => $nextStatus]);

        return response()->json([
            'message' => 'Statut campagne mis à jour.',
            'data' => $campaign->fresh(['client:id,name,ice']),
        ]);
    }

    public function destroy(CrmCampaign $campaign): JsonResponse
    {
        $campaign->delete();

        return response()->json(['message' => 'Campagne supprimée.']);
    }

    /**
     * @return array{total_budget: float, total_spent: float, impressions: int, clicks: int, conversions: int, avg_roas: float}
     */
    private function buildSummary(): array
    {
        $agg = CrmCampaign::query()
            ->selectRaw('COALESCE(SUM(budget), 0) as total_budget, COALESCE(SUM(spent), 0) as total_spent, COALESCE(SUM(impressions), 0) as impressions, COALESCE(SUM(clicks), 0) as clicks, COALESCE(SUM(conversions), 0) as conversions, COALESCE(AVG(roas), 0) as avg_roas')
            ->first();

        return [
            'total_budget' => round((float) ($agg?->total_budget ?? 0), 2),
            'total_spent' => round((float) ($agg?->total_spent ?? 0), 2),
            'impressions' => (int) ($agg?->impressions ?? 0),
            'clicks' => (int) ($agg?->clicks ?? 0),
            'conversions' => (int) ($agg?->conversions ?? 0),
            'avg_roas' => round((float) ($agg?->avg_roas ?? 0), 2),
        ];
    }
}
