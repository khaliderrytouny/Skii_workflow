<?php

namespace App\Http\Requests;

use App\Models\CrmClient;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class ClientRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to manage CRM clients.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Normalize frontend field aliases and trim numeric ICE before validation.
     */
    protected function prepareForValidation(): void
    {
        $normalized = [];

        if (! $this->has('owner_name') && $this->has('owner')) {
            $normalized['owner_name'] = $this->input('owner');
        }

        if (! $this->has('owner_initials') && $this->has('ownerInitials')) {
            $normalized['owner_initials'] = $this->input('ownerInitials');
        }

        if (! $this->has('owner_color') && $this->has('ownerColor')) {
            $normalized['owner_color'] = $this->input('ownerColor');
        }

        if (! $this->has('monthly_revenue') && $this->has('monthlyRevenue')) {
            $normalized['monthly_revenue'] = $this->input('monthlyRevenue');
        }

        $ice = $this->input('ice');
        if (is_int($ice) || is_string($ice)) {
            $normalized['ice'] = trim((string) $ice);
        }

        $ownerName = $normalized['owner_name'] ?? $this->input('owner_name');
        $ownerInitials = $normalized['owner_initials'] ?? $this->input('owner_initials');

        if (is_string($ownerName) && trim($ownerName) !== '' && (! is_string($ownerInitials) || trim($ownerInitials) === '')) {
            $normalized['owner_initials'] = CrmClient::deriveInitials($ownerName);
        }

        if ($normalized !== []) {
            $this->merge($normalized);
        }
    }

    /**
     * Get the validation rules that apply to storing or updating a CRM client.
     *
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        // PATCH allows partial updates while requiring non-empty values when a key is sent.
        $requiredRule = $this->isMethod('patch') ? 'sometimes|required' : 'required';

        return [
            'name' => [$requiredRule, 'string', 'max:255'],
            'ice' => [$requiredRule, 'string', 'min:1', 'max:30', 'regex:/^\d+$/'],
            'email' => [$requiredRule, 'email', 'max:191'],
            'phone' => ['nullable', 'string', 'max:50'],
            'sector' => [$requiredRule, 'string', 'max:100'],
            'services' => ['nullable', 'array'],
            'services.*' => ['string', 'max:60'],
            'owner_name' => [$requiredRule, 'string', 'max:120'],
            'owner_initials' => ['nullable', 'string', 'max:5'],
            'owner_color' => ['nullable', 'string', 'max:20'],
            'monthly_revenue' => ['nullable', 'numeric', 'min:0', 'max:9999999999.99'],
            'status' => ['nullable', Rule::in(CrmClient::STATUSES)],
            'loyalty' => ['nullable', 'integer', 'min:1', 'max:5'],
            'city' => ['nullable', 'string', 'max:100'],
            'notes' => ['nullable', 'string'],
        ];
    }

    /**
     * Custom validation messages for CRM client fields.
     *
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'ice.required' => 'Le numéro ICE est obligatoire.',
            'ice.regex' => 'Le numéro ICE doit contenir uniquement des chiffres.',
        ];
    }
}
