<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>HamroDukan — Shop Owner Dashboard</title>
    <meta name="description" content="Manage your Nepal kirana shop, inventory, PAN/VAT bills, Udhaar ledger, and live online website from one clean dashboard.">
    <meta name="theme-color" content="#0F5C4C">
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet">
    <link rel="icon" href="{{ asset('portal/assets/icons/icon-192.png') }}">
    <link rel="apple-touch-icon" href="{{ asset('portal/assets/icons/apple-touch-icon.png') }}">
    <link rel="manifest" href="{{ asset('manifest.json') }}">
    <link rel="stylesheet" href="{{ asset('app/app.css') }}?v=2">
</head>
<body>
    <div id="hd-root">
        <div class="hd-boot-screen">
            <div class="hd-spinner"></div>
            <p>Loading HamroDukan…</p>
        </div>
    </div>

    <div id="hd-modal-root" class="hd-modal-backdrop" role="dialog" aria-modal="true">
        <div class="hd-modal-card" id="hd-modal-card">
            <div class="hd-modal-head">
                <h3 id="hd-modal-title"></h3>
                <button type="button" class="hd-icon-btn" id="hd-modal-close" aria-label="Close">×</button>
            </div>
            <div id="hd-modal-body"></div>
        </div>
    </div>

    <div id="hd-toasts" class="hd-toasts" aria-live="polite"></div>

    <script>
        window.HD_BOOT = {
            apiBase: @json(url('/api/v1')),
            appOrigin: @json(url('/')),
            googleClientId: @json((string) config('hamropasal.google.client_id', '')),
            allowDemoGoogle: @json((bool) config('hamropasal.google.allow_demo_login', false)),
            freeProductLimit: @json((int) config('hamropasal.free_product_limit', 50)),
            initialScreen: @json($initialScreen ?? 'login'),
            logoUrl: @json(asset('portal/assets/app_icon.png')),
        };
    </script>
    <script src="{{ asset('app/icons.js') }}?v=2"></script>
    <script src="{{ asset('app/api.js') }}?v=2"></script>
    <script src="{{ asset('app/views.js') }}?v=2"></script>
    <script src="{{ asset('app/app.js') }}?v=2"></script>
    <script src="{{ asset('app/pwa-install.js') }}?v=2" defer></script>
</body>
</html>
