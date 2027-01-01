<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class OnlineOrder extends Model
{
    use HasFactory;

    protected $fillable = [
        'shop_id',
        'sale_id',
        'order_number',
        'customer_name',
        'phone',
        'address',
        'mode',
        'total',
        'status',
        'items_json',
        'note',
    ];

    protected function casts(): array
    {
        return [
            'total' => 'float',
            'items_json' => 'array',
        ];
    }

    protected static function booted(): void
    {
        static::creating(function (OnlineOrder $order) {
            if (empty($order->order_number)) {
                $order->order_number = 'ORD-'.strtoupper(substr(uniqid(), -6));
            }
        });
    }

    public function shop(): BelongsTo
    {
        return $this->belongsTo(Shop::class);
    }

    public function sale(): BelongsTo
    {
        return $this->belongsTo(Sale::class);
    }
}
