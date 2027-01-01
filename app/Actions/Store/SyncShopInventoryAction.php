<?php

namespace App\Actions\Store;

use App\Models\Shop;
use Illuminate\Support\Facades\DB;

class SyncShopInventoryAction
{
    /**
     * Batch upserts products pushed from the shopkeeper's mobile app so the
     * shareable web store link immediately reflects live prices and stock.
     *
     * @param  array<int, array<string, mixed>>  $items
     * @return array{synced_count: int, online_count: int, store_url: string}
     */
    public function execute(Shop $shop, array $items): array
    {
        return DB::transaction(function () use ($shop, $items) {
            $synced = 0;

            foreach ($items as $row) {
                $clientId = (string) ($row['client_id'] ?? $row['local_id'] ?? '');
                if ($clientId === '') {
                    continue;
                }

                $shop->products()->updateOrCreate(
                    ['client_id' => $clientId],
                    [
                        'loose_item_id' => $row['loose_item_id'] ?? null,
                        'name' => trim((string) $row['name']),
                        'barcode' => ! empty($row['barcode']) ? trim((string) $row['barcode']) : null,
                        'unit' => ! empty($row['unit']) ? trim((string) $row['unit']) : 'pcs',
                        'buy_price' => (float) ($row['buy_price'] ?? 0),
                        'sell_price' => (float) ($row['sell_price'] ?? 0),
                        'stock_qty' => max(0, (float) ($row['stock_qty'] ?? 0)),
                        'low_stock_level' => isset($row['low_stock_level']) ? (float) $row['low_stock_level'] : null,
                        'category' => ! empty($row['category']) ? trim((string) $row['category']) : null,
                        'image_path' => ! empty($row['image_path']) ? trim((string) $row['image_path']) : null,
                        'is_loose' => (bool) ($row['is_loose'] ?? false),
                        'is_visible_online' => (bool) ($row['is_visible_online'] ?? true),
                        'is_active' => (bool) ($row['is_active'] ?? true),
                    ]
                );

                $synced++;
            }

            $onlineCount = $shop->products()
                ->active()
                ->where('is_visible_online', true)
                ->where('stock_qty', '>', 0)
                ->count();

            return [
                'synced_count' => $synced,
                'online_count' => $onlineCount,
                'store_url' => url('/store/'.$shop->slug),
            ];
        });
    }
}
