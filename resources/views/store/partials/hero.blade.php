<header class="hero" @if ($shop->banner_url) style="background-image: linear-gradient(135deg, rgba(10, 45, 37, 0.84), rgba(10, 45, 37, 0.72)), url('{{ $shop->banner_url }}'); background-size: cover; background-position: center;" @endif>
    <div class="container">
        <div class="hero-inner">
            @if ($shop->logo_url)
                <img src="{{ $shop->logo_url }}" alt="{{ $shop->name }}" class="shop-avatar">
            @else
                <div class="shop-avatar">{{ strtoupper(substr($shop->name, 0, 2)) }}</div>
            @endif
            <div class="hero-info">
                <h1>{{ $shop->name }}</h1>
                @if ($shop->tagline)
                    <p style="font-size:14.5px;opacity:0.92;margin-top:3px;">{{ $shop->tagline }}</p>
                @endif
                <div class="hero-meta">
                    @if ($shop->address)
                        <span>{{ $shop->address }}</span>
                    @endif
                    @if ($shop->phone)
                        <span>Tel: {{ $shop->phone }}</span>
                    @endif
                    @if ($shop->opening_hours)
                        <span>Hours: {{ $shop->opening_hours }}</span>
                    @endif
                </div>
                <div class="hero-badges">
                    <span class="pill {{ $shop->store_paused ? 'pill-paused' : 'pill-open' }}">
                        {{ $shop->store_paused ? '● Temporarily Paused' : '● Open for Orders' }}
                    </span>
                    <span class="pill pill-pickup">
                        {{ ($shop->delivery_enabled ?? true) ? 'Pickup & Home Delivery · WhatsApp Checkout' : 'Self-Pickup at Shop · WhatsApp Checkout' }}
                    </span>
                    @if (($shop->delivery_fee ?? 0) > 0)
                        <span class="pill pill-pickup">Delivery: {{ $shop->currency_symbol ?: 'Rs.' }} {{ number_format((float) $shop->delivery_fee, 0) }}</span>
                    @endif
                </div>
            </div>
        </div>
    </div>
</header>
