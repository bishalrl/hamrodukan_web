<?php

namespace App\Services;

use App\Models\Customer;
use App\Models\LedgerEntry;
use App\Models\Product;
use App\Models\Sale;
use App\Models\Shop;
use App\Models\StockMovement;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use InvalidArgumentException;

class SaleService
{
    /**
     * Record a sale atomically with frozen prices, stock movements, and udhaar ledger entry.
     *
     * @return array{sale: Sale, stock_low_products: array<int, string>}
     */
    public function record(Shop $shop, array $data): array
    {
        return DB::transaction(function () use ($shop, $data) {
            if (! empty($data['client_id'])) {
                $existing = $shop->sales()->with('items', 'customer')->where('client_id', $data['client_id'])->first();
                if ($existing) {
                    return ['sale' => $existing, 'stock_low_products' => []];
                }
            }

            $shopLocked = Shop::query()->lockForUpdate()->findOrFail($shop->id);

            $customer = null;
            if (($data['payment_type'] ?? 'cash') === 'udhaar') {
                $customer = $shopLocked->customers()->find($data['customer_id'] ?? null);
                if (! $customer) {
                    throw new InvalidArgumentException('A valid customer is required for udhaar sales.');
                }
            }

            $linePayloads = [];
            $grossTotal = 0.0;
            $grossProfit = 0.0;
            $stockLowProducts = [];

            foreach ($data['items'] as $itemData) {
                $product = $shopLocked->products()->lockForUpdate()->find($itemData['product_id']);
                if (! $product) {
                    throw new InvalidArgumentException("Product #{$itemData['product_id']} not found in this shop.");
                }

                $qty = (float) $itemData['qty'];
                $sellPrice = isset($itemData['sell_price']) ? (float) $itemData['sell_price'] : (float) $product->sell_price;
                $buyPrice = isset($itemData['buy_price']) ? (float) $itemData['buy_price'] : (float) $product->buy_price;

                $lineTotal = $sellPrice * $qty;
                $lineProfit = ($sellPrice - $buyPrice) * $qty;

                $grossTotal += $lineTotal;
                $grossProfit += $lineProfit;

                // Per Product Brief 5.2: never block a sale; clamp stock to zero and flag warning.
                $previousQty = (float) $product->stock_qty;
                $resultingQty = max(0.0, round($previousQty - $qty, 3));
                if ($previousQty < $qty) {
                    $stockLowProducts[] = $product->name;
                }

                $product->update(['stock_qty' => $resultingQty]);

                $linePayloads[] = [
                    'product' => $product,
                    'product_name' => $product->name,
                    'qty' => $qty,
                    'sell_price' => $sellPrice,
                    'buy_price' => $buyPrice,
                    'unit' => $product->unit,
                    'resulting_qty' => $resultingQty,
                ];
            }

            $discount = max(0.0, (float) ($data['discount'] ?? 0));
            $vatPercent = (float) ($shopLocked->vat_percent ?? 0);
            $vatMode = $shopLocked->vat_mode ?: 'inclusive';
            $tax = NepalBillHelper::computeTax($grossTotal, $discount, $vatPercent, $vatMode);
            $total = $tax['total'];
            $profit = round($grossProfit - $tax['discount'], 2);
            $soldAt = ! empty($data['sold_at']) ? Carbon::parse($data['sold_at']) : now();
            $bs = NepalBillHelper::toBsAndFiscalYear($soldAt);

            $billNumber = $shopLocked->nextFormattedBillNumber();
            $shopLocked->increment('next_bill_number');

            $sale = Sale::create([
                'shop_id' => $shopLocked->id,
                'customer_id' => $customer?->id,
                'buyer_name' => ! empty($data['buyer_name']) ? trim((string) $data['buyer_name']) : ($customer?->name),
                'buyer_address' => ! empty($data['buyer_address']) ? trim((string) $data['buyer_address']) : null,
                'buyer_pan' => ! empty($data['buyer_pan']) ? trim((string) $data['buyer_pan']) : null,
                'client_id' => $data['client_id'] ?? null,
                'sold_at' => $soldAt,
                'bs_date' => $bs['bs_date'],
                'fiscal_year' => $bs['fiscal_year'],
                'subtotal' => $tax['subtotal'],
                'discount' => $tax['discount'],
                'taxable_amount' => $tax['taxable_amount'],
                'vat_amount' => $tax['vat_amount'],
                'total' => $total,
                'profit' => $profit,
                'payment_type' => $data['payment_type'],
                'status' => 'done',
                'note' => $data['note'] ?? null,
                'bill_number' => $billNumber,
                'shop_name_snapshot' => $shopLocked->name,
                'shop_address_snapshot' => $shopLocked->address,
                'shop_phone_snapshot' => $shopLocked->phone,
                'pan_number_snapshot' => $shopLocked->pan_number,
                'vat_number_snapshot' => $shopLocked->vat_number,
                'vat_percent_snapshot' => $vatPercent,
                'vat_mode_snapshot' => $vatMode,
            ]);

            foreach ($linePayloads as $line) {
                $sale->items()->create([
                    'product_id' => $line['product']->id,
                    'product_name' => $line['product_name'],
                    'qty' => $line['qty'],
                    'sell_price' => $line['sell_price'],
                    'buy_price' => $line['buy_price'],
                    'unit' => $line['unit'],
                ]);

                StockMovement::create([
                    'shop_id' => $shopLocked->id,
                    'product_id' => $line['product']->id,
                    'delta' => -$line['qty'],
                    'resulting_qty' => $line['resulting_qty'],
                    'reason' => 'sale',
                    'note' => 'Sale '.$billNumber,
                ]);
            }

            if ($customer) {
                LedgerEntry::create([
                    'shop_id' => $shopLocked->id,
                    'customer_id' => $customer->id,
                    'sale_id' => $sale->id,
                    'type' => 'credit',
                    'amount' => $total,
                    'entry_date' => $soldAt,
                    'note' => 'Bill '.$billNumber,
                ]);

                Customer::query()->whereKey($customer->id)->increment('balance', $total);
            }

            return [
                'sale' => $sale->load(['items', 'customer']),
                'stock_low_products' => $stockLowProducts,
            ];
        });
    }

