<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Purchase extends Model
{
    use HasFactory;

    protected $fillable = [
        'shop_id',
        'client_id',
        'supplier',
        'purchased_at',
        'total',
        'amount_paid',
        'note',
    ];

    protected function casts(): array
    {
        return [
            'purchased_at' => 'datetime',
            'total' => 'float',
            'amount_paid' => 'float',
        ];
    }

    public function shop(): BelongsTo
    {
        return $this->belongsTo(Shop::class);
    }

    public function items(): HasMany
    {
        return $this->hasMany(PurchaseItem::class);
    }

    public function getUnpaidAmountAttribute(): float
    {
        return max(0, round($this->total - $this->amount_paid, 2));
    }
}
