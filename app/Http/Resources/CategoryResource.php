<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\Category */
class CategoryResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $lang = (string) $request->query('lang', 'en');

        return [
            'id' => $this->id,
            'name' => $this->name,
            'name_hi' => $this->name_hi,
            'name_ne' => $this->name_ne,
            'localized_name' => $this->localizedName($lang),
            'slug' => $this->slug,
            'icon' => $this->icon,
            'color_hex' => $this->color_hex,
            'image_path' => $this->image_path,
            'image_url' => $this->image_url,
            'sort_order' => $this->sort_order,
            'is_active' => $this->is_active,
            'items_count' => $this->whenCounted('looseItems'),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}
