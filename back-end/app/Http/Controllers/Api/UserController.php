<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;

class UserController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = User::query();

        if ($request->filled('role') && $request->query('role') !== 'all') {
            $query->where('role', (string) $request->query('role'));
        }

        if ($request->filled('dept') && $request->query('dept') !== 'all') {
            $query->where('dept', (string) $request->query('dept'));
        }

        if ($request->has('is_active')) {
            $query->where('is_active', filter_var($request->query('is_active'), FILTER_VALIDATE_BOOLEAN));
        }

        return response()->json([
            'data' => $query->orderBy('id')->get(),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $actor = $request->user();

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:191', 'unique:users,email'],
            'password' => ['required', 'string', Password::min(8)],
            'role' => ['required', Rule::in(User::ROLES)],
            'dept' => ['nullable', 'required_if:role,team', Rule::in(User::DEPARTMENTS)],
            'is_active' => ['nullable', 'boolean'],
        ]);

        $allowedRoles = $actor->role === 'ceo' ? ['ceo', 'ro', 'team'] : ['team'];
        if (! in_array($validated['role'], $allowedRoles, true)) {
            return response()->json(['message' => 'Rôle non autorisé.'], 403);
        }

        $user = User::query()->create([
            'name' => trim((string) $validated['name']),
            'email' => strtolower(trim((string) $validated['email'])),
            'password' => $validated['password'],
            'role' => $validated['role'],
            'dept' => $validated['role'] === 'team' ? $validated['dept'] : null,
            'is_active' => $validated['is_active'] ?? true,
        ]);

        return response()->json([
            'message' => "Compte {$user->name} créé.",
            'data' => $user,
        ], 201);
    }

    public function show(User $user): JsonResponse
    {
        return response()->json(['data' => $user]);
    }

    public function update(Request $request, User $user): JsonResponse
    {
        $actor = $request->user();

        if (! $this->canManageTarget($actor, $user)) {
            return response()->json(['message' => 'Compte non autorisé.'], 403);
        }

        $validated = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:255'],
            'email' => ['sometimes', 'required', 'email', 'max:191', Rule::unique('users', 'email')->ignore($user->id)],
            'role' => ['sometimes', 'required', Rule::in(User::ROLES)],
            'dept' => ['nullable', Rule::in(User::DEPARTMENTS)],
            'is_active' => ['sometimes', 'boolean'],
        ]);

        $nextRole = ($actor->role === 'ceo' && isset($validated['role'])) ? $validated['role'] : $user->role;

        if ($nextRole === 'team' && empty($validated['dept']) && empty($user->dept)) {
            return response()->json([
                'message' => 'Le département est obligatoire pour un collaborateur.',
                'errors' => ['dept' => ['Le département est obligatoire pour un collaborateur.']],
            ], 422);
        }

        $payload = [
            'name' => isset($validated['name']) ? trim((string) $validated['name']) : $user->name,
            'email' => isset($validated['email']) ? strtolower(trim((string) $validated['email'])) : $user->email,
            'role' => $nextRole,
            'dept' => $nextRole === 'team' ? ($validated['dept'] ?? $user->dept) : null,
            'is_active' => ($actor->role === 'ceo' && array_key_exists('is_active', $validated))
                ? (bool) $validated['is_active']
                : $user->is_active,
        ];

        $user->update($payload);

        return response()->json([
            'message' => 'Compte mis à jour.',
            'data' => $user->fresh(),
        ]);
    }

    public function resetPassword(Request $request, User $user): JsonResponse
    {
        $actor = $request->user();

        if (! $this->canManageTarget($actor, $user)) {
            return response()->json(['message' => 'Compte non autorisé.'], 403);
        }

        $validated = $request->validate([
            'password' => ['required', 'string', Password::min(8)],
        ]);

        $user->update(['password' => $validated['password']]);

        return response()->json([
            'message' => 'Mot de passe réinitialisé.',
        ]);
    }

    private function canManageTarget(User $actor, User $target): bool
    {
        if ($actor->id === $target->id) {
            return false;
        }

        return ($actor->role === 'ceo' && $target->role !== 'ceo')
            || ($actor->role === 'ro' && $target->role === 'team');
    }
}
