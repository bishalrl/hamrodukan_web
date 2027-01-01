<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class Product extends Model
{
    use HasFactory;

    protected $fillable = [
        'shop_id',
        'loose_item_id',
        'client_id',
        'name',
        'barcode',
        'unit',
        'buy_price',
        'sell_price',
        'stock_qty',
        'low_stock_level',
        'category',
        'image_path',
        'is_loose',
        'is_visible_online',
        'is_active',
    ];

    protected function casts(): array
    {
        return [
            'buy_price' => 'float',
            'sell_price' => 'float',
            'stock_qty' => 'float',
            'low_stock_level' => 'float',
            'is_loose' => 'boolean',
            'is_visible_online' => 'boolean',
            'is_active' => 'boolean',
        ];
    }

    public function shop(): BelongsTo
    {
        return $this->belongsTo(Shop::class);
    }

    public function looseItem(): BelongsTo
    {
        return $this->belongsTo(LooseItem::class);
    }

    public function saleItems(): HasMany
    {
        return $this->hasMany(SaleItem::class);
    }

    public function stockMovements(): HasMany
    {
        return $this->hasMany(StockMovement::class);
    }

    public function scopeActive(Builder $query): Builder
    {
        return $query->where('is_active', true);
    }

    public function scopeLowStock(Builder $query): Builder
    {
        return $query->where('is_active', true)
            ->whereRaw('stock_qty <= COALESCE(low_stock_level, 0)');
    }

    public function getIsLowStockAttribute(): bool
    {
        return $this->stock_qty <= ($this->low_stock_level ?? 0);
    }

    public function getSellsAtLossAttribute(): bool
    {
        return $this->sell_price > 0 && $this->sell_price < $this->buy_price;
    }

    public function getImageUrlAttribute(): ?string
    {
        if (! empty($this->image_path)) {
            if (Str::startsWith($this->image_path, ['http://', 'https://'])) {
                return $this->image_path;
            }

            return Storage::disk('public')->url($this->image_path);
        }

        if ($this->relationLoaded('looseItem') && $this->looseItem) {
            return $this->looseItem->image_url;
        }

        return null;
    }
}
