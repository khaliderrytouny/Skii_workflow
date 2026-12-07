<?php

namespace Tests\Feature;

use App\Models\User;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class BackendApiRbacAndValidationTest extends TestCase
{
    private function makeUser(string $role, ?string $dept = null, bool $isActive = true): User
    {
        $user = new User([
            'name' => 'Test '.strtoupper($role),
            'email' => "{$role}@skaii.service",
            'role' => $role,
            'dept' => $dept,
            'is_active' => $isActive,
        ]);
        $user->id = 10;

        return $user;
    }

    public function test_inactive_user_is_blocked_with_403(): void
    {
        Sanctum::actingAs($this->makeUser('ceo', null, false));

        $this->getJson('/api/auth/me')->assertStatus(403);
        $this->getJson('/api/crm/dashboard')->assertStatus(403);
    }

    public function test_collaborator_is_blocked_from_crm_and_manager_workflow_endpoints(): void
    {
        Sanctum::actingAs($this->makeUser('team', 'Blog & SEO', true));

        $this->getJson('/api/crm/dashboard')->assertStatus(403);
        $this->postJson('/api/clients', [])->assertStatus(403);
        $this->getJson('/api/quotes')->assertStatus(403);
        $this->getJson('/api/users')->assertStatus(403);
        $this->putJson('/api/workflow/goals', ['scope' => 'Global', 'body' => 'Test'])->assertStatus(403);
        $this->postJson('/api/workflow/resources', [])->assertStatus(403);
    }

    public function test_manager_cannot_call_collaborator_only_remark_endpoint(): void
    {
        Sanctum::actingAs($this->makeUser('ro', null, true));

        $this->putJson('/api/workflow/remarks', ['body' => 'Manager note'])->assertStatus(403);
    }

    public function test_workflow_resource_requires_https_url(): void
    {
        Sanctum::actingAs($this->makeUser('ro', null, true));

        $response = $this->postJson('/api/workflow/resources', [
            'title' => 'Drive Guide',
            'category' => 'Templates',
            'url' => 'http://insecure.example.com',
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['url']);
    }

    public function test_workflow_goal_rejects_invalid_department_scope(): void
    {
        Sanctum::actingAs($this->makeUser('ceo', null, true));

        $response = $this->putJson('/api/workflow/goals', [
            'scope' => 'InvalidDept',
            'body' => 'Objectif test',
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['scope']);
    }

    public function test_ceo_and_ro_validation_authority_rules(): void
    {
        $ceo = $this->makeUser('ceo', null, true);
        $ro = $this->makeUser('ro', null, true);
        $team = $this->makeUser('team', 'Blog & SEO', true);

        $this->assertTrue($ceo->canValidateDepartment('Développement'));
        $this->assertFalse($ceo->canValidateDepartment('Blog & SEO'));
        $this->assertFalse($ceo->canValidateDepartment('Social Media'));

        $this->assertFalse($ro->canValidateDepartment('Développement'));
        $this->assertTrue($ro->canValidateDepartment('Blog & SEO'));
        $this->assertTrue($ro->canValidateDepartment('Social Media'));
        $this->assertTrue($ro->canValidateDepartment('Infographie'));
        $this->assertTrue($ro->canValidateDepartment('Audiovisuel'));

        $this->assertFalse($team->canValidateDepartment('Blog & SEO'));
        $this->assertFalse($team->canValidateDepartment('Développement'));
    }

    public function test_crm_validation_rules_for_projects_quotes_invoices_and_campaigns(): void
    {
        Sanctum::actingAs($this->makeUser('ceo', null, true));

        $this->postJson('/api/projects', [])->assertStatus(422)
            ->assertJsonValidationErrors(['title', 'client_name', 'service']);

        $this->postJson('/api/quotes', [])->assertStatus(422)
            ->assertJsonValidationErrors(['client_name', 'services', 'amount', 'valid_until']);

        $this->postJson('/api/invoices', [])->assertStatus(422)
            ->assertJsonValidationErrors(['client_name', 'services', 'amount_ht', 'issue_date', 'due_date']);

        $this->postJson('/api/campaigns', [
            'name' => 'Campaign Test',
            'client_name' => 'Atlas Pharma',
            'platform' => 'TikTok',
        ])->assertStatus(422)->assertJsonValidationErrors(['platform']);
    }
}
