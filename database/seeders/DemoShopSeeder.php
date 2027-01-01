<?php

namespace Database\Seeders;

use App\Models\Customer;
use App\Models\Expense;
use App\Models\LedgerEntry;
use App\Models\LooseItem;
use App\Models\OnlineOrder;
use App\Models\Product;
use App\Models\Sale;
use App\Models\SaleItem;
use App\Models\Shop;
use App\Models\StockMovement;
use App\Models\SupplierDue;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DemoShopSeeder extends Seeder
{
    public function run(): void
    {
        // Admin account for managing the loose-item catalog & database
        User::updateOrCreate(
            ['email' => config('hamropasal.admin.email', 'admin@hamropasal.app')],
            [
                'name' => config('hamropasal.admin.name', 'Hamro Pasal Admin'),
                'password' => Hash::make(config('hamropasal.admin.password', 'password123')),
                'role' => 'admin',
                'is_active' => true,
            ]
        );

        // Demo shop owner for immediate API testing
        $owner = User::updateOrCreate(
            ['email' => 'demo@hamropasal.app'],
            [
                'name' => 'Ram Sharma',
                'phone' => '9800000001',
                'password' => Hash::make('demo12345'),
                'role' => 'owner',
                'is_active' => true,
            ]
        );

        $shop = Shop::updateOrCreate(
            ['slug' => 'hamro-demo-pasal'],
            [
                'user_id' => $owner->id,
                'name' => 'Hamro Demo Pasal',
                'owner_name' => 'Ram Sharma',
                'phone' => '9800000001',
                'address' => 'Baneshwor, Kathmandu',
                'language_code' => 'en',
                'currency_code' => 'NPR',
                'currency_symbol' => '₹',
                'plan' => 'pro',
                'store_paused' => false,
                'onboarded' => true,
                'bill_prefix' => 'INV',
                'next_bill_number' => 2,
                'vat_percent' => 0,
            ]
        );

        // Only seed demo operational rows once
        if ($shop->products()->exists()) {
            return;
        }

        $samples = LooseItem::with('category')
            ->whereIn('slug', ['egg-white', 'toor-dal', 'masoor-dal', 'basmati-rice', 'sugar', 'wheat-flour-atta', 'mustard-oil', 'onion', 'potato'])
            ->get();

        $createdProducts = [];
        foreach ($samples as $item) {
            $product = Product::create([
                'shop_id' => $shop->id,
                'loose_item_id' => $item->id,
                'name' => $item->name,
                'unit' => $item->default_unit,
                'buy_price' => $item->suggested_buy_price,
                'sell_price' => $item->suggested_sell_price,
                'stock_qty' => $item->slug === 'egg-white' ? 90 : 25,
                'low_stock_level' => $item->slug === 'egg-white' ? 20 : 5,
                'category' => $item->category?->name,
                'image_path' => $item->image_path,
                'is_loose' => true,
                'is_visible_online' => true,
                'is_active' => true,
            ]);

            StockMovement::create([
                'shop_id' => $shop->id,
                'product_id' => $product->id,
                'delta' => $product->stock_qty,
                'resulting_qty' => $product->stock_qty,
                'reason' => 'initial',
                'note' => 'Opening stock from demo seed',
            ]);

            $createdProducts[$item->slug] = $product;
        }

        $customer = Customer::create([
            'shop_id' => $shop->id,
            'name' => 'Sita Thapa',
            'phone' => '9800000010',
            'balance' => 545,
            'credit_limit' => 2000,
        ]);

        // Sample udhaar sale
        $rice = $createdProducts['basmati-rice'] ?? null;
        $dal = $createdProducts['toor-dal'] ?? null;
        if ($rice && $dal) {
            $total = (2 * $rice->sell_price) + (1 * $dal->sell_price);
            $profit = (2 * ($rice->sell_price - $rice->buy_price)) + (1 * ($dal->sell_price - $dal->buy_price));

            $sale = Sale::create([
                'shop_id' => $shop->id,
                'customer_id' => $customer->id,
                'sold_at' => now()->subHours(2),
                'total' => $total,
                'discount' => 0,
                'profit' => $profit,
                'payment_type' => 'udhaar',
                'status' => 'done',
                'bill_number' => 'INV-00001',
                'shop_name_snapshot' => $shop->name,
                'shop_address_snapshot' => $shop->address,
                'shop_phone_snapshot' => $shop->phone,
            ]);

            SaleItem::create([
                'sale_id' => $sale->id,
                'product_id' => $rice->id,
                'product_name' => $rice->name,
                'qty' => 2,
                'sell_price' => $rice->sell_price,
                'buy_price' => $rice->buy_price,
                'unit' => $rice->unit,
            ]);

            SaleItem::create([
                'sale_id' => $sale->id,
                'product_id' => $dal->id,
                'product_name' => $dal->name,
                'qty' => 1,
                'sell_price' => $dal->sell_price,
                'buy_price' => $dal->buy_price,
                'unit' => $dal->unit,
            ]);

            LedgerEntry::create([
                'shop_id' => $shop->id,
                'customer_id' => $customer->id,
                'sale_id' => $sale->id,
                'type' => 'credit',
                'amount' => $total,
                'entry_date' => $sale->sold_at,
                'note' => 'Bill '.$sale->bill_number,
            ]);

            $customer->update(['balance' => $total]);
        }

        SupplierDue::create([
            'shop_id' => $shop->id,
            'supplier' => 'Kalimati Wholesale Mart',
            'amount_owed' => 4500,
            'note' => 'Weekly rice & dal restock',
        ]);

        Expense::create([
            'shop_id' => $shop->id,
            'category' => 'electricity',
            'amount' => 1200,
            'expense_date' => now()->subDay(),
            'note' => 'Shop electricity bill',
        ]);

        if ($rice) {
            OnlineOrder::create([
                'shop_id' => $shop->id,
                'customer_name' => 'Hari Gurung',
                'phone' => '9800000022',
                'address' => 'Koteshwor, Kathmandu',
                'mode' => 'delivery',
                'total' => $rice->sell_price * 2,
                'status' => 'new',
                'items_json' => [
                    [
                        'product_id' => $rice->id,
                        'name' => $rice->name,
                        'qty' => 2,
                        'unit' => $rice->unit,
                        'sell_price' => $rice->sell_price,
                    ],
                ],
                'note' => 'Call before delivery',
            ]);
        }
    }
}
