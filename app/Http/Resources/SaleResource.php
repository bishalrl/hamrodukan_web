<?php

namespace App\Http\Resources;

use App\Services\NepalBillHelper;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\Sale */
class SaleResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $vatPct = (float) $this->vat_percent_snapshot;
        $hasVat = $vatPct > 0 || ! empty($this->vat_number_snapshot);
        $invoiceTitle = $hasVat
            ? (! empty($this->buyer_pan) ? 'TAX INVOICE' : 'ABBREVIATED TAX INVOICE')
            : (! empty($this->pan_number_snapshot) ? 'PAN BILL / RECEIPT' : 'SALES BILL');

        $subtotal = (float) ($this->subtotal ?: ($this->total + $this->discount));
        $vatMode = $this->vat_mode_snapshot ?: 'inclusive';
        $tax = NepalBillHelper::computeTax($subtotal, (float) $this->discount, $vatPct, $vatMode);

        return [
            'id' => $this->id,
            'shop_id' => $this->shop_id,
            'customer_id' => $this->customer_id,
            'customer_name' => $this->whenLoaded('customer', fn () => $this->customer?->name),
            'buyer_name' => $this->buyer_name,
            'buyer_address' => $this->buyer_address,
            'buyer_pan' => $this->buyer_pan,
            'client_id' => $this->client_id,
            'sold_at' => $this->sold_at?->toIso8601String(),
            'bs_date' => $this->bs_date,
            'fiscal_year' => $this->fiscal_year,
            'invoice_title' => $invoiceTitle,
            'subtotal' => $subtotal,
            'discount' => (float) $this->discount,
            'taxable_amount' => (float) ($this->taxable_amount ?: $tax['taxable_amount']),
            'vat_amount' => (float) ($this->vat_amount ?: $tax['vat_amount']),
            'total' => (float) $this->total,
            'amount_in_words' => NepalBillHelper::amountInWords((float) $this->total),
            'profit' => (float) $this->profit,
            'payment_type' => $this->payment_type,
            'status' => $this->status,
            'note' => $this->note,
            'bill_number' => $this->bill_number,
            'shop_name_snapshot' => $this->shop_name_snapshot,
            'shop_address_snapshot' => $this->shop_address_snapshot,
            'shop_phone_snapshot' => $this->shop_phone_snapshot,
            'pan_number_snapshot' => $this->pan_number_snapshot,
            'vat_number_snapshot' => $this->vat_number_snapshot,
            'vat_percent_snapshot' => $vatPct,
            'vat_mode_snapshot' => $vatMode,
            'items' => $this->whenLoaded('items', fn () => $this->items->map(fn ($item) => [
                'id' => $item->id,
                'product_id' => $item->product_id,
                'product_name' => $item->product_name,
                'qty' => (float) $item->qty,
                'sell_price' => (float) $item->sell_price,
                'buy_price' => (float) $item->buy_price,
                'unit' => $item->unit,
                'line_total' => $item->line_total,
                'line_profit' => $item->line_profit,
            ])),
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}
