<?php

namespace App\Http\Requests;

use App\Models\CrmDeal;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class DealRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to manage CRM pipeline deals.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Normalize frontend camelCase aliases before validation.
     */
    protected function prepareForValidation(): void
    {
        $normalized = [];

        if (! $this->has('days_in_stage') && $this->has('daysInStage')) {
            $normalized['days_in_stage'] = $this->input('daysInStage');
        }

        if (! $this->has('client_id') && $this->has('clientId')) {
            $normalized['client_id'] = $this->input('clientId');
        }

        if ($normalized !== []) {
            $this->merge($normalized);
        }
    }

    /**
     * Validation rules for creating or updating a CRM pipeline deal.
     *
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        $requiredRule = $this->isMethod('patch') ? 'sometimes|required' : 'required';

        return [
            'client_id' => ['nullable', 'integer', 'exists:crm_clients,id'],
            'company' => [$requiredRule, 'string', 'max:255'],
            'value' => [$requiredRule, 'numeric', 'min:0', 'max:9999999999.99'],
            'stage' => [$requiredRule, Rule::in(array_keys(CrmDeal::STAGE_PROBABILITIES))],
            'service' => [$requiredRule, 'string', 'max:100'],
            'days_in_stage' => ['nullable', 'integer', 'min:0'],
            'owner' => [$requiredRule, 'string', 'max:120'],
            'probability' => ['nullable', 'integer', 'min:0', 'max:100'],
            'contact' => ['nullable', 'string', 'max:120'],
            'notes' => ['nullable', 'string'],
        ];
    }

    /**
     * Custom validation messages for CRM pipeline fields.
     *
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'stage.in' => 'L’étape du pipeline doit être valide (prospect, qualifie, proposition, negociation, gagne, perdu).',
            'client_id.exists' => 'Le client sélectionné est introuvable.',
        ];
    }
}
