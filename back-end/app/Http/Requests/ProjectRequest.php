<?php

namespace App\Http\Requests;

use App\Models\CrmProject;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class ProjectRequest extends FormRequest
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
        $projectId = $this->route('project')?->id;

        return [
            'client_id' => ['nullable', 'integer', 'exists:crm_clients,id'],
            'code' => ['nullable', 'string', 'max:30', Rule::unique('crm_projects', 'code')->ignore($projectId)],
            'title' => [$requiredRule, 'string', 'max:255'],
            'client_name' => [$requiredRule, 'string', 'max:255'],
            'service' => [$requiredRule, 'string', 'max:100'],
            'team' => ['nullable', 'array'],
            'team.*.name' => ['required_with:team', 'string', 'max:120'],
            'team.*.initials' => ['required_with:team', 'string', 'max:5'],
            'team.*.color' => ['nullable', 'string', 'max:20'],
            'deadline' => ['nullable', 'string', 'max:80'],
            'progress' => ['nullable', 'integer', 'min:0', 'max:100'],
            'budget' => ['nullable', 'numeric', 'min:0', 'max:9999999999.99'],
            'status' => ['nullable', Rule::in(CrmProject::STATUSES)],
            'description' => ['nullable', 'string'],
        ];
    }
}
