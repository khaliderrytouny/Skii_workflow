<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\CrmClient;
use App\Models\CrmMember;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class TeamMemberController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = CrmMember::query()->with('user:id,name,email,role,dept,is_active');

        if ($request->filled('department') && $request->query('department') !== 'all') {
            $query->where('department', (string) $request->query('department'));
        }

        $members = $query->orderBy('id')->get();

        return response()->json(['data' => $members]);
    }

    public function store(Request $request): JsonResponse
    {
        $aliases = [];
        if (! $request->has('stat_label') && $request->has('statLabel')) {
            $aliases['stat_label'] = $request->input('statLabel');
        }
        if (! $request->has('stat_value') && $request->has('statValue')) {
            $aliases['stat_value'] = $request->input('statValue');
        }
        if (! $request->has('contract_type') && $request->has('type')) {
            $aliases['contract_type'] = $request->input('type');
        }
        if ($aliases !== []) {
            $request->merge($aliases);
        }

        $validated = $request->validate([
            'user_id' => ['nullable', 'integer', 'exists:users,id'],
            'initials' => ['nullable', 'string', 'max:5'],
            'name' => ['required', 'string', 'max:255'],
            'role' => ['required', 'string', 'max:120'],
            'department' => ['required', 'string', 'max:100'],
            'color' => ['nullable', 'string', 'max:20'],
            'stat_label' => ['nullable', 'string', 'max:60'],
            'stat_value' => ['nullable', 'string', 'max:40'],
            'email' => ['required', 'email', 'max:191'],
            'contract_type' => ['nullable', Rule::in(CrmMember::CONTRACT_TYPES)],
        ]);

        $attributes = $this->applyColumnDefaults($validated, [
            'color' => '#1d4ed8',
            'stat_label' => 'Projets',
            'stat_value' => '0',
            'contract_type' => 'CDI',
        ], true);

        if (empty($attributes['initials'])) {
            $attributes['initials'] = CrmClient::deriveInitials((string) $attributes['name']);
        }

        if (empty($attributes['user_id'])) {
            $attributes['user_id'] = User::query()->where('email', $attributes['email'])->value('id');
        }

        $member = CrmMember::query()->create($attributes);
        $member->load('user:id,name,email,role,dept,is_active');

        return response()->json([
            'message' => "Membre \"{$member->name}\" ajouté à l’équipe.",
            'data' => $member,
        ], 201);
    }

    public function show(CrmMember $member): JsonResponse
    {
        $member->load('user:id,name,email,role,dept,is_active');

        return response()->json(['data' => $member]);
    }

    public function update(Request $request, CrmMember $member): JsonResponse
    {
        $validated = $request->validate([
            'user_id' => ['nullable', 'integer', 'exists:users,id'],
            'initials' => ['nullable', 'string', 'max:5'],
            'name' => ['sometimes', 'required', 'string', 'max:255'],
            'role' => ['sometimes', 'required', 'string', 'max:120'],
            'department' => ['sometimes', 'required', 'string', 'max:100'],
            'color' => ['nullable', 'string', 'max:20'],
            'stat_label' => ['nullable', 'string', 'max:60'],
            'stat_value' => ['nullable', 'string', 'max:40'],
            'email' => ['sometimes', 'required', 'email', 'max:191'],
            'contract_type' => ['nullable', Rule::in(CrmMember::CONTRACT_TYPES)],
        ]);

        $attributes = $this->applyColumnDefaults($validated, [
            'color' => '#1d4ed8',
            'stat_label' => 'Projets',
            'stat_value' => '0',
            'contract_type' => 'CDI',
        ], false);

        $member->update($attributes);

        return response()->json([
            'message' => 'Fiche membre mise à jour.',
            'data' => $member->fresh(['user:id,name,email,role,dept,is_active']),
        ]);
    }

    public function destroy(CrmMember $member): JsonResponse
    {
        $member->delete();

        return response()->json(['message' => 'Membre retiré de l’équipe.']);
    }
}
