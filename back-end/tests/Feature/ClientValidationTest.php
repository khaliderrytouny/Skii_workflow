<?php

namespace Tests\Feature;

use App\Http\Requests\ClientRequest;
use App\Models\CrmClient;
use App\Models\User;
use Illuminate\Support\Facades\Validator;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ClientValidationTest extends TestCase
{
    private function actingAsManager(string $role = 'ceo'): User
    {
        $user = new User([
            'name' => 'Admin Skaii',
            'email' => 'ceo@skaii.service',
            'role' => $role,
            'dept' => null,
            'is_active' => true,
        ]);
        $user->id = 1;

        Sanctum::actingAs($user);

        return $user;
    }

    public function test_unauthenticated_request_returns_401(): void
    {
        $this->postJson('/api/clients', [])->assertStatus(401);
    }

    public function test_store_requires_numeric_ice_over_api_route(): void
    {
        $this->actingAsManager('ceo');

        $response = $this->postJson('/api/clients', [
            'name' => 'Test Client',
            'ice' => 'ABC-123',
            'email' => 'contact@test.ma',
            'sector' => 'Tech/SaaS',
            'owner_name' => 'Yasmine Benali',
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['ice']);
    }

    public function test_store_rejects_missing_required_fields(): void
    {
        $this->actingAsManager('ro');

        $response = $this->postJson('/api/clients', []);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['name', 'ice', 'email', 'sector', 'owner_name']);
    }

    public function test_client_request_normalizes_aliases_and_integer_ice(): void
    {
        $request = ClientRequest::create('/api/clients', 'POST', [
            'name' => 'Atlas Pharma',
            'ice' => 1584920000048,
            'email' => 'admin@atlaspharma.ma',
            'sector' => 'Santé',
            'owner' => 'Yasmine Benali',
            'monthlyRevenue' => 18500,
        ]);

        $method = new \ReflectionMethod($request, 'prepareForValidation');
        $method->invoke($request);

        $validator = Validator::make($request->all(), $request->rules(), $request->messages());

        $this->assertFalse($validator->fails(), json_encode($validator->errors()->all()));
        $this->assertSame('1584920000048', $request->input('ice'));
        $this->assertSame('Yasmine Benali', $request->input('owner_name'));
        $this->assertSame('YB', $request->input('owner_initials'));
        $this->assertSame(18500, $request->input('monthly_revenue'));
    }

    public function test_derive_initials_handles_multi_word_and_empty_names(): void
    {
        $this->assertSame('YB', CrmClient::deriveInitials('Yasmine Benali'));
        $this->assertSame('SK', CrmClient::deriveInitials('   '));
    }
}
