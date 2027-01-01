<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>{{ $shop->name }} — Order Online &amp; Pickup</title>
    <meta name="description" content="Browse live stock and prices at {{ $shop->name }}. Reserve items and send your order on WhatsApp for quick shop pickup.">
    <link rel="stylesheet" href="{{ asset('store/store.css') }}">
</head>
<body>
    @include('store.partials.hero')
    @include('store.partials.controls')

    <main class="container">
        @if ($shop->store_paused)
            <div class="paused-banner">
                This shop is temporarily paused and not accepting new orders right now.
            </div>
        @endif

        <div class="section-head">
            <h2>Available Products</h2>
            <span class="count-note" id="visible-count">{{ $products->count() }} items</span>
        </div>

        <div class="grid" id="product-grid">
            @foreach ($products as $product)
                @include('store.partials.product-card', ['product' => $product, 'shop' => $shop])
            @endforeach
        </div>

        <div class="empty-state hidden" id="empty-results">
            <p>No matching items found. Try another search or category.</p>
        </div>
    </main>

    @include('store.partials.cart-bar')
    @include('store.partials.checkout-modal')

    <script>
        window.STORE_CONFIG = {
            orderEndpoint: @json(url('/api/v1/store/'.$shop->slug.'/orders')),
            currencySymbol: @json($shop->currency_symbol ?: '₹'),
        };
    </script>
    <script src="{{ asset('store/store.js') }}"></script>
</body>
</html>
