<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class GoogleAuthApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_google_config_endpoint_exposes_client_flags(): void
    {
        config()->set('hamropasal.google.client_id', 'test-google-client.apps.googleusercontent.com');
        config()->set('hamropasal.google.allow_demo_login', true);

        $this->getJson('/api/v1/auth/google/config')
            ->assertOk()
            ->assertJson([
                'client_id' => 'test-google-client.apps.googleusercontent.com',
                'enabled' => true,
                'demo_enabled' => true,
            ]);
    }

    public function test_new_owner_can_continue_with_google_and_create_pasal(): void
    {
        config()->set('hamropasal.google.client_id', 'test-google-client.apps.googleusercontent.com');

        Http::fake([
            'https://oauth2.googleapis.com/tokeninfo*' => Http::response([
                'sub' => 'google-sub-12345',
                'email' => 'sita.pasal@gmail.com',
                'email_verified' => 'true',
                'name' => 'Sita Sharma',
                'picture' => 'https://lh3.googleusercontent.com/sita-avatar',
                'aud' => 'test-google-client.apps.googleusercontent.com',
            ], 200),
        ]);

        $authResponse = $this->postJson('/api/v1/auth/google', [
            'id_token' => 'fake-valid-id-token',
            'device_name' => 'owner-web',
        ])
            ->assertCreated()
            ->assertJsonPath('is_new_user', true)
            ->assertJsonPath('needs_shop_setup', true)
            ->assertJsonPath('user.email', 'sita.pasal@gmail.com')
            ->assertJsonPath('user.auth_provider', 'google');

        $token = $authResponse->json('token');

        $shopResponse = $this->withToken($token)->postJson('/api/v1/shops', [
            'name' => 'Sita Kirana Pasal',
            'phone' => '9801122334',
            'address' => 'Patan, Lalitpur',
            'currency_symbol' => '₹',
            'pan_number' => '601234567',
            'bill_prefix' => 'SKP',
        ])
            ->assertCreated()
            ->assertJsonPath('data.name', 'Sita Kirana Pasal')
            ->assertJsonPath('data.bill_prefix', 'SKP');

        $this->assertDatabaseHas('users', [
            'email' => 'sita.pasal@gmail.com',
            'google_id' => 'google-sub-12345',
        ]);
        $this->assertDatabaseHas('shops', [
            'id' => $shopResponse->json('data.id'),
            'name' => 'Sita Kirana Pasal',
        ]);

        // Returning sign-in reuses existing account and returns created shop.
        $this->postJson('/api/v1/auth/google', [
            'id_token' => 'fake-valid-id-token',
        ])
            ->assertOk()
            ->assertJsonPath('is_new_user', false)
            ->assertJsonPath('needs_shop_setup', false)
            ->assertJsonPath('shop.name', 'Sita Kirana Pasal');
    }

    public function test_google_login_links_existing_email_account(): void
    {
        $existing = User::factory()->create([
            'email' => 'ram.owner@gmail.com',
            'role' => 'owner',
            'is_active' => true,
        ]);

        Http::fake([
            'https://oauth2.googleapis.com/tokeninfo*' => Http::response([
                'sub' => 'google-sub-99999',
                'email' => 'ram.owner@gmail.com',
                'email_verified' => true,
                'name' => 'Ram Bahadur',
            ], 200),
        ]);

        $this->postJson('/api/v1/auth/google', [
            'id_token' => 'fake-token',
        ])
            ->assertOk()
            ->assertJsonPath('user.id', $existing->id);

        $this->assertDatabaseHas('users', [
            'id' => $existing->id,
            'google_id' => 'google-sub-99999',
        ]);
    }
}
