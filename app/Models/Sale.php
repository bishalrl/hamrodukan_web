<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Sale extends Model
{
    use HasFactory;

    protected $fillable = [
        'shop_id',
        'customer_id',
        'buyer_name',
        'buyer_address',
        'buyer_pan',
        'client_id',
        'sold_at',
        'bs_date',
        'fiscal_year',
        'subtotal',
        'total',
        'discount',
        'taxable_amount',
        'vat_amount',
        'profit',
        'payment_type',
        'status',
        'note',
        'bill_number',
        'shop_name_snapshot',
        'shop_address_snapshot',
        'shop_phone_snapshot',
        'pan_number_snapshot',
        'vat_number_snapshot',
        'vat_percent_snapshot',
        'vat_mode_snapshot',
    ];

    protected function casts(): array
    {
        return [
            'sold_at' => 'datetime',
            'subtotal' => 'float',
            'total' => 'float',
            'discount' => 'float',
            'taxable_amount' => 'float',
            'vat_amount' => 'float',
            'profit' => 'float',
            'vat_percent_snapshot' => 'float',
        ];
    }

    public function shop(): BelongsTo
    {
        return $this->belongsTo(Shop::class);
    }

    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class);
    }

    public function items(): HasMany
    {
        return $this->hasMany(SaleItem::class);
    }

    public function ledgerEntries(): HasMany
    {
        return $this->hasMany(LedgerEntry::class);
    }
}
