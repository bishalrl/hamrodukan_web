<?php

namespace App\Actions\Store;

use App\Models\OnlineOrder;
use App\Models\Shop;
use InvalidArgumentException;

class CreateOnlineOrderAction
{
    public function execute(Shop $shop, array $data): OnlineOrder
    {
        if ($shop->store_paused) {
            throw new InvalidArgumentException('This store is currently paused and not accepting new orders.');
        }

        $total = 0.0;
        $orderItems = [];

        foreach ($data['items'] as $row) {
            $product = $shop->products()
                ->active()
                ->where('is_visible_online', true)
                ->find($row['product_id']);

            if (! $product || (float) $product->stock_qty <= 0) {
                continue;
            }

            $qty = round((float) $row['qty'], 3);
            if ($qty <= 0) {
                continue;
            }

            $sellPrice = (float) $product->sell_price;
            $lineTotal = round($qty * $sellPrice, 2);
            $total += $lineTotal;

            $orderItems[] = [
                'product_id' => $product->id,
                'name' => $product->name,
                'qty' => $qty,
                'unit' => $product->unit,
                'is_loose' => (bool) $product->is_loose,
                'sell_price' => $sellPrice,
                'line_total' => $lineTotal,
            ];
        }

        if (empty($orderItems)) {
            throw new InvalidArgumentException('No available products found in your cart.');
        }

        return OnlineOrder::create([
            'shop_id' => $shop->id,
            'customer_name' => trim($data['customer_name']),
            'phone' => trim($data['phone']),
            'address' => ! empty($data['address']) ? trim($data['address']) : null,
            'mode' => $data['mode'],
            'total' => round($total, 2),
            'status' => 'new',
            'items_json' => $orderItems,
            'note' => ! empty($data['note']) ? trim($data['note']) : null,
        ]);
    }
}
