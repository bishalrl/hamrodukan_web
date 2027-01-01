<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class StorefrontApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_sync_inventory_public_store_hides_buy_price_and_creates_pickup_order(): void
    {
        $reg = $this->postJson('/api/v1/auth/register', [
            'name' => 'Ram Owner',
            'email' => 'ram@example.test',
            'phone' => '9801234567',
            'password' => 'secret123',
            'shop_name' => 'Annapurna Mart',
        ])->assertCreated();

        $slug = $reg->json('shop.slug');
        $user = User::where('email', 'ram@example.test')->firstOrFail();
        Sanctum::actingAs($user);

        // Publish inventory from mobile app
        $sync = $this->postJson('/api/v1/store-sync/products', [
            'products' => [
                [
                    'client_id' => 'local-1',
                    'name' => 'Toor Dal',
                    'unit' => 'kg',
                    'buy_price' => 150,
                    'sell_price' => 195,
                    'stock_qty' => 12,
                    'category' => 'Dal & Pulses',
                    'is_loose' => true,
                    'is_visible_online' => true,
                ],
                [
                    'client_id' => 'local-2',
                    'name' => 'Hidden Cost Item',
                    'unit' => 'pcs',
                    'buy_price' => 10,
                    'sell_price' => 20,
                    'stock_qty' => 5,
                    'is_visible_online' => false,
                ],
            ],
        ])->assertOk();

        $sync->assertJsonPath('synced_count', 2)
            ->assertJsonPath('online_count', 1);

        // Owner share link
        $this->getJson('/api/v1/store-link')
            ->assertOk()
            ->assertJsonPath('store_url', url('/store/'.$slug));

        // Public storefront JSON hides buy_price and hidden items
        $public = $this->getJson("/api/v1/store/{$slug}")->assertOk();
        $this->assertCount(1, $public->json('products'));
        $first = $public->json('products.0');
        $this->assertSame('Toor Dal', $first['name']);
        $this->assertEquals(195.0, $first['sell_price']);
        $this->assertArrayNotHasKey('buy_price', $first);

        // Public Blade view renders
        $this->get("/store/{$slug}")
            ->assertOk()
            ->assertSee('Annapurna Mart')
            ->assertSee('Toor Dal');

        // Customer places pickup order
        $order = $this->postJson("/api/v1/store/{$slug}/orders", [
            'customer_name' => 'Maya',
            'phone' => '9800009999',
            'mode' => 'pickup',
            'note' => 'Pickup at 6 PM',
            'items' => [['product_id' => $first['id'], 'qty' => 1.5]],
        ])->assertCreated();

        $this->assertEquals(292.5, $order->json('data.total'));
        $this->assertStringContainsString('wa.me/9801234567', (string) $order->json('whatsapp_url'));
    }
}
