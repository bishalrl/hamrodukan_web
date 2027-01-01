<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\LooseItem */
class LooseItemResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $lang = (string) $request->query('lang', 'en');

        return [
            'id' => $this->id,
            'category_id' => $this->category_id,
            'category_name' => $this->whenLoaded('category', fn () => $this->category?->name),
            'category_slug' => $this->whenLoaded('category', fn () => $this->category?->slug),
            'category_localized_name' => $this->whenLoaded('category', fn () => $this->category?->localizedName($lang)),
            'name' => $this->name,
            'name_hi' => $this->name_hi,
            'name_ne' => $this->name_ne,
            'localized_name' => $this->localizedName($lang),
            'slug' => $this->slug,
            'description' => $this->description,
            'default_unit' => $this->default_unit,
            'available_units' => $this->available_units ?? [$this->default_unit],
            'suggested_buy_price' => (float) $this->suggested_buy_price,
            'suggested_sell_price' => (float) $this->suggested_sell_price,
            'image_path' => $this->image_path,
            'image_url' => $this->image_url,
            'search_keywords' => $this->search_keywords,
            'is_featured' => $this->is_featured,
            'is_active' => $this->is_active,
            'sort_order' => $this->sort_order,
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}
