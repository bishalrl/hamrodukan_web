<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Public customer-facing product representation.
 * Intentionally omits buy_price and profit margins for shopkeeper privacy.
 *
 * @mixin \App\Models\Product
 */
class StorefrontProductResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'unit' => $this->unit,
            'sell_price' => (float) $this->sell_price,
            'stock_qty' => (float) $this->stock_qty,
            'in_stock' => (float) $this->stock_qty > 0,
            'category' => $this->category ?: 'General',
            'image_url' => $this->image_url,
            'is_loose' => (bool) $this->is_loose,
            'barcode' => $this->barcode,
        ];
    }
}
