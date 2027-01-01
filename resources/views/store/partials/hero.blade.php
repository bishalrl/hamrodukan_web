<header class="hero">
    <div class="container">
        <div class="hero-inner">
            @if ($shop->logo_url)
                <img src="{{ $shop->logo_url }}" alt="{{ $shop->name }}" class="shop-avatar">
            @else
                <div class="shop-avatar">{{ strtoupper(substr($shop->name, 0, 2)) }}</div>
            @endif
            <div class="hero-info">
                <h1>{{ $shop->name }}</h1>
                <div class="hero-meta">
                    @if ($shop->address)
                        <span>📍 {{ $shop->address }}</span>
                    @endif
                    @if ($shop->phone)
                        <span>📞 {{ $shop->phone }}</span>
                    @endif
                </div>
                <div class="hero-badges">
                    <span class="pill {{ $shop->store_paused ? 'pill-paused' : 'pill-open' }}">
                        {{ $shop->store_paused ? '● Temporarily Paused' : '● Open for Orders' }}
                    </span>
                    <span class="pill pill-pickup">⚡ Order on WhatsApp &amp; Pickup at Shop</span>
                </div>
            </div>
        </div>
    </div>
</header>
