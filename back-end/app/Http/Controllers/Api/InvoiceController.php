<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\InvoiceRequest;
use App\Models\AgencySetting;
use App\Models\CrmActivity;
use App\Models\CrmInvoice;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class InvoiceController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $status = $request->query('status');
        $search = $request->query('search', $request->query('q'));

        $query = CrmInvoice::query()->with(['client:id,name,ice', 'quote:id,number']);

        if (is_string($status) && $status !== '' && $status !== 'all') {
            $query->where('status', $status);
        }

        if (is_string($search) && trim($search) !== '') {
            $term = '%'.trim($search).'%';
            $query->where(function ($sub) use ($term): void {
                $sub->where('number', 'like', $term)
                    ->orWhere('client_name', 'like', $term);
            });
        }

        $invoices = $query->orderByDesc('id')->paginate($this->resolvePerPage($request, 20));

        return response()->json([
            'data' => $invoices->items(),
            'meta' => [
                'current_page' => $invoices->currentPage(),
                'last_page' => $invoices->lastPage(),
                'per_page' => $invoices->perPage(),
                'total' => $invoices->total(),
                'summary' => $this->buildSummary(),
            ],
        ]);
    }

    public function store(InvoiceRequest $request): JsonResponse
    {
        $settings = AgencySetting::current();

        $attributes = $this->applyColumnDefaults($request->validated(), [
            'tva_rate' => $settings->tva_rate,
            'status' => 'pending',
        ], true);

        if (empty($attributes['number'])) {
            $attributes['number'] = $this->nextSequentialCode('crm_invoices', 'number', $settings->invoice_prefix, 887);
        }

        if (empty($attributes['client_id']) && isset($attributes['client_name'])) {
            $attributes['client_id'] = $this->resolveClientIdByName((string) $attributes['client_name']);
        }

        $attributes['services'] = array_values($attributes['services']);

        $invoice = CrmInvoice::query()->create($attributes);
        $invoice->load(['client:id,name,ice', 'quote:id,number']);

        return response()->json([
            'message' => 'Facture émise avec succès.',
            'data' => $invoice,
        ], 201);
    }

    public function show(CrmInvoice $invoice): JsonResponse
    {
        $invoice->load(['client:id,name,ice', 'quote:id,number']);

        return response()->json(['data' => $invoice]);
    }

    public function update(InvoiceRequest $request, CrmInvoice $invoice): JsonResponse
    {
        $attributes = $this->applyColumnDefaults($request->validated(), [
            'tva_rate' => 20.0,
            'status' => 'pending',
        ], false);

        if (isset($attributes['services']) && is_array($attributes['services'])) {
            $attributes['services'] = array_values($attributes['services']);
        }

        $invoice->update($attributes);

        return response()->json([
            'message' => 'Facture mise à jour.',
            'data' => $invoice->fresh(['client:id,name,ice', 'quote:id,number']),
        ]);
    }

    public function updateStatus(Request $request, CrmInvoice $invoice): JsonResponse
    {
        $validated = $request->validate([
            'status' => ['required', Rule::in(CrmInvoice::STATUSES)],
        ]);

        $previousStatus = $invoice->status;
        $invoice->update(['status' => $validated['status']]);

        if ($validated['status'] === 'paid' && $previousStatus !== 'paid') {
            $ttc = number_format($invoice->amount_ttc, 0, ',', ' ');
            CrmActivity::record('Paiement reçu', "{$invoice->client_name} · {$ttc} MAD", 'green', 'payment');
        }

        return response()->json([
            'message' => $validated['status'] === 'paid' ? 'Facture marquée comme payée.' : 'Statut facture modifié.',
            'data' => $invoice->fresh(['client:id,name,ice', 'quote:id,number']),
        ]);
    }

    public function destroy(CrmInvoice $invoice): JsonResponse
    {
        $invoice->delete();

        return response()->json(['message' => 'Facture supprimée avec succès.']);
    }

    /**
     * @return array{total_ht: float, total_ttc: float, paid_ttc: float, pending_ttc: float, late_ttc: float}
     */
    private function buildSummary(): array
    {
        $rows = CrmInvoice::query()
            ->selectRaw('status, COALESCE(SUM(amount_ht), 0) as sum_ht, COALESCE(SUM(amount_ht * (1 + tva_rate / 100)), 0) as sum_ttc')
            ->groupBy('status')
            ->get();

        $summary = [
            'total_ht' => 0.0,
            'total_ttc' => 0.0,
            'paid_ttc' => 0.0,
            'pending_ttc' => 0.0,
            'late_ttc' => 0.0,
        ];

        foreach ($rows as $row) {
            $ht = (float) $row->sum_ht;
            $ttc = (float) $row->sum_ttc;
            $summary['total_ht'] += $ht;
            $summary['total_ttc'] += $ttc;
            if (isset($summary["{$row->status}_ttc"])) {
                $summary["{$row->status}_ttc"] = round($ttc, 2);
            }
        }

        $summary['total_ht'] = round($summary['total_ht'], 2);
        $summary['total_ttc'] = round($summary['total_ttc'], 2);

        return $summary;
    }
}
