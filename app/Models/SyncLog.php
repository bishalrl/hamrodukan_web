<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class SyncLog extends Model
{
    protected $fillable = [
        'shop_id',
        'operation_type',
        'client_id',
        'payload',
        'status',
        'error_message',
        'client_created_at',
    ];

    protected function casts(): array
    {
        return [
            'payload' => 'array',
            'client_created_at' => 'datetime',
        ];
    }

    public function shop(): BelongsTo
    {
        return $this->belongsTo(Shop::class);
    }
}
