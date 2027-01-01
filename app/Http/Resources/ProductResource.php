<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\Product */
class ProductResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'shop_id' => $this->shop_id,
            'loose_item_id' => $this->loose_item_id,
            'client_id' => $this->client_id,
            'name' => $this->name,
            'barcode' => $this->barcode,
            'unit' => $this->unit,
            'buy_price' => (float) $this->buy_price,
            'sell_price' => (float) $this->sell_price,
            'stock_qty' => (float) $this->stock_qty,
            'low_stock_level' => $this->low_stock_level !== null ? (float) $this->low_stock_level : null,
            'category' => $this->category,
            'image_path' => $this->image_path,
            'image_url' => $this->image_url,
            'is_loose' => $this->is_loose,
            'is_visible_online' => $this->is_visible_online,
            'is_active' => $this->is_active,
            'is_low_stock' => $this->is_low_stock,
            'sells_at_loss' => $this->sells_at_loss,
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}
