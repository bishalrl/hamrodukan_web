<?php

namespace Tests\Feature;

use App\Models\User;
use Database\Seeders\CategorySeeder;
use Database\Seeders\LooseItemSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminLooseItemTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed([CategorySeeder::class, LooseItemSeeder::class]);
    }

    public function test_admin_pages_and_database_manager_render(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);

        $this->actingAs($admin)->get('/admin')->assertOk()->assertSee('Loose Catalog Items');
        $this->actingAs($admin)->get('/admin/loose-items')->assertOk()->assertSee('White Egg');
        $this->actingAs($admin)->get('/admin/categories')->assertOk()->assertSee('Dal & Pulses');
        $this->actingAs($admin)->get('/admin/database')->assertOk()->assertSee('loose_items');
        $this->actingAs($admin)->get('/admin/database/loose_items')->assertOk()->assertSee('egg-white');
    }

    public function test_guest_is_redirected_to_admin_login(): void
    {
        $this->get('/admin')->assertRedirect('/admin/login');
        $this->get('/admin/login')->assertOk()->assertSee('Hamro Pasal Admin');
    }
}
