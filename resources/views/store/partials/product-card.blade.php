@php
    $catName = $product->category ?: 'General';
    $inStock = (float) $product->stock_qty > 0;
    $isLow = $inStock && $product->low_stock_level !== null && (float) $product->stock_qty <= (float) $product->low_stock_level;
    $symbol = $shop->currency_symbol ?: '₹';
@endphp
<article
    class="card product-card {{ $inStock ? '' : 'out' }}"
    data-id="{{ $product->id }}"
    data-name="{{ strtolower($product->name) }}"
    data-title="{{ $product->name }}"
    data-category="{{ $catName }}"
    data-price="{{ (float) $product->sell_price }}"
    data-unit="{{ $product->unit }}"
    data-stock="{{ (float) $product->stock_qty }}"
    data-loose="{{ $product->is_loose ? '1' : '0' }}"
>
    <div class="media">
        @if ($product->image_url)
            <img src="{{ $product->image_url }}" alt="{{ $product->name }}" loading="lazy">
        @else
            <div class="media-fallback">{{ strtoupper(substr($product->name, 0, 1)) }}</div>
        @endif
        <span class="badge-type {{ $product->is_loose ? 'badge-loose' : '' }}">
            {{ $product->is_loose ? 'Loose' : 'Packaged' }}
        </span>
    </div>

    <div class="card-body">
        <div class="card-cat">{{ $catName }}</div>
        <h3 class="card-title">{{ $product->name }}</h3>
        <div class="price-row">
            <span class="price">{{ $symbol }}{{ number_format((float) $product->sell_price, 2) }}</span>
            <span class="unit">/ {{ $product->unit }}</span>
        </div>
        <div class="stock {{ ! $inStock ? 'none' : ($isLow ? 'low' : '') }}">
            @if (! $inStock)
                Out of stock
            @elseif ($isLow)
                Only {{ rtrim(rtrim(number_format((float) $product->stock_qty, 2, '.', ''), '0'), '.') }} {{ $product->unit }} left
            @else
                In stock
            @endif
        </div>

        @if ($inStock && ! $shop->store_paused)
            <div class="card-actions" data-action-for="{{ $product->id }}">
                <button type="button" class="btn-add" data-add="{{ $product->id }}">+ Add to cart</button>
            </div>
        @endif
    </div>
</article>
