<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rules\Password;

class AuthController extends Controller
{
    /**
     * Report whether the platform already has at least one initialized user.
     */
    public function status(): JsonResponse
    {
        return response()->json([
            'initialized' => User::query()->exists(),
        ]);
    }

    /**
     * Initialize the first CEO account when the users table is empty.
     */
    public function setupCeo(Request $request): JsonResponse
    {
        if (User::query()->exists()) {
            return response()->json([
                'message' => 'La plateforme est déjà initialisée.',
            ], 409);
        }

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:191', 'unique:users,email'],
            'password' => ['required', 'string', Password::min(8)],
        ]);

        $user = User::query()->create([
            'name' => trim((string) $validated['name']),
            'email' => strtolower(trim((string) $validated['email'])),
            'password' => $validated['password'],
            'role' => 'ceo',
            'dept' => null,
            'is_active' => true,
        ]);

        $user->forceFill(['email_verified_at' => now()])->save();
        $token = $user->createToken('skaii-api')->plainTextToken;

        return response()->json([
            'message' => 'Compte CEO créé avec succès.',
            'token' => $token,
            'user' => $user,
        ], 201);
    }

    /**
     * Authenticate an active user and issue a Sanctum Bearer token.
     */
    public function login(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
        ]);

        $user = User::query()
            ->where('email', strtolower(trim((string) $validated['email'])))
            ->first();

        if ($user === null || ! $user->is_active || ! Hash::check((string) $validated['password'], $user->password)) {
            return response()->json([
                'message' => 'Identifiants incorrects ou compte inactif.',
            ], 401);
        }

        $token = $user->createToken('skaii-api')->plainTextToken;
        $firstName = explode(' ', $user->name)[0] ?? $user->name;

        return response()->json([
            'message' => "Bienvenue, {$firstName}",
            'token' => $token,
            'user' => $user,
        ]);
    }

    /**
     * Return the currently authenticated user profile.
     */
    public function me(Request $request): JsonResponse
    {
        return response()->json([
            'data' => $request->user(),
        ]);
    }

    /**
     * Revoke the active Sanctum access token.
     */
    public function logout(Request $request): JsonResponse
    {
        $request->user()?->currentAccessToken()?->delete();

        return response()->json([
            'message' => 'Session fermée.',
        ]);
    }

    /**
     * Allow the authenticated user to change their own password.
     */
    public function changePassword(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'current_password' => ['required', 'string'],
            'password' => ['required', 'string', 'confirmed', Password::min(8)],
        ]);

        $user = $request->user();

        if (! Hash::check((string) $validated['current_password'], $user->password)) {
            return response()->json([
                'message' => 'Mot de passe actuel invalide.',
                'errors' => ['current_password' => ['Mot de passe actuel invalide.']],
            ], 422);
        }

        $user->update(['password' => $validated['password']]);

        return response()->json([
            'message' => 'Mot de passe modifié avec succès.',
        ]);
    }
}
