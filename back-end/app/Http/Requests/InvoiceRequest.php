<?php

namespace App\Http\Requests;

use App\Models\CrmInvoice;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class InvoiceRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $aliases = [
            'clientName' => 'client_name',
            'clientId' => 'client_id',
            'quoteId' => 'quote_id',
            'amountHT' => 'amount_ht',
            'tvaRate' => 'tva_rate',
            'issueDate' => 'issue_date',
            'dueDate' => 'due_date',
        ];

        $normalized = [];
        foreach ($aliases as $from => $to) {
            if (! $this->has($to) && $this->has($from)) {
                $normalized[$to] = $this->input($from);
            }
        }

        if ($normalized !== []) {
            $this->merge($normalized);
        }
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        $requiredRule = $this->isMethod('patch') ? 'sometimes|required' : 'required';
        $invoiceId = $this->route('invoice')?->id;

        return [
            'client_id' => ['nullable', 'integer', 'exists:crm_clients,id'],
            'quote_id' => ['nullable', 'integer', 'exists:crm_quotes,id'],
            'number' => ['nullable', 'string', 'max:30', Rule::unique('crm_invoices', 'number')->ignore($invoiceId)],
            'client_name' => [$requiredRule, 'string', 'max:255'],
            'services' => [$requiredRule, 'array', 'min:1'],
            'services.*' => ['string', 'max:60'],
            'amount_ht' => [$requiredRule, 'numeric', 'min:0', 'max:9999999999.99'],
            'tva_rate' => ['nullable', 'numeric', 'min:0', 'max:100'],
            'issue_date' => [$requiredRule, 'string', 'max:50'],
            'due_date' => [$requiredRule, 'string', 'max:50'],
            'status' => ['nullable', Rule::in(CrmInvoice::STATUSES)],
        ];
    }
}
