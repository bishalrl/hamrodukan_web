<?php

namespace Tests\Feature;

use App\Models\LooseItem;
use App\Models\User;
use Database\Seeders\CategorySeeder;
use Database\Seeders\LooseItemSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ShopSyncApiTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed([CategorySeeder::class, LooseItemSeeder::class]);
    }

    public function test_register_import_loose_record_and_cancel_sale(): void
    {
        $reg = $this->postJson('/api/v1/auth/register', [
            'name' => 'Test Owner',
            'email' => 'owner@example.test',
            'phone' => '9800001234',
            'password' => 'secret123',
            'shop_name' => 'Everest Kirana',
        ])->assertCreated();

        $token = $reg->json('token');
        $headers = ['Authorization' => "Bearer {$token}"];

        $dal = LooseItem::where('slug', 'toor-dal')->firstOrFail();

        // Import loose item into shop
        $productRes = $this->withHeaders($headers)->postJson('/api/v1/products/import-loose', [
            'loose_item_id' => $dal->id,
            'buy_price' => 160,
            'sell_price' => 200,
            'stock_qty' => 10,
        ])->assertCreated();

        $productId = $productRes->json('data.id');

        // Record a 2.5 kg loose sale with ₹10 discount
        $saleRes = $this->withHeaders($headers)->postJson('/api/v1/sales', [
            'payment_type' => 'cash',
            'discount' => 10,
            'items' => [
                ['product_id' => $productId, 'qty' => 2.5],
            ],
        ])->assertCreated();

        // Total = 2.5 * 200 - 10 = 490; Profit = 2.5 * (200 - 160) - 10 = 90
        $this->assertEquals(490.0, $saleRes->json('data.total'));
        $this->assertEquals(90.0, $saleRes->json('data.profit'));
        $this->assertDatabaseHas('products', ['id' => $productId, 'stock_qty' => 7.5]);

        // Cancel reverses stock back to 10
        $saleId = $saleRes->json('data.id');
        $this->withHeaders($headers)->postJson("/api/v1/sales/{$saleId}/cancel")
            ->assertOk()
            ->assertJsonPath('data.status', 'cancelled');
        $this->assertDatabaseHas('products', ['id' => $productId, 'stock_qty' => 10]);

        // Dashboard shows zero after cancellation
        $this->withHeaders($headers)->getJson('/api/v1/dashboard?filter=today')
            ->assertOk()
            ->assertJsonPath('sales_total', 0)
            ->assertJsonPath('sales_count', 0);
    }

    public function test_udhaar_sale_and_public_online_order_flow(): void
    {
        $reg = $this->postJson('/api/v1/auth/register', [
            'name' => 'Store Owner',
            'email' => 'store@example.test',
            'phone' => '9811111111',
            'password' => 'secret123',
            'shop_name' => 'Sagarmatha Store',
        ])->assertCreated();

        $slug = $reg->json('shop.slug');
        $user = User::where('email', 'store@example.test')->firstOrFail();
        Sanctum::actingAs($user);

        $rice = LooseItem::where('slug', 'basmati-rice')->firstOrFail();
        $product = $this->postJson('/api/v1/products/import-loose', [
            'loose_item_id' => $rice->id,
            'buy_price' => 140,
            'sell_price' => 180,
            'stock_qty' => 20,
        ])->assertCreated();

        $customer = $this->postJson('/api/v1/customers', [
            'name' => 'Gita Rai',
            'phone' => '9822222222',
        ])->assertCreated();

        $this->postJson('/api/v1/sales', [
            'payment_type' => 'udhaar',
            'customer_id' => $customer->json('data.id'),
            'items' => [['product_id' => $product->json('data.id'), 'qty' => 3]],
        ])->assertCreated();

        $this->assertDatabaseHas('customers', ['id' => $customer->json('data.id'), 'balance' => 540]);

        // Public online order
        $orderRes = $this->postJson("/api/v1/store/{$slug}/orders", [
            'customer_name' => 'Bikash',
            'phone' => '9833333333',
            'mode' => 'pickup',
            'items' => [['product_id' => $product->json('data.id'), 'qty' => 2]],
        ])->assertCreated();

        $this->assertNotEmpty($orderRes->json('whatsapp_url'));
        $this->assertEquals(360.0, $orderRes->json('data.total'));
    }
}
