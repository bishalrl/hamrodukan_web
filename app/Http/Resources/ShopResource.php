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
            'language_code' => $this->language_code,
            'currency_code' => $this->currency_code,
            'currency_symbol' => $this->currency_symbol,
            'plan' => $this->plan,
            'store_paused' => $this->store_paused,
            'store_url' => url('/store/'.$this->slug),
            'onboarded' => $this->onboarded,
            'pan_number' => $this->pan_number,
            'vat_number' => $this->vat_number,
            'bill_prefix' => $this->bill_prefix,
            'next_bill_number' => $this->next_bill_number,
            'vat_percent' => (float) $this->vat_percent,
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}
