<?php

namespace App\Actions\Store;

use App\Models\OnlineOrder;
use App\Models\Shop;
use App\Services\SaleService;
use Illuminate\Support\Facades\DB;

class FulfillOnlineOrderAction
{
    public function __construct(private readonly SaleService $sales)
    {
    }

    /**
     * Converts a pickup/delivery order into a real Sale and marks it delivered.
     *
     * @return array{order: OnlineOrder, sale_id: int, bill_number: ?string, stock_low_products: array<int, string>}
     */
    public function execute(Shop $shop, OnlineOrder $order, string $paymentType = 'cash'): array
    {
        if ($order->status === 'delivered' && $order->sale_id) {
            return [
                'order' => $order,
                'sale_id' => $order->sale_id,
                'bill_number' => $order->sale?->bill_number,
                'stock_low_products' => [],
            ];
        }

        $mode = in_array($paymentType, ['cash', 'online'], true) ? $paymentType : 'cash';

        return DB::transaction(function () use ($shop, $order, $mode) {
            $items = collect($order->items_json ?? [])->map(fn (array $item) => [
                'product_id' => $item['product_id'],
                'qty' => $item['qty'],
                'sell_price' => $item['sell_price'],
            ])->all();

            $result = $this->sales->record($shop, [
                'payment_type' => $mode,
                'note' => "Online Order {$order->order_number} ({$order->customer_name})",
                'items' => $items,
            ]);

            $order->update([
                'status' => 'delivered',
                'sale_id' => $result['sale']->id,
            ]);

            return [
                'order' => $order->fresh(),
                'sale_id' => $result['sale']->id,
                'bill_number' => $result['sale']->bill_number,
                'stock_low_products' => $result['stock_low_products'],
            ];
        });
    }
}