    /**
     * Cancel a completed sale and reverse stock and customer udhaar balance atomically.
     */
    public function cancel(Shop $shop, Sale $sale): Sale
    {
        return DB::transaction(function () use ($shop, $sale) {
            $saleLocked = $shop->sales()->with('items')->lockForUpdate()->findOrFail($sale->id);

            if ($saleLocked->status === 'cancelled') {
                return $saleLocked->load(['items', 'customer']);
            }

            foreach ($saleLocked->items as $item) {
                if (! $item->product_id) {
                    continue;
                }
                $product = Product::query()->lockForUpdate()->find($item->product_id);
                if (! $product) {
                    continue;
                }
                $resultingQty = round((float) $product->stock_qty + (float) $item->qty, 3);
                $product->update(['stock_qty' => $resultingQty]);

                StockMovement::create([
                    'shop_id' => $shop->id,
                    'product_id' => $product->id,
                    'delta' => $item->qty,
                    'resulting_qty' => $resultingQty,
                    'reason' => 'cancelled_sale',
                    'note' => 'Cancelled '.$saleLocked->bill_number,
                ]);
            }

            if ($saleLocked->payment_type === 'udhaar' && $saleLocked->customer_id) {
                $customer = Customer::query()->lockForUpdate()->find($saleLocked->customer_id);
                if ($customer) {
                    $newBalance = max(0, round((float) $customer->balance - (float) $saleLocked->total, 2));
                    $customer->update(['balance' => $newBalance]);

                    LedgerEntry::create([
                        'shop_id' => $shop->id,
                        'customer_id' => $customer->id,
                        'sale_id' => $saleLocked->id,
                        'type' => 'reversal',
                        'amount' => $saleLocked->total,
                        'entry_date' => now(),
                        'note' => 'Cancelled bill '.$saleLocked->bill_number,
                    ]);
                }
            }

            $saleLocked->update(['status' => 'cancelled']);

            return $saleLocked->load(['items', 'customer']);
        });
    }
}
