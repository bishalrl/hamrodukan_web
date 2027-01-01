<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class SupplierDue extends Model
{
    use HasFactory;

    protected $fillable = [
        'shop_id',
        'client_id',
        'supplier',
        'amount_owed',
        'note',
    ];

    protected function casts(): array
    {
        return [
            'amount_owed' => 'float',
        ];
    }

    public function shop(): BelongsTo
    {
        return $this->belongsTo(Shop::class);
    }
}
