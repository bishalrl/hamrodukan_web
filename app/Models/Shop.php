<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class Shop extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'name',
        'slug',
        'owner_name',
        'phone',
        'address',
        'logo_path',
        'theme_template',
        'accent_color',
        'tagline',
        'banner_path',
        'opening_hours',
        'delivery_enabled',
        'delivery_fee',
        'min_order_amount',
        'language_code',
        'currency_code',
        'currency_symbol',
        'plan',
        'store_paused',
        'onboarded',
        'pan_number',
        'vat_number',
        'bill_prefix',
        'next_bill_number',
        'vat_percent',
        'vat_mode',
    ];

    protected function casts(): array
    {
        return [
            'store_paused' => 'boolean',
            'onboarded' => 'boolean',
            'delivery_enabled' => 'boolean',
            'next_bill_number' => 'integer',
            'vat_percent' => 'float',
            'delivery_fee' => 'float',
            'min_order_amount' => 'float',
        ];
    }

    protected static function booted(): void
    {
        static::creating(function (Shop $shop) {
            if (empty($shop->slug)) {
                $base = Str::slug($shop->name) ?: 'shop';
                $slug = $base;
                $i = 1;
                while (static::query()->where('slug', $slug)->exists()) {
                    $slug = $base.'-'.++$i;
                }
                $shop->slug = $slug;
            }
        });
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function products(): HasMany
    {
        return $this->hasMany(Product::class);
    }

    public function customers(): HasMany
    {
        return $this->hasMany(Customer::class);
    }

    public function sales(): HasMany
    {
        return $this->hasMany(Sale::class);
    }

    public function purchases(): HasMany
    {
        return $this->hasMany(Purchase::class);
    }

    public function supplierDues(): HasMany
    {
        return $this->hasMany(SupplierDue::class);
    }

    public function expenses(): HasMany
    {
        return $this->hasMany(Expense::class);
    }

    public function stockMovements(): HasMany
    {
        return $this->hasMany(StockMovement::class);
    }

    public function onlineOrders(): HasMany
    {
        return $this->hasMany(OnlineOrder::class);
    }

    public function ledgerEntries(): HasMany
    {
        return $this->hasMany(LedgerEntry::class);
    }

    public function syncLogs(): HasMany
    {
        return $this->hasMany(SyncLog::class);
    }

    public function getLogoUrlAttribute(): ?string
    {
        if (empty($this->logo_path)) {
            return null;
        }
        if (Str::startsWith($this->logo_path, ['http://', 'https://'])) {
            return $this->logo_path;
        }

        return Storage::disk('public')->url($this->logo_path);
    }

    public function getBannerUrlAttribute(): ?string
    {
        if (empty($this->banner_path)) {
            return null;
        }
        if (Str::startsWith($this->banner_path, ['http://', 'https://'])) {
            return $this->banner_path;
        }

        return Storage::disk('public')->url($this->banner_path);
    }

    public function canAddProduct(): bool
    {
        if ($this->plan === 'pro') {
            return true;
        }

        return $this->products()->where('is_active', true)->count() < config('hamropasal.free_product_limit', 50);
    }

    public function nextFormattedBillNumber(): string
    {
        $number = str_pad((string) $this->next_bill_number, 5, '0', STR_PAD_LEFT);
        $prefix = $this->bill_prefix ?: 'INV';

        return "{$prefix}-{$number}";
    }
}
