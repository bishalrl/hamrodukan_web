<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\Shop */
class ShopResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'slug' => $this->slug,
            'owner_name' => $this->owner_name,
            'phone' => $this->phone,
            'address' => $this->address,
            'logo_url' => $this->logo_url,
            'banner_url' => $this->banner_url,
            'theme_template' => $this->theme_template ?: 'classic-kirana',
            'accent_color' => $this->accent_color ?: '#0F5C4C',
            'tagline' => $this->tagline,
            'opening_hours' => $this->opening_hours,
            'delivery_enabled' => (bool) ($this->delivery_enabled ?? true),
            'delivery_fee' => (float) ($this->delivery_fee ?? 0),
            'min_order_amount' => (float) ($this->min_order_amount ?? 0),
            'language_code' => $this->language_code,
            'currency_code' => $this->currency_code,
            'currency_symbol' => $this->currency_symbol ?: 'Rs.',
            'plan' => $this->plan,
            'store_paused' => $this->store_paused,
            'store_url' => url('/store/'.$this->slug),
            'onboarded' => $this->onboarded,
            'pan_number' => $this->pan_number,
            'vat_number' => $this->vat_number,
            'bill_prefix' => $this->bill_prefix,
            'next_bill_number' => $this->next_bill_number,
            'vat_percent' => (float) $this->vat_percent,
            'vat_mode' => $this->vat_mode ?: 'inclusive',
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}
