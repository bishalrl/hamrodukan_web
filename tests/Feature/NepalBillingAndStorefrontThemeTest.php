<?php

namespace Tests\Feature;

use App\Models\Product;
use App\Models\Shop;
use App\Models\User;
use App\Services\NepalBillHelper;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Tests\TestCase;

class NepalBillingAndStorefrontThemeTest extends TestCase
{
    use RefreshDatabase;

    public function test_nepal_bill_helper_converts_ad_to_bs_fiscal_year_and_words(): void
    {
        $bs = NepalBillHelper::toBsAndFiscalYear(Carbon::create(2027, 1, 2, 12, 0, 0, 'Asia/Kathmandu'));
        $this->assertMatchesRegularExpression('/^2083-\d{2}-\d{2}$/', $bs['bs_date']);
        $this->assertSame('2083/84', $bs['fiscal_year']);

        $this->assertSame('Rupees One Thousand Two Hundred Fifty Only', NepalBillHelper::amountInWords(1250));
        $this->assertSame('Rupees One Lakh Twenty Five Thousand and Fifty Paisa Only', NepalBillHelper::amountInWords(125000.50));

        // VAT inclusive 13% on Rs. 1130 => taxable 1000, vat 130, total 1130
        $inc = NepalBillHelper::computeTax(1130, 0, 13, 'inclusive');
        $this->assertEquals(1000.0, $inc['taxable_amount']);
        $this->assertEquals(130.0, $inc['vat_amount']);
        $this->assertEquals(1130.0, $inc['total']);

        // VAT exclusive 13% on Rs. 1000 => taxable 1000, vat 130, total 1130
        $exc = NepalBillHelper::computeTax(1000, 0, 13, 'exclusive');
        $this->assertEquals(1000.0, $exc['taxable_amount']);
        $this->assertEquals(130.0, $exc['vat_amount']);
        $this->assertEquals(1130.0, $exc['total']);
    }

    public function test_owner_can_customize_storefront_template_and_create_nepal_tax_invoice(): void
    {
        $user = User::factory()->create(['role' => 'owner', 'is_active' => true]);
        $token = $user->createToken('test')->plainTextToken;

        // Invalid 5-digit PAN must fail validation
        $this->withToken($token)->postJson('/api/v1/shops', [
            'name' => 'Himalaya Kirana',
            'phone' => '9801234567',
            'address' => 'Baneshwor, Kathmandu',
            'pan_number' => '12345',
        ])->assertStatus(422)->assertJsonValidationErrors(['pan_number']);

        // Valid 9-digit PAN + storefront template succeeds
        $shopRes = $this->withToken($token)->postJson('/api/v1/shops', [
            'name' => 'Himalaya Kirana',
            'phone' => '9801234567',
            'address' => 'Baneshwor, Kathmandu',
            'pan_number' => '601234567',
            'vat_number' => '601234567',
            'vat_percent' => 13,
            'vat_mode' => 'exclusive',
            'theme_template' => 'fresh-mart',
            'accent_color' => '#15803D',
            'tagline' => 'Fresh organic groceries daily',
            'delivery_fee' => 50,
        ])->assertCreated()
            ->assertJsonPath('data.theme_template', 'fresh-mart')
            ->assertJsonPath('data.vat_mode', 'exclusive');

        $shop = Shop::findOrFail($shopRes->json('data.id'));

        $product = Product::create([
            'shop_id' => $shop->id,
            'name' => 'Basmati Rice',
            'unit' => 'kg',
            'buy_price' => 150,
            'sell_price' => 200,
            'stock_qty' => 20,
            'is_visible_online' => true,
            'is_active' => true,
        ]);

        // Record sale with buyer PAN => produces TAX INVOICE with 13% exclusive VAT
        $saleRes = $this->withToken($token)->postJson('/api/v1/sales', [
            'payment_type' => 'cash',
            'buyer_name' => 'Everest Cafe Pvt. Ltd.',
            'buyer_pan' => '609876543',
            'items' => [
                ['product_id' => $product->id, 'qty' => 5],
            ],
        ])->assertCreated()
            ->assertJsonPath('data.invoice_title', 'TAX INVOICE')
            ->assertJsonPath('data.subtotal', 1000)
            ->assertJsonPath('data.taxable_amount', 1000)
            ->assertJsonPath('data.vat_amount', 130)
            ->assertJsonPath('data.total', 1130)
            ->assertJsonPath('data.amount_in_words', 'Rupees One Thousand One Hundred Thirty Only');

        $this->assertNotEmpty($saleRes->json('data.bs_date'));
        $this->assertNotEmpty($saleRes->json('data.fiscal_year'));

        // Public storefront renders custom template class and tagline
        $this->get('/store/'.$shop->slug)
            ->assertOk()
            ->assertSee('tpl-fresh-mart')
            ->assertSee('Fresh organic groceries daily')
            ->assertSee('Basmati Rice');
    }
}
