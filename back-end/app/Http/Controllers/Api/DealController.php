<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\DealRequest;
use App\Models\CrmActivity;
use App\Models\CrmDeal;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class DealController extends Controller
{
    /**
     * List CRM pipeline deals with filtering, sorting, pagination, and pipeline metrics.
     */
    public function index(Request $request): JsonResponse
    {
        $stage = $request->query('stage');
        $owner = $request->query('owner');
        $search = $request->query('search', $request->query('q'));
        $sort = (string) $request->query('sort', 'date');
        $perPage = $this->resolvePerPage($request, 50);

        $query = CrmDeal::query()
            ->with('client:id,name,ice')
            ->filter(
                is_string($stage) ? $stage : null,
                is_string($owner) ? $owner : null,
                is_string($search) ? $search : null,
            );

        match ($sort) {
            'value' => $query->orderByDesc('value')->orderByDesc('id'),
            'probability' => $query->orderByDesc('probability')->orderByDesc('id'),
            'company' => $query->orderBy('company'),
            default => $query->orderByDesc('updated_at')->orderByDesc('id'),
        };

        $deals = $query->paginate($perPage);

        return response()->json([
            'data' => $deals->items(),
            'meta' => [
                'current_page' => $deals->currentPage(),
                'last_page' => $deals->lastPage(),
                'per_page' => $deals->perPage(),
                'total' => $deals->total(),
                'summary' => $this->buildSummary(),
            ],
        ]);
    }

    /**
     * Create a new pipeline deal and auto-link matching CRM client when client_id is omitted.
     */
    public function store(DealRequest $request): JsonResponse
    {
        $attributes = $this->prepareAttributes($request->validated(), true);
        $deal = CrmDeal::query()->create($attributes);
        $deal->load('client:id,name,ice');

        CrmActivity::record(
            'Nouvelle opportunité',
            $deal->company.' · '.number_format((float) $deal->value, 0, ',', ' ').' MAD',
            'blue',
            'quote'
        );

        return response()->json([
            'message' => 'Opportunité créée avec succès.',
            'data' => $deal,
        ], 201);
    }

    /**
     * Display a single pipeline deal with its optional linked client.
     */
    public function show(CrmDeal $deal): JsonResponse
    {
        $deal->load('client:id,name,ice');

        return response()->json([
            'data' => $deal,
        ]);
    }

    /**
     * Update an existing pipeline deal.
     */
    public function update(DealRequest $request, CrmDeal $deal): JsonResponse
    {
        $attributes = $this->prepareAttributes($request->validated(), false, $deal);
        $deal->update($attributes);

        return response()->json([
            'message' => 'Opportunité mise à jour avec succès.',
            'data' => $deal->fresh(['client:id,name,ice']),
        ]);
    }

    /**
     * Move a pipeline deal to a new Kanban stage, resetting days_in_stage and syncing probability.
     */
    public function moveStage(Request $request, CrmDeal $deal): JsonResponse
    {
        $validated = $request->validate([
            'stage' => ['required', Rule::in(array_keys(CrmDeal::STAGE_PROBABILITIES))],
            'probability' => ['nullable', 'integer', 'min:0', 'max:100'],
            'days_in_stage' => ['nullable', 'integer', 'min:0'],
        ], [
            'stage.required' => 'La nouvelle étape du pipeline est obligatoire.',
            'stage.in' => 'L’étape du pipeline doit être valide (prospect, qualifie, proposition, negociation, gagne, perdu).',
        ]);

        $stage = (string) $validated['stage'];

        $deal->update([
            'stage' => $stage,
            'days_in_stage' => $validated['days_in_stage'] ?? 0,
            'probability' => $validated['probability'] ?? CrmDeal::defaultProbabilityForStage($stage),
        ]);

        return response()->json([
            'message' => 'Opportunité déplacée avec succès.',
            'data' => $deal->fresh(['client:id,name,ice']),
        ]);
    }

    /**
     * Delete a pipeline deal.
     */
    public function destroy(CrmDeal $deal): JsonResponse
    {
        $deal->delete();

        return response()->json([
            'message' => 'Opportunité supprimée avec succès.',
        ]);
    }

    /**
     * Normalize non-null numeric defaults, stage probability sync, and client lookup.
     *
     * @param  array<string, mixed>  $validated
     * @return array<string, mixed>
     */
    private function prepareAttributes(array $validated, bool $isCreate, ?CrmDeal $existing = null): array
    {
        $validated = $this->applyColumnDefaults($validated, [
            'value' => 0,
            'days_in_stage' => 0,
        ], $isCreate);

        if ($isCreate && (! array_key_exists('client_id', $validated) || $validated['client_id'] === null) && isset($validated['company'])) {
            $validated['client_id'] = $this->resolveClientIdByName((string) $validated['company']);
        }

        $stage = isset($validated['stage']) ? (string) $validated['stage'] : $existing?->stage;
        $stageChanged = ! $isCreate && $existing !== null && isset($validated['stage']) && $validated['stage'] !== $existing->stage;

        if ($stageChanged && ! array_key_exists('days_in_stage', $validated)) {
            $validated['days_in_stage'] = 0;
        }

        $needsStageProbability = ($isCreate && (! array_key_exists('probability', $validated) || $validated['probability'] === null))
            || ($stageChanged && ! array_key_exists('probability', $validated))
            || (array_key_exists('probability', $validated) && $validated['probability'] === null);

        if ($needsStageProbability && $stage !== null) {
            $validated['probability'] = CrmDeal::defaultProbabilityForStage($stage);
        }

        return $validated;
    }

    /**
     * Compute per-stage counts, pipeline value, weighted forecast, and win conversion rate in 1 query.
     *
     * @return array{
     *     stage_counts: array<string, int>,
     *     total_pipeline: float,
     *     weighted_pipeline: float,
     *     negotiation_total: float,
     *     won_count: int,
     *     conversion_rate: int
     * }
     */
    private function buildSummary(): array
    {
        $counts = ['all' => 0];
        foreach (array_keys(CrmDeal::STAGE_PROBABILITIES) as $stage) {
            $counts[$stage] = 0;
        }

        $totalPipeline = 0.0;
        $weightedPipeline = 0.0;
        $negotiationTotal = 0.0;

        $rows = CrmDeal::query()
            ->selectRaw('stage, COUNT(*) as total_count, COALESCE(SUM(value), 0) as total_value, COALESCE(SUM(value * probability / 100), 0) as weighted_value')
            ->groupBy('stage')
            ->get();

        foreach ($rows as $row) {
            $count = (int) $row->total_count;
            $stageValue = (float) $row->total_value;

            $counts[$row->stage] = $count;
            $counts['all'] += $count;

            if ($row->stage !== 'perdu') {
                $totalPipeline += $stageValue;
                $weightedPipeline += (float) $row->weighted_value;
            }

            if ($row->stage === 'negociation') {
                $negotiationTotal = $stageValue;
            }
        }

        $wonCount = $counts['gagne'];
        $conversionRate = $counts['all'] > 0
            ? (int) round(($wonCount / $counts['all']) * 100)
            : 0;

        return [
            'stage_counts' => $counts,
            'total_pipeline' => round($totalPipeline, 2),
            'weighted_pipeline' => round($weightedPipeline, 2),
            'negotiation_total' => round($negotiationTotal, 2),
            'won_count' => $wonCount,
            'conversion_rate' => $conversionRate,
        ];
    }
}
