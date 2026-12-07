<?php

namespace App\Http\Requests;

use App\Models\CrmCampaign;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class CampaignRequest extends FormRequest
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

        return [
            'client_id' => ['nullable', 'integer', 'exists:crm_clients,id'],
            'name' => [$requiredRule, 'string', 'max:255'],
            'client_name' => [$requiredRule, 'string', 'max:255'],
            'platform' => [$requiredRule, Rule::in(CrmCampaign::PLATFORMS)],
            'budget' => ['nullable', 'numeric', 'min:0', 'max:9999999999.99'],
            'spent' => ['nullable', 'numeric', 'min:0', 'max:9999999999.99'],
            'impressions' => ['nullable', 'integer', 'min:0'],
            'clicks' => ['nullable', 'integer', 'min:0'],
            'conversions' => ['nullable', 'integer', 'min:0'],
            'roas' => ['nullable', 'numeric', 'min:0', 'max:9999.99'],
            'status' => ['nullable', Rule::in(CrmCampaign::STATUSES)],
        ];
    }
}
