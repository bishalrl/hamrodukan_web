<?php

namespace App\Services\Store;

use App\Models\Shop;
use Illuminate\Database\Eloquent\Collection;

class StorefrontService
{
    public function findShopBySlug(string $slug): Shop
    {
        return Shop::query()->where('slug', $slug)->firstOrFail();
    }

    /**
     * Loads all active, online-visible products for a public storefront.
     * In-stock items appear first, grouped smoothly by category and name.
     *
     * @return Collection<int, \App\Models\Product>
     */
    public function loadCatalog(Shop $shop): Collection
    {
        return $shop->products()
            ->with('looseItem')
            ->active()
            ->where('is_visible_online', true)
            ->orderByRaw('CASE WHEN stock_qty > 0 THEN 0 ELSE 1 END')
            ->orderBy('category')
            ->orderBy('name')
            ->get();
    }

    /**
     * @param  Collection<int, \App\Models\Product>  $products
     * @return array<int, array{name: string, count: int}>
     */
    public function buildCategorySummary(Collection $products): array
    {
        $grouped = $products
            ->groupBy(fn ($product) => $product->category ?: 'General')
            ->map(fn ($items, $name) => [
                'name' => (string) $name,
                'count' => $items->count(),
            ])
            ->sortBy('name')
            ->values()
            ->all();

        return $grouped;
    }
}
