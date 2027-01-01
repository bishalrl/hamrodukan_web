<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class LooseItem extends Model
{
    use HasFactory;

    protected $fillable = [
        'category_id',
        'name',
        'name_hi',
        'name_ne',
        'slug',
        'description',
        'default_unit',
        'available_units',
        'suggested_buy_price',
        'suggested_sell_price',
        'image_path',
        'search_keywords',
        'is_featured',
        'is_active',
        'sort_order',
    ];

    protected function casts(): array
    {
        return [
            'available_units' => 'array',
            'suggested_buy_price' => 'float',
            'suggested_sell_price' => 'float',
            'is_featured' => 'boolean',
            'is_active' => 'boolean',
            'sort_order' => 'integer',
        ];
    }

    protected static function booted(): void
    {
        static::creating(function (LooseItem $item) {
            if (empty($item->slug)) {
                $base = Str::slug($item->name) ?: 'item';
                $slug = $base;
                $i = 1;
                while (static::query()->where('slug', $slug)->exists()) {
                    $slug = $base.'-'.++$i;
                }
                $item->slug = $slug;
            }
            if (empty($item->available_units)) {
                $item->available_units = [$item->default_unit ?: 'kg'];
            }
        });
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }

    public function products(): HasMany
    {
        return $this->hasMany(Product::class);
    }

    public function scopeActive(Builder $query): Builder
    {
        return $query->where('is_active', true);
    }

    public function scopeSearch(Builder $query, ?string $term): Builder
    {
        $term = mb_strtolower(trim((string) $term));
        if ($term === '') {
            return $query;
        }
        $like = '%'.$term.'%';

        return $query->where(function (Builder $q) use ($like) {
            $q->whereRaw('LOWER(name) LIKE ?', [$like])
                ->orWhereRaw('LOWER(COALESCE(name_hi, \'\')) LIKE ?', [$like])
                ->orWhereRaw('LOWER(COALESCE(name_ne, \'\')) LIKE ?', [$like])
                ->orWhereRaw('LOWER(COALESCE(search_keywords, \'\')) LIKE ?', [$like])
                ->orWhereRaw('LOWER(slug) LIKE ?', [$like]);
        });
    }

    public function localizedName(string $lang = 'en'): string
    {
        return match ($lang) {
            'hi' => $this->name_hi ?: $this->name,
            'ne' => $this->name_ne ?: $this->name,
            default => $this->name,
        };
    }

    public function getImageUrlAttribute(): ?string
    {
        if (empty($this->image_path)) {
            return null;
        }
        if (Str::startsWith($this->image_path, ['http://', 'https://'])) {
            return $this->image_path;
        }

        return Storage::disk('public')->url($this->image_path);
    }
}
