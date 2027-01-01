<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\Customer */
class CustomerResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'shop_id' => $this->shop_id,
            'client_id' => $this->client_id,
            'name' => $this->name,
            'phone' => $this->phone,
            'balance' => (float) $this->balance,
            'credit_limit' => $this->credit_limit !== null ? (float) $this->credit_limit : null,
            'ledger_entries' => $this->whenLoaded('ledgerEntries', fn () => $this->ledgerEntries->map(fn ($e) => [
                'id' => $e->id,
                'type' => $e->type,
                'amount' => (float) $e->amount,
                'entry_date' => $e->entry_date?->toIso8601String(),
                'note' => $e->note,
                'sale_id' => $e->sale_id,
            ])),
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}
