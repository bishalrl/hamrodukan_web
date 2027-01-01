<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Hamro Pasal — Loose Items API & Backend</title>
    <style>
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: #F7F5F0; color: #1C2321; }
        .hero {
            background: linear-gradient(135deg, #0F5C4C 0%, #0A3E33 100%);
            color: #fff; padding: 56px 24px; text-align: center;
        }
        .hero h1 { font-size: 36px; margin-bottom: 10px; }
        .hero p { font-size: 16px; opacity: 0.88; max-width: 620px; margin: 0 auto 24px; }
        .actions { display: flex; gap: 12px; justify-content: center; flex-wrap: wrap; }
        .btn {
            display: inline-block; padding: 11px 20px; border-radius: 10px; font-weight: 700;
            text-decoration: none; font-size: 14px;
        }
        .btn-primary { background: #D97706; color: #fff; }
        .btn-ghost { background: rgba(255,255,255,0.16); color: #fff; }
        .wrap { max-width: 1120px; margin: 0 auto; padding: 36px 24px; }
        .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(160px, 1fr)); gap: 16px; }
        .item {
            background: #fff; border: 1px solid #E5E0D5; border-radius: 14px; overflow: hidden;
            text-align: center; padding-bottom: 12px;
        }
        .item img { width: 100%; aspect-ratio: 1 / 1; object-fit: cover; background: #FAF9F6; }
        .item h3 { font-size: 14px; margin: 10px 8px 2px; }
        .item span { font-size: 12px; color: #66706C; }
        .endpoints { background: #fff; border: 1px solid #E5E0D5; border-radius: 14px; padding: 20px; margin-top: 28px; }
        code { background: #F1EFEA; padding: 2px 6px; border-radius: 6px; font-size: 13px; color: #0F5C4C; }
    </style>
</head>
<body>
    <section class="hero">
        <h1>Hamro Pasal Backend</h1>
        <p>Loose-item image &amp; multilingual name catalog ({{ $looseItemsCount }} items across {{ $categoriesCount }} categories), database manager, online storefront &amp; offline-first sync API.</p>
        <div class="actions">
            <a href="{{ url('/portal/owner.html') }}" class="btn btn-primary">Owner Web Portal (Continue with Google)</a>
            <a href="{{ url('/portal/index.html') }}" class="btn btn-ghost">Install PWA App</a>
            <a href="{{ route('admin.dashboard') }}" class="btn btn-ghost">Admin Panel</a>
            @if ($demoShop)
                <a href="{{ route('store.show', $demoShop->slug) }}" class="btn btn-ghost">Demo Online Store</a>
            @endif
            <a href="{{ url('/api/v1/catalog/bundle') }}" class="btn btn-ghost">Catalog JSON</a>
        </div>
    </section>

    <div class="wrap">
        <h2 style="font-size:20px; margin-bottom:16px;">Featured Loose Items</h2>
        <div class="grid">
            @foreach ($featuredItems as $item)
                <div class="item">
                    @if ($item->image_url)
                        <img src="{{ $item->image_url }}" alt="{{ $item->name }}">
                    @endif
                    <h3>{{ $item->name }}</h3>
                    <span>₹{{ number_format($item->suggested_sell_price, 0) }} / {{ $item->default_unit }}</span>
                </div>
            @endforeach
        </div>

        <div class="endpoints">
            <h2 style="font-size:18px; margin-bottom:12px;">Quick API Endpoints</h2>
            <p style="margin-bottom:8px;"><code>GET /api/v1/loose-items?q=egg&amp;lang=ne</code> — Search loose items with image URLs &amp; localized names</p>
            <p style="margin-bottom:8px;"><code>GET /api/v1/catalog/bundle</code> — Full offline bundle (categories, units &amp; all items)</p>
            <p style="margin-bottom:8px;"><code>POST /api/v1/products/import-loose</code> — Add a catalog loose item into a shop's inventory</p>
            <p><code>POST /api/v1/sync/push</code> &amp; <code>GET /api/v1/sync/pull</code> — Offline-first Flutter sync</p>
        </div>
    </div>
</body>
</html>
