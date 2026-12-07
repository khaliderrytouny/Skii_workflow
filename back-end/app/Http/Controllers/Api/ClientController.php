<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\ClientRequest;
use App\Models\CrmActivity;
use App\Models\CrmClient;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ClientController extends Controller
{
    /**
     * List CRM clients with optional status, sector, search filtering, sorting, and pagination.
     */
    public function index(Request $request): JsonResponse
    {
        $status = $request->query('status');
        $sector = $request->query('sector');
        $search = $request->query('search', $request->query('q'));
        $sort = (string) $request->query('sort', 'revenue');
        $perPage = $this->resolvePerPage($request, 15);

        $query = CrmClient::query()->filter(
            is_string($status) ? $status : null,
            is_string($sector) ? $sector : null,
            is_string($search) ? $search : null,
        );

        match ($sort) {
            'name' => $query->orderBy('name'),
            'date' => $query->orderByDesc('created_at')->orderByDesc('id'),
            default => $query->orderByDesc('monthly_revenue')->orderByDesc('id'),
        };

        $clients = $query->paginate($perPage);

        return response()->json([
            'data' => $clients->items(),
            'meta' => [
                'current_page' => $clients->currentPage(),
                'last_page' => $clients->lastPage(),
                'per_page' => $clients->perPage(),
                'total' => $clients->total(),
                'summary' => $this->buildSummary(),
            ],
        ]);
    }

    /**
     * Store a newly created CRM client in MySQL.
     */
    public function store(ClientRequest $request): JsonResponse
    {
        $attributes = $this->prepareAttributes($request->validated(), true);
        $client = CrmClient::query()->create($attributes);

        CrmActivity::record('Nouveau client', "{$client->name} · {$client->sector}", 'purple', 'prospect');

        return response()->json([
            'message' => 'Client créé avec succès.',
            'data' => $client,
        ], 201);
    }

    /**
     * Display a single CRM client record.
     */
    public function show(CrmClient $client): JsonResponse
    {
        return response()->json([
            'data' => $client,
        ]);
    }

    /**
     * Update an existing CRM client record.
     */
    public function update(ClientRequest $request, CrmClient $client): JsonResponse
    {
        $attributes = $this->prepareAttributes($request->validated(), false);
        $client->update($attributes);

        return response()->json([
            'message' => 'Fiche client mise à jour avec succès.',
            'data' => $client->fresh(),
        ]);
    }

    /**
     * Remove a CRM client (linked records keep null client_id via foreign key rules).
     */
    public function destroy(CrmClient $client): JsonResponse
    {
        $client->delete();

        return response()->json([
            'message' => 'Client supprimé avec succès.',
        ]);
    }

    /**
     * Apply non-null defaults and derive missing initials before saving.
     *
     * @param  array<string, mixed>  $validated
     * @return array<string, mixed>
     */
    private function prepareAttributes(array $validated, bool $isCreate): array
    {
        $validated = $this->applyColumnDefaults($validated, [
            'services' => [],
            'owner_color' => '#1d4ed8',
            'monthly_revenue' => 0,
            'status' => 'active',
            'loyalty' => 5,
        ], $isCreate);

        if (isset($validated['services']) && is_array($validated['services'])) {
            $validated['services'] = array_values($validated['services']);
        }

        if (array_key_exists('owner_initials', $validated) && (! is_string($validated['owner_initials']) || trim($validated['owner_initials']) === '')) {
            unset($validated['owner_initials']);
        }

        if (isset($validated['owner_name']) && ! isset($validated['owner_initials'])) {
            $validated['owner_initials'] = CrmClient::deriveInitials((string) $validated['owner_name']);
        }

        return $validated;
    }

    /**
     * Aggregate status counts and total monthly recurring revenue in a single query.
     *
     * @return array{status_counts: array<string, int>, total_monthly_revenue: float}
     */
    private function buildSummary(): array
    {
        $counts = ['all' => 0];
        foreach (CrmClient::STATUSES as $status) {
            $counts[$status] = 0;
        }

        $totalRevenue = 0.0;

        $rows = CrmClient::query()
            ->selectRaw('status, COUNT(*) as total_count, COALESCE(SUM(monthly_revenue), 0) as total_revenue')
            ->groupBy('status')
            ->get();

        foreach ($rows as $row) {
            $count = (int) $row->total_count;
            $counts[$row->status] = $count;
            $counts['all'] += $count;
            $totalRevenue += (float) $row->total_revenue;
        }

        return [
            'status_counts' => $counts,
            'total_monthly_revenue' => round($totalRevenue, 2),
        ];
    }
}
