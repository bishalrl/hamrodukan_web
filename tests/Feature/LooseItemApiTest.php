<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\LooseItem;
use App\Models\User;
use Database\Seeders\CategorySeeder;
use Database\Seeders\LooseItemSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class LooseItemApiTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed([CategorySeeder::class, LooseItemSeeder::class]);
    }

    public function test_health_endpoint_reports_counts(): void
    {
        $response = $this->getJson('/api/v1/health');

        $response->assertOk()
            ->assertJsonPath('status', 'ok')
            ->assertJsonPath('categories_count', 9)
            ->assertJsonPath('loose_items_count', 40);
    }

    public function test_public_loose_items_search_matches_aliases_and_localizes(): void
    {
        $response = $this->getJson('/api/v1/loose-items?q=anda&lang=ne');

        $response->assertOk();
        $names = collect($response->json('data'))->pluck('slug')->all();
        $this->assertContains('egg-white', $names);
        $this->assertContains('egg-brown', $names);

        $egg = collect($response->json('data'))->firstWhere('slug', 'egg-white');
        $this->assertSame('सेतो अण्डा', $egg['localized_name']);
        $this->assertNotEmpty($egg['image_url']);
    }

    public function test_catalog_bundle_returns_categories_units_and_items(): void
    {
        $response = $this->getJson('/api/v1/catalog/bundle?lang=hi');

        $response->assertOk()
            ->assertJsonStructure(['version', 'updated_at', 'lang', 'units', 'categories', 'items']);
        $this->assertCount(9, $response->json('categories'));
        $this->assertCount(40, $response->json('items'));
    }

    public function test_admin_can_create_loose_item_with_image_upload(): void
    {
        Storage::fake('public');
        $admin = User::factory()->create(['role' => 'admin']);
        Sanctum::actingAs($admin);

        $category = Category::where('slug', 'dal-pulses')->firstOrFail();

        $response = $this->post('/api/v1/admin/loose-items', [
            'category_id' => $category->id,
            'name' => 'Split Pea Dal',
            'name_ne' => 'केराउ दाल',
            'default_unit' => 'kg',
            'suggested_buy_price' => 120,
            'suggested_sell_price' => 145,
            'image' => UploadedFile::fake()->image('pea-dal.png', 256, 256),
        ], ['Accept' => 'application/json']);

        $response->assertCreated()
            ->assertJsonPath('data.name', 'Split Pea Dal');

        $item = LooseItem::where('name', 'Split Pea Dal')->firstOrFail();
        Storage::disk('public')->assertExists($item->image_path);
    }

    public function test_non_admin_cannot_create_loose_item(): void
    {
        $owner = User::factory()->create(['role' => 'owner']);
        Sanctum::actingAs($owner);

        $this->postJson('/api/v1/admin/loose-items', [
            'name' => 'Blocked Item',
            'default_unit' => 'kg',
        ])->assertForbidden();
    }
}
