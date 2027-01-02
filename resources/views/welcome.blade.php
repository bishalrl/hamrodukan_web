<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Hamro Dukan — Smart Kirana Shop Manager &amp; WhatsApp Storefront</title>
    <meta name="description" content="Manage inventory, loose items, fast billing, real daily profit, and customer udhaar — and turn your shop into a live WhatsApp online storefront.">
    <meta name="theme-color" content="#0F5C4C">
    <link rel="manifest" href="{{ asset('manifest.json') }}">
    <link rel="icon" href="{{ asset('portal/assets/icons/icon-192.png') }}">
    <link rel="apple-touch-icon" href="{{ asset('portal/assets/icons/apple-touch-icon.png') }}">
    <style>
        :root {
            --teal: #0F5C4C;
            --teal-dark: #0A3D34;
            --teal-soft: #E6F2EF;
            --saffron: #E07A2F;
            --saffron-dark: #C2621D;
            --saffron-soft: #FFF0E4;
            --paper: #FAF8F3;
            --paper-dark: #E7E1D5;
            --card: #FFFFFF;
            --ink: #17211F;
            --muted: #5C6864;
            --success: #1B7A4E;
            --success-soft: #DCFCE7;
            --radius: 18px;
            --shadow: 0 18px 44px rgba(15, 92, 76, 0.08);
        }

        * { box-sizing: border-box; margin: 0; padding: 0; }
        html { scroll-behavior: smooth; }
        body {
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
            background: var(--paper);
            color: var(--ink);
            line-height: 1.55;
            -webkit-font-smoothing: antialiased;
        }
        a { color: inherit; text-decoration: none; }
        img { max-width: 100%; display: block; }
        .container { max-width: 1140px; margin: 0 auto; padding: 0 22px; }

        /* Sticky Header */
        .site-header {
            position: sticky; top: 0; z-index: 40;
            background: rgba(250, 248, 243, 0.9);
            backdrop-filter: blur(12px);
            border-bottom: 1px solid var(--paper-dark);
        }
        .nav {
            display: flex; align-items: center; justify-content: space-between;
            gap: 18px; height: 70px;
        }
        .brand {
            display: inline-flex; align-items: center; gap: 11px;
            font-size: 19px; font-weight: 800; color: var(--teal); letter-spacing: -0.3px;
        }
        .brand img { width: 38px; height: 38px; border-radius: 10px; box-shadow: 0 4px 12px rgba(15, 92, 76, 0.16); }
        .nav-links { display: flex; align-items: center; gap: 26px; font-size: 14.5px; font-weight: 600; color: var(--muted); }
        .nav-links a:hover { color: var(--teal); }
        .nav-actions { display: flex; align-items: center; gap: 10px; }

        /* Buttons */
        .btn {
            display: inline-flex; align-items: center; justify-content: center; gap: 8px;
            padding: 12px 20px; border-radius: 12px; font-size: 14.5px; font-weight: 700;
            border: 1.5px solid transparent; cursor: pointer;
            transition: transform 0.12s ease, background 0.15s ease, border-color 0.15s ease, box-shadow 0.15s ease;
        }
        .btn:hover { transform: translateY(-1px); }
        .btn-sm { padding: 9px 15px; font-size: 13.5px; border-radius: 10px; }
        .btn-teal { background: var(--teal); color: #fff; }
        .btn-teal:hover { background: var(--teal-dark); }
        .btn-saffron { background: var(--saffron); color: #fff; box-shadow: 0 8px 20px rgba(224, 122, 47, 0.28); }
        .btn-saffron:hover { background: var(--saffron-dark); }
        .btn-outline { background: #fff; color: var(--ink); border-color: var(--paper-dark); }
        .btn-outline:hover { border-color: var(--teal); color: var(--teal); background: var(--teal-soft); }
        .btn-ghost-light {
            background: rgba(255, 255, 255, 0.12); color: #fff;
            border-color: rgba(255, 255, 255, 0.28);
        }
        .btn-ghost-light:hover { background: rgba(255, 255, 255, 0.2); }

        /* Hero */
        .hero {
            background: radial-gradient(circle at 85% 15%, rgba(224, 122, 47, 0.22), transparent 42%),
                        linear-gradient(145deg, var(--teal) 0%, var(--teal-dark) 100%);
            color: #fff;
            padding: 68px 0 76px;
            overflow: hidden;
        }
        .hero-grid {
            display: grid; grid-template-columns: 1.12fr 0.88fr;
            gap: 44px; align-items: center;
        }
        .eyebrow {
            display: inline-flex; align-items: center; gap: 8px;
            background: rgba(255, 255, 255, 0.13);
            border: 1px solid rgba(255, 255, 255, 0.22);
            padding: 6px 14px; border-radius: 999px;
            font-size: 12.5px; font-weight: 700; letter-spacing: 0.2px;
            margin-bottom: 18px;
        }
        .hero h1 {
            font-size: clamp(32px, 4.4vw, 52px);
            line-height: 1.09; letter-spacing: -1px; font-weight: 800;
            margin-bottom: 18px;
        }
        .hero p.lead {
            font-size: 17px; line-height: 1.6; opacity: 0.9;
            max-width: 540px; margin-bottom: 28px;
        }
        .hero-cta { display: flex; flex-wrap: wrap; gap: 12px; margin-bottom: 34px; }
        .hero-metrics {
            display: grid; grid-template-columns: repeat(3, minmax(0, 1fr));
            gap: 16px; padding-top: 24px;
            border-top: 1px solid rgba(255, 255, 255, 0.18);
            max-width: 500px;
        }
        .hero-metrics strong { display: block; font-size: 24px; font-weight: 800; line-height: 1.15; }
        .hero-metrics span { font-size: 12.5px; opacity: 0.82; }

        /* Hero Product Preview Card */
        .preview-card {
            background: var(--paper); color: var(--ink);
            border-radius: 24px; padding: 20px;
            box-shadow: 0 28px 64px rgba(5, 25, 20, 0.36);
            border: 1px solid rgba(255, 255, 255, 0.3);
        }
        .preview-top {
            display: flex; justify-content: space-between; align-items: center;
            padding-bottom: 14px; margin-bottom: 14px;
            border-bottom: 1px solid var(--paper-dark);
        }
        .preview-shop { display: flex; align-items: center; gap: 10px; }
        .preview-avatar {
            width: 38px; height: 38px; border-radius: 11px;
            background: var(--teal); color: #fff; font-weight: 800; font-size: 14px;
            display: grid; place-items: center;
        }
        .preview-pill {
            font-size: 11.5px; font-weight: 700; padding: 4px 10px; border-radius: 999px;
            background: var(--success-soft); color: var(--success);
        }
        .mini-kpis { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 12px; }
        .mini-kpi {
            background: #fff; border: 1px solid var(--paper-dark);
            border-radius: 14px; padding: 12px 14px;
        }
        .mini-kpi span { display: block; font-size: 11.5px; font-weight: 700; color: var(--muted); text-transform: uppercase; }
        .mini-kpi strong { display: block; font-size: 20px; font-weight: 800; margin-top: 3px; letter-spacing: -0.4px; }
        .mini-kpi strong.profit { color: var(--success); }
        .mini-kpi strong.udhaar { color: var(--saffron); }
        .mini-items {
            background: #fff; border: 1px solid var(--paper-dark);
            border-radius: 14px; padding: 12px 14px; margin-bottom: 12px;
        }
        .mini-row {
            display: flex; justify-content: space-between; align-items: center;
            font-size: 13px; padding: 6px 0; border-bottom: 1px dashed var(--paper-dark);
        }
        .mini-row:last-child { border-bottom: none; padding-bottom: 0; }
        .mini-wa {
            background: #16A34A; color: #fff; text-align: center;
            border-radius: 12px; padding: 11px; font-size: 13.5px; font-weight: 700;
        }

        /* Sections */
        .section { padding: 72px 0; }
        .section-alt { background: #fff; border-top: 1px solid var(--paper-dark); border-bottom: 1px solid var(--paper-dark); }
        .section-head { text-align: center; max-width: 660px; margin: 0 auto 42px; }
        .section-tag {
            display: inline-block; font-size: 12px; font-weight: 800; text-transform: uppercase;
            letter-spacing: 0.8px; color: var(--teal); background: var(--teal-soft);
            padding: 5px 12px; border-radius: 999px; margin-bottom: 12px;
        }
        .section-head h2 { font-size: clamp(25px, 3vw, 35px); font-weight: 800; letter-spacing: -0.6px; margin-bottom: 10px; }
        .section-head p { color: var(--muted); font-size: 15.5px; }

        /* 4 Daily Questions */
        .questions-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 16px; }
        .q-card {
            background: var(--card); border: 1px solid var(--paper-dark);
            border-radius: var(--radius); padding: 22px;
            transition: border-color 0.15s, transform 0.15s;
        }
        .q-card:hover { border-color: var(--teal); transform: translateY(-2px); }
        .q-icon {
            width: 44px; height: 44px; border-radius: 12px;
            background: var(--teal-soft); color: var(--teal);
            display: grid; place-items: center; font-size: 21px; margin-bottom: 14px;
        }
        .q-card h3 { font-size: 16px; font-weight: 800; margin-bottom: 6px; }
        .q-card p { font-size: 13.5px; color: var(--muted); }

        /* Steps */
        .steps-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 20px; }
        .step-card {
            background: var(--paper); border: 1px solid var(--paper-dark);
            border-radius: var(--radius); padding: 26px;
        }
        .step-num {
            width: 36px; height: 36px; border-radius: 10px;
            background: var(--saffron); color: #fff; font-weight: 800; font-size: 15px;
            display: grid; place-items: center; margin-bottom: 14px;
        }
        .step-card h3 { font-size: 17px; font-weight: 800; margin-bottom: 8px; }
        .step-card p { font-size: 14px; color: var(--muted); }

        /* Feature Grid */
        .features-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 18px; }
        .feat-card {
            background: #fff; border: 1px solid var(--paper-dark);
            border-radius: var(--radius); padding: 24px;
            box-shadow: 0 6px 20px rgba(15, 92, 76, 0.04);
        }
        .feat-card h3 { font-size: 16.5px; font-weight: 800; margin-bottom: 8px; display: flex; align-items: center; gap: 8px; }
        .feat-card p { font-size: 14px; color: var(--muted); }

        /* Featured Catalog Grid */
        .catalog-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(170px, 1fr)); gap: 16px; }
        .item-card {
            background: #fff; border: 1px solid var(--paper-dark);
            border-radius: 16px; overflow: hidden;
            transition: transform 0.14s, box-shadow 0.14s, border-color 0.14s;
        }
        .item-card:hover { transform: translateY(-3px); border-color: var(--teal); box-shadow: var(--shadow); }
        .item-media { aspect-ratio: 1 / 1; background: #FAF9F5; padding: 14px; display: grid; place-items: center; }
        .item-media img { width: 100%; height: 100%; object-fit: contain; }
        .item-body { padding: 12px 14px 14px; border-top: 1px solid #F1ECE2; }
        .item-title { font-size: 14.5px; font-weight: 800; line-height: 1.25; }
        .item-local { font-size: 12px; color: var(--muted); margin-top: 2px; }
        .item-price { font-size: 14px; font-weight: 800; color: var(--teal); margin-top: 8px; }
        .item-price span { font-size: 12px; font-weight: 600; color: var(--muted); }

        /* CTA Band */
        .cta-band {
            background: linear-gradient(135deg, var(--teal) 0%, var(--teal-dark) 100%);
            color: #fff; border-radius: 26px; padding: 52px 28px;
            text-align: center; box-shadow: var(--shadow);
        }
        .cta-band h2 { font-size: clamp(24px, 3.2vw, 36px); font-weight: 800; letter-spacing: -0.5px; margin-bottom: 10px; }
        .cta-band p { opacity: 0.88; font-size: 16px; max-width: 560px; margin: 0 auto 24px; }
        .cta-actions { display: flex; gap: 12px; justify-content: center; flex-wrap: wrap; }

        /* Footer */
        .site-footer {
            background: #0B2E27; color: rgba(255, 255, 255, 0.84);
            padding: 40px 0 32px; font-size: 14px;
        }
        .footer-row { display: flex; justify-content: space-between; align-items: center; gap: 18px; flex-wrap: wrap; }
        .footer-links { display: flex; gap: 22px; flex-wrap: wrap; font-weight: 600; }
        .footer-links a:hover { color: #fff; }

        /* Mobile Quick-Jump Strip (always visible on mobile — no hidden menu) */
        .mobile-subnav { display: none; }

        @media (max-width: 960px) {
            .hero-grid { grid-template-columns: 1fr; gap: 28px; }
            .questions-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
            .steps-grid, .features-grid { grid-template-columns: 1fr; }
        }
        @media (max-width: 720px) {
            body { overflow-x: hidden; }
            .container { padding: 0 16px; }
            .nav { height: 60px; gap: 10px; }
            .brand { font-size: 16.5px; gap: 8px; }
            .brand img { width: 32px; height: 32px; }
            .nav-links { display: none; }
            .nav-actions { gap: 6px; }
            .nav-actions .btn-sm { padding: 7px 11px; font-size: 12.5px; }
            .mobile-subnav {
                display: flex; gap: 8px; overflow-x: auto; padding: 8px 16px;
                background: #fff; border-bottom: 1px solid var(--paper-dark);
                scrollbar-width: none; -webkit-overflow-scrolling: touch;
            }
            .mobile-subnav::-webkit-scrollbar { display: none; }
            .mobile-subnav a {
                white-space: nowrap; font-size: 12.5px; font-weight: 700;
                color: var(--teal); background: var(--teal-soft);
                padding: 6px 12px; border-radius: 999px; flex-shrink: 0;
            }
            .hero { padding: 32px 0 40px; }
            .hero h1 { font-size: 30px; letter-spacing: -0.6px; }
            .hero p.lead { font-size: 15px; margin-bottom: 20px; }
            .hero-cta { flex-direction: column; }
            .hero-cta .btn { width: 100%; min-height: 48px; }
            .hero-metrics { gap: 10px; }
            .hero-metrics strong { font-size: 20px; }
            .preview-card { padding: 15px; border-radius: 18px; }
            .mini-kpi strong { font-size: 17px; }
            .section { padding: 44px 0; }
            .questions-grid { grid-template-columns: 1fr; }
            .catalog-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
            .cta-band { padding: 34px 18px; border-radius: 20px; }
            .cta-actions { flex-direction: column; }
            .cta-actions .btn { width: 100%; min-height: 48px; }
        }
    </style>
</head>
<body>
    <header class="site-header">
        <div class="container nav">
            <a href="{{ route('home') }}" class="brand">
                <img src="{{ asset('portal/assets/app_icon.png') }}" alt="Hamro Dukan">
                <span>Hamro Dukan</span>
            </a>
            <nav class="nav-links" aria-label="Main navigation">
                <a href="#why">Why HamroDukan</a>
                <a href="#how">How It Works</a>
                <a href="#features">Features</a>
                <a href="#pricing">Pricing</a>
            </nav>
            <div class="nav-actions">
                <a href="{{ route('login') }}" class="btn btn-sm btn-outline">Sign In</a>
                <a href="{{ route('register') }}" class="btn btn-sm btn-saffron">Start Free</a>
            </div>
        </div>
    </header>
    <div class="mobile-subnav" aria-label="Quick links">
        <a href="#" data-pwa-install style="background:var(--saffron);color:#fff;">⬇ Install App</a>
        <a href="#why">Why HamroDukan</a>
        <a href="#how">How It Works</a>
        <a href="#features">Features</a>
        <a href="#pricing">Pricing</a>
        @if ($demoShop)
            <a href="{{ route('store.show', $demoShop->slug) }}">Demo Store →</a>
        @endif
    </div>

    <section class="hero">
        <div class="container hero-grid">
            <div>
                <span class="eyebrow">Built for Neighborhood Kirana &amp; Grocery Shops</span>
                <h1>Run your Pasal smarter. Sell directly on WhatsApp.</h1>
                <p class="lead">
                    Replace paper notebooks with one simple shop manager. Track daily sales, real profit after expenses, live shelf stock, and customer Udhaar — while giving customers a clean online storefront link.
                </p>
                <div class="hero-cta">
                    <a href="{{ route('register') }}" class="btn btn-saffron">Launch Your Pasal Free →</a>
                    <button type="button" class="btn btn-ghost-light" data-pwa-install>⬇ Install Mobile App</button>
                    @if ($demoShop)
                        <a href="{{ route('store.show', $demoShop->slug) }}" class="btn btn-ghost-light">Explore Live Demo Store</a>
                    @endif
                </div>
                <div class="hero-metrics">
                    <div><strong>{{ $looseItemsCount }}+</strong><span>Ready loose items with photos</span></div>
                    <div><strong>11</strong><span>Regional languages</span></div>
                    <div><strong>100%</strong><span>Works offline &amp; on web</span></div>
                </div>
            </div>

            <div class="preview-card" aria-label="Hamro Dukan live shop overview preview">
                <div class="preview-top">
                    <div class="preview-shop">
                        <div class="preview-avatar">HD</div>
                        <div>
                            <strong style="display:block;font-size:15px;">Hamro Demo Pasal</strong>
                            <span style="font-size:12px;color:var(--muted);">Today's Live Overview</span>
                        </div>
                    </div>
                    <span class="preview-pill">● Open Online</span>
                </div>

                <div class="mini-kpis">
                    <div class="mini-kpi">
                        <span>Today's Sales</span>
                        <strong>Rs. 18,450</strong>
                    </div>
                    <div class="mini-kpi">
                        <span>Real Net Profit</span>
                        <strong class="profit">Rs. 3,420</strong>
                    </div>
                    <div class="mini-kpi">
                        <span>Udhaar To Collect</span>
                        <strong class="udhaar">Rs. 6,200</strong>
                    </div>
                    <div class="mini-kpi">
                        <span>Low Stock Alerts</span>
                        <strong>4 items</strong>
                    </div>
                </div>

                <div class="mini-items">
                    <div style="font-size:11.5px;font-weight:800;color:var(--muted);text-transform:uppercase;margin-bottom:4px;">Latest Counter &amp; WhatsApp Orders</div>
                    <div class="mini-row"><span><strong>Bill #INV-0142</strong> · Basmati Rice, Toor Dal</span><strong>Rs. 640</strong></div>
                    <div class="mini-row"><span><strong>Pickup #ORD-0018</strong> · Mustard Oil, Eggs</span><strong style="color:var(--teal);">Rs. 420</strong></div>
                </div>

                <a href="{{ route('register') }}" class="mini-wa" style="display:block;">Launch Your Own Pasal Dashboard →</a>
            </div>
        </div>
    </section>

    <section class="section" id="why">
        <div class="container">
            <div class="section-head">
                <span class="section-tag">Daily Clarity</span>
                <h2>Four questions answered every single day</h2>
                <p>No complicated accounting jargon. Open Hamro Dukan on your phone or laptop and know your shop's exact numbers in seconds.</p>
            </div>
            <div class="questions-grid">
                <div class="q-card">
                    <div class="q-icon">🧾</div>
                    <h3>How much did I sell?</h3>
                    <p>See today's total sales split cleanly across Cash, Online/QR, and Udhaar with instant 58/80mm bill printing.</p>
                </div>
                <div class="q-card">
                    <div class="q-icon">📈</div>
                    <h3>What did I really earn?</h3>
                    <p>Automatic buying vs. selling margin on every bill, minus shop expenses — so you see true net profit.</p>
                </div>
                <div class="q-card">
                    <div class="q-icon">📦</div>
                    <h3>What's left on shelves?</h3>
                    <p>Stock deducts on every sale and builds a "What to buy tomorrow" list you can send to wholesalers on WhatsApp.</p>
                </div>
                <div class="q-card">
                    <div class="q-icon">📒</div>
                    <h3>Who owes me money?</h3>
                    <p>Digital Udhaar/Khata ledger sorted by balance due, with polite one-tap WhatsApp reminders in your language.</p>
                </div>
            </div>
        </div>
    </section>

    <section class="section section-alt" id="how">
        <div class="container">
            <div class="section-head">
                <span class="section-tag">Simple 3-Step Setup</span>
                <h2>From paper notebook to digital Pasal in 2 minutes</h2>
                <p>Works directly in your browser right now, or install as an app on Android &amp; iOS.</p>
            </div>
            <div class="steps-grid">
                <div class="step-card">
                    <div class="step-num">1</div>
                    <h3>Sign In with Google &amp; Name Your Pasal</h3>
                    <p>Create your private shop workspace in seconds with your shop name, WhatsApp number, currency, and optional PAN/VAT details.</p>
                </div>
                <div class="step-card">
                    <div class="step-num">2</div>
                    <h3>Add Packaged &amp; Loose Inventory</h3>
                    <p>Import ready-made staples like egg, dal, rice, atta, oil, and spices with photos — or add your own products and generate barcode labels.</p>
                </div>
                <div class="step-card">
                    <div class="step-num">3</div>
                    <h3>Bill Fast &amp; Share Your Store Link</h3>
                    <p>Record counter sales in seconds and share one link on WhatsApp so local customers can browse prices and order for pickup or delivery.</p>
                </div>
            </div>
        </div>
    </section>

    <section class="section" id="features">
        <div class="container">
            <div class="section-head">
                <span class="section-tag">Complete Shop Toolkit</span>
                <h2>Everything a modern Kirana shop needs</h2>
                <p>Built for speed during rush hours and clarity at closing time.</p>
            </div>
            <div class="features-grid">
                <div class="feat-card">
                    <h3>⚡ Fast Billing &amp; Receipts</h3>
                    <p>Search by English, Nepali, or Hindi name, type or scan barcodes, support decimal weights (0.5 kg), print thermal receipts, or share bills on WhatsApp.</p>
                </div>
                <div class="feat-card">
                    <h3>🌾 {{ $looseItemsCount }}+ Illustrated Loose Items</h3>
                    <p>Pre-loaded catalog of everyday staples across {{ $categoriesCount }} categories with clean product photos and local search aliases (anda, chamal, pitho, nun).</p>
                </div>
                <div class="feat-card">
                    <h3>🛍️ Instant WhatsApp Storefront</h3>
                    <p>Toggle which products appear online, pause the store anytime, and convert incoming pickup or delivery orders into completed sales in one click.</p>
                </div>
                <div class="feat-card">
                    <h3>📒 Udhaar &amp; Supplier Dues</h3>
                    <p>Track customer credit balances, partial repayments, credit limits, wholesaler purchases, and money owed to suppliers in one clear Cash Book.</p>
                </div>
                <div class="feat-card">
                    <h3>🔒 Safe &amp; Private By Design</h3>
                    <p>Your buying costs and profits are never shown to customers. Every shop's data is isolated, exportable as backup JSON, and completely under your control.</p>
                </div>
                <div class="feat-card">
                    <h3>📱 Web, PWA &amp; Mobile Ready</h3>
                    <p>Start immediately on desktop or mobile web without installing anything, or add Hamro Dukan to your home screen for offline-first counter use.</p>
                </div>
            </div>
        </div>
    </section>

    @if ($featuredItems->isNotEmpty())
    <section class="section section-alt" id="catalog">
        <div class="container">
            <div class="section-head">
                <span class="section-tag">Ready-To-Use Catalog</span>
                <h2>Everyday staples pre-loaded with photos</h2>
                <p>Import any item into your own Pasal with one click and set your own local buying &amp; selling prices.</p>
            </div>
            <div class="catalog-grid">
                @foreach ($featuredItems as $item)
                    <article class="item-card">
                        <div class="item-media">
                            @if ($item->image_url)
                                <img src="{{ $item->image_url }}" alt="{{ $item->name }}" loading="lazy">
                            @endif
                        </div>
                        <div class="item-body">
                            <div class="item-title">{{ $item->name }}</div>
                            @if ($item->name_ne)
                                <div class="item-local">{{ $item->name_ne }}</div>
                            @endif
                            <div class="item-price">Rs. {{ number_format((float) $item->suggested_sell_price, 0) }} <span>/ {{ $item->default_unit }}</span></div>
                        </div>
                    </article>
                @endforeach
            </div>
            <div style="text-align:center;margin-top:32px;">
                <a href="{{ route('owner.portal') }}" class="btn btn-teal">Import These Into Your Pasal →</a>
                @if ($demoShop)
                    <a href="{{ route('store.show', $demoShop->slug) }}" class="btn btn-outline" style="margin-left:8px;">Try Customer Demo Store</a>
                @endif
            </div>
        </div>
    </section>
    @endif

    <section class="section" id="pricing">
        <div class="container">
            <div class="section-head">
                <span class="section-tag">Transparent Nepal Pricing</span>
                <h2>Start free. Upgrade only when your shop grows.</h2>
                <p>No hidden charges, no per-order commissions, and your data always stays yours.</p>
            </div>
            <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(290px,1fr));gap:20px;max-width:760px;margin:0 auto 56px;">
                <div style="background:#fff;border:1.5px solid var(--paper-dark);border-radius:20px;padding:28px;">
                    <span class="section-tag" style="margin-bottom:10px;">Starter</span>
                    <div style="font-size:34px;font-weight:800;margin:4px 0;">Rs. 0 <span style="font-size:14px;font-weight:600;color:var(--muted);">/ forever</span></div>
                    <p style="font-size:13.5px;color:var(--muted);margin-bottom:18px;">Everything a neighborhood Pasal needs to go digital today.</p>
                    <ul style="list-style:none;display:grid;gap:9px;font-size:14px;margin-bottom:22px;">
                        <li>✓ Up to 50 active products &amp; loose items</li>
                        <li>✓ Your live shop website at <code>hamrodukan.com/store/…</code></li>
                        <li>✓ Standard Nepal PAN/VAT billing (A4 &amp; 58/80mm)</li>
                        <li>✓ Udhaar ledger &amp; WhatsApp payment reminders</li>
                    </ul>
                    <a href="{{ route('register') }}" class="btn btn-outline" style="width:100%;">Start Free Now</a>
                </div>
                <div style="background:#fff;border:2px solid var(--teal);border-radius:20px;padding:28px;box-shadow:var(--shadow);">
                    <span class="section-tag" style="background:var(--saffron-soft);color:var(--saffron-dark);margin-bottom:10px;">HamroDukan Pro</span>
                    <div style="font-size:34px;font-weight:800;color:var(--teal);margin:4px 0;">Rs. 499 <span style="font-size:14px;font-weight:600;color:var(--muted);">/ month</span></div>
                    <p style="font-size:13.5px;color:var(--muted);margin-bottom:18px;">For busy grocery &amp; departmental stores scaling fast.</p>
                    <ul style="list-style:none;display:grid;gap:9px;font-size:14px;margin-bottom:22px;">
                        <li>✓ <strong>Unlimited</strong> products &amp; barcode labels</li>
                        <li>✓ All 3 customizable storefront website templates</li>
                        <li>✓ Multi-device Mobile + Web real-time cloud sync</li>
                        <li>✓ Priority WhatsApp support &amp; daily backups</li>
                    </ul>
                    <a href="{{ route('register') }}" class="btn btn-saffron" style="width:100%;">Create Pasal &amp; Try Pro</a>
                </div>
            </div>

            <div class="cta-band">
                <h2>Ready to take your Pasal online?</h2>
                <p>Sign in with Google or email, pick your storefront template, and launch your own live shop website in 2 minutes.</p>
                <div class="cta-actions">
                    <a href="{{ route('register') }}" class="btn btn-saffron">Create Your Free Pasal →</a>
                    <a href="{{ route('login') }}" class="btn btn-ghost-light">Sign In to Existing Pasal</a>
                </div>
            </div>
        </div>
    </section>

    <footer class="site-footer">
        <div class="container footer-row">
            <div>
                <strong style="color:#fff;">HamroDukan</strong> · Smart Kirana Shop Manager &amp; WhatsApp Storefront
            </div>
            <div class="footer-links">
                <a href="{{ route('login') }}">Sign In</a>
                <a href="{{ route('register') }}">Start Free Pasal</a>
                @if ($demoShop)
                    <a href="{{ route('store.show', $demoShop->slug) }}">Demo Store</a>
                @endif
                <a href="{{ url('/portal/privacy.html') }}">Privacy Policy</a>
                <a href="mailto:support@hamropasal.app">support@hamropasal.app</a>
            </div>
        </div>
    </footer>
    <script src="{{ asset('app/pwa-install.js') }}" defer></script>
</body>
</html>
