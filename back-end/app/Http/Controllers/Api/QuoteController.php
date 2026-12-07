<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\QuoteRequest;
use App\Models\AgencySetting;
use App\Models\CrmActivity;
use App\Models\CrmInvoice;
use App\Models\CrmQuote;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Symfony\Component\HttpFoundation\StreamedResponse;

class QuoteController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $status = $request->query('status');
        $search = $request->query('search', $request->query('q'));

        $query = CrmQuote::query()->with('client:id,name,ice');

        if (is_string($status) && $status !== '' && $status !== 'all') {
            $query->where('status', $status);
        }

        if (is_string($search) && trim($search) !== '') {
            $term = '%'.trim($search).'%';
            $query->where(function ($sub) use ($term): void {
                $sub->where('number', 'like', $term)
                    ->orWhere('client_name', 'like', $term)
                    ->orWhere('debut_pdf_name', 'like', $term);
            });
        }

        $quotes = $query->orderByDesc('id')->paginate($this->resolvePerPage($request, 20));

        return response()->json([
            'data' => $quotes->items(),
            'meta' => [
                'current_page' => $quotes->currentPage(),
                'last_page' => $quotes->lastPage(),
                'per_page' => $quotes->perPage(),
                'total' => $quotes->total(),
            ],
        ]);
    }

    public function store(QuoteRequest $request): JsonResponse
    {
        $settings = AgencySetting::current();

        $attributes = $this->applyColumnDefaults($request->validated(), [
            'status' => 'pending',
            'created_label' => now()->locale('fr')->isoFormat('DD MMM YYYY'),
        ], true);

        if (empty($attributes['number'])) {
            $attributes['number'] = $this->nextSequentialCode('crm_quotes', 'number', $settings->quote_prefix, 242);
        }

        if (empty($attributes['client_id']) && isset($attributes['client_name'])) {
            $attributes['client_id'] = $this->resolveClientIdByName((string) $attributes['client_name']);
        }

        $attributes['services'] = array_values($attributes['services']);

        $quote = CrmQuote::query()->create($attributes);
        $quote->load('client:id,name,ice');

        CrmActivity::record('Nouveau devis créé', "{$quote->number} · {$quote->client_name}", 'blue', 'quote');

        return response()->json([
            'message' => 'Devis créé avec succès.',
            'data' => $quote,
        ], 201);
    }

    public function show(CrmQuote $quote): JsonResponse
    {
        $quote->load(['client:id,name,ice', 'invoices:id,quote_id,number,status']);

        return response()->json(['data' => $quote]);
    }

    public function update(QuoteRequest $request, CrmQuote $quote): JsonResponse
    {
        $attributes = $this->applyColumnDefaults($request->validated(), [
            'status' => 'pending',
        ], false);

        if (isset($attributes['services']) && is_array($attributes['services'])) {
            $attributes['services'] = array_values($attributes['services']);
        }

        $quote->update($attributes);

        return response()->json([
            'message' => 'Devis mis à jour.',
            'data' => $quote->fresh(['client:id,name,ice']),
        ]);
    }

    public function updateStatus(Request $request, CrmQuote $quote): JsonResponse
    {
        $validated = $request->validate([
            'status' => ['required', Rule::in(CrmQuote::STATUSES)],
        ]);

        $quote->update(['status' => $validated['status']]);

        if ($validated['status'] === 'accepted') {
            CrmActivity::record('Nouveau devis accepté', "{$quote->client_name} · {$quote->number}", 'blue', 'quote');
        }

        return response()->json([
            'message' => $validated['status'] === 'accepted' ? 'Devis accepté.' : 'Statut devis mis à jour.',
            'data' => $quote->fresh(['client:id,name,ice']),
        ]);
    }

    /**
     * Upload and attach a PDF file to the quote's Début column.
     */
    public function uploadPdf(Request $request, CrmQuote $quote): JsonResponse
    {
        $request->validate([
            'pdf' => ['required', 'file', 'mimes:pdf', 'max:10240'],
        ], [
            'pdf.required' => 'Veuillez sélectionner un fichier PDF.',
            'pdf.mimes' => 'Seuls les fichiers PDF sont autorisés pour la colonne Début.',
            'pdf.max' => 'La taille maximale du PDF est de 10 Mo.',
        ]);

        $this->removeStoredPdf($quote);

        $file = $request->file('pdf');
        $path = $file->store("quotes/{$quote->id}", 'public');

        $quote->update([
            'debut_pdf_name' => $file->getClientOriginalName(),
            'debut_pdf_path' => $path,
            'debut_pdf_size' => (int) $file->getSize(),
            'debut_pdf_uploaded_at' => now(),
        ]);

        return response()->json([
            'message' => "PDF « {$file->getClientOriginalName()} » enregistré dans Début.",
            'data' => $quote->fresh(['client:id,name,ice']),
        ]);
    }

    /**
     * Stream or preview the quote's attached Début PDF.
     */
    public function downloadPdf(CrmQuote $quote): StreamedResponse|JsonResponse
    {
        if (! $quote->debut_pdf_path || ! Storage::disk('public')->exists($quote->debut_pdf_path)) {
            return response()->json(['message' => 'Aucun fichier PDF attaché à ce devis.'], 404);
        }

        return Storage::disk('public')->response(
            $quote->debut_pdf_path,
            $quote->debut_pdf_name ?? "{$quote->number}.pdf",
            ['Content-Type' => 'application/pdf']
        );
    }

    /**
     * Detach and delete the quote's Début PDF file.
     */
    public function deletePdf(CrmQuote $quote): JsonResponse
    {
        $this->removeStoredPdf($quote);

        $quote->update([
            'debut_pdf_name' => null,
            'debut_pdf_path' => null,
            'debut_pdf_size' => null,
            'debut_pdf_uploaded_at' => null,
        ]);

        return response()->json([
            'message' => 'Fichier PDF retiré.',
            'data' => $quote->fresh(['client:id,name,ice']),
        ]);
    }

    /**
     * Atomically convert a quote into an invoice and mark the quote accepted.
     */
    public function convertToInvoice(CrmQuote $quote): JsonResponse
    {
        $result = DB::transaction(function () use ($quote): array {
            $settings = AgencySetting::current();
            $tvaRate = $settings->tva_rate > 0 ? $settings->tva_rate : 20.0;
            $amountHt = round($quote->amount / (1 + $tvaRate / 100), 2);
            $invoiceNumber = $this->nextSequentialCode('crm_invoices', 'number', $settings->invoice_prefix, 887);

            $invoice = CrmInvoice::query()->create([
                'client_id' => $quote->client_id ?? $this->resolveClientIdByName($quote->client_name),
                'quote_id' => $quote->id,
                'number' => $invoiceNumber,
                'client_name' => $quote->client_name,
                'services' => $quote->services,
                'amount_ht' => $amountHt,
                'tva_rate' => $tvaRate,
                'issue_date' => now()->locale('fr')->isoFormat('DD MMM YYYY'),
                'due_date' => now()->addDays($settings->payment_delay_days)->locale('fr')->isoFormat('DD MMM YYYY'),
                'status' => 'pending',
            ]);

            $quote->update(['status' => 'accepted']);

            CrmActivity::record(
                'Devis converti en facture',
                "{$quote->number} → {$invoice->number} · {$quote->client_name}",
                'blue',
                'quote'
            );

            return [
                'quote' => $quote->fresh(['client:id,name,ice']),
                'invoice' => $invoice->load('client:id,name,ice'),
            ];
        });

        return response()->json([
            'message' => "Devis {$quote->number} converti en facture {$result['invoice']->number}.",
            'data' => $result,
        ], 201);
    }

    public function destroy(CrmQuote $quote): JsonResponse
    {
        $this->removeStoredPdf($quote);
        $quote->delete();

        return response()->json(['message' => 'Devis supprimé avec succès.']);
    }

    private function removeStoredPdf(CrmQuote $quote): void
    {
        if ($quote->debut_pdf_path && Storage::disk('public')->exists($quote->debut_pdf_path)) {
            Storage::disk('public')->delete($quote->debut_pdf_path);
        }
    }
}
