<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class SaleItem extends Model
{
    use HasFactory;

    protected $fillable = [
        'sale_id',
        'product_id',
        'product_name',
        'qty',
        'sell_price',
        'buy_price',
        'unit',
    ];

    protected function casts(): array
    {
        return [
            'qty' => 'float',
            'sell_price' => 'float',
            'buy_price' => 'float',
        ];
    }

    public function sale(): BelongsTo
    {
        return $this->belongsTo(Sale::class);
    }

    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }

    public function getLineTotalAttribute(): float
    {
        return round($this->sell_price * $this->qty, 2);
    }

    public function getLineProfitAttribute(): float
    {
        return round(($this->sell_price - $this->buy_price) * $this->qty, 2);
    }
}
