<?php

namespace App\Http\Requests;

use App\Models\CrmQuote;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class QuoteRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $normalized = [];

        if (! $this->has('client_name') && $this->has('clientName')) {
            $normalized['client_name'] = $this->input('clientName');
        }

        if (! $this->has('client_id') && $this->has('clientId')) {
            $normalized['client_id'] = $this->input('clientId');
        }

        if (! $this->has('created_label') && $this->has('createdAt')) {
            $normalized['created_label'] = $this->input('createdAt');
        }

        if (! $this->has('valid_until') && $this->has('validUntil')) {
            $normalized['valid_until'] = $this->input('validUntil');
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
        $quoteId = $this->route('quote')?->id;

        return [
            'client_id' => ['nullable', 'integer', 'exists:crm_clients,id'],
            'number' => ['nullable', 'string', 'max:30', Rule::unique('crm_quotes', 'number')->ignore($quoteId)],
            'client_name' => [$requiredRule, 'string', 'max:255'],
            'services' => [$requiredRule, 'array', 'min:1'],
            'services.*' => ['string', 'max:60'],
            'amount' => [$requiredRule, 'numeric', 'min:0', 'max:9999999999.99'],
            'created_label' => ['nullable', 'string', 'max:50'],
            'valid_until' => [$requiredRule, 'string', 'max:50'],
            'status' => ['nullable', Rule::in(CrmQuote::STATUSES)],
        ];
    }
}
