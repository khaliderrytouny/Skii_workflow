<?php

namespace Tests\Feature;

use App\Http\Requests\DealRequest;
use App\Models\CrmDeal;
use App\Models\User;
use Illuminate\Support\Facades\Validator;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class DealValidationTest extends TestCase
{
    private function actingAsManager(string $role = 'ro'): void
    {
        $user = new User([
            'name' => 'Yasmine Benali',
            'email' => 'ro@skaii.service',
            'role' => $role,
            'dept' => null,
            'is_active' => true,
        ]);
        $user->id = 2;

        Sanctum::actingAs($user);
    }

    public function test_unauthenticated_deal_request_returns_401(): void
    {
        $this->postJson('/api/deals', [])->assertStatus(401);
    }

    public function test_store_rejects_invalid_pipeline_stage(): void
    {
        $this->actingAsManager();

        $response = $this->postJson('/api/deals', [
            'company' => 'SportZone Maroc',
            'value' => 42000,
            'stage' => 'invalid_stage',
            'service' => 'Web Dev',
            'owner' => 'Karim Barradi',
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['stage']);
    }

    public function test_store_rejects_missing_required_fields(): void
    {
        $this->actingAsManager();

        $response = $this->postJson('/api/deals', []);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['company', 'value', 'stage', 'service', 'owner']);
    }

    public function test_deal_request_normalizes_camel_case_aliases(): void
    {
        $request = DealRequest::create('/api/deals', 'POST', [
            'company' => 'AutoLuxe Maroc',
            'value' => 95000,
            'stage' => 'proposition',
            'service' => 'Vidéo',
            'owner' => 'Amine Haddad',
            'daysInStage' => 4,
            'clientId' => null,
        ]);

        $method = new \ReflectionMethod($request, 'prepareForValidation');
        $method->invoke($request);

        $validator = Validator::make($request->all(), $request->rules(), $request->messages());

        $this->assertFalse($validator->fails(), json_encode($validator->errors()->all()));
        $this->assertSame(4, $request->input('days_in_stage'));
        $this->assertNull($request->input('client_id'));
    }

    public function test_default_stage_probabilities_match_crm_pipeline(): void
    {
        $this->assertSame(25, CrmDeal::defaultProbabilityForStage('prospect'));
        $this->assertSame(50, CrmDeal::defaultProbabilityForStage('qualifie'));
        $this->assertSame(70, CrmDeal::defaultProbabilityForStage('proposition'));
        $this->assertSame(85, CrmDeal::defaultProbabilityForStage('negociation'));
        $this->assertSame(100, CrmDeal::defaultProbabilityForStage('gagne'));
        $this->assertSame(0, CrmDeal::defaultProbabilityForStage('perdu'));
    }
}
