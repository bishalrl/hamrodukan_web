<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>@yield('title', 'Admin') — Hamro Pasal</title>
    <style>
        :root {
            --teal: #0F5C4C;
            --teal-dark: #0A4337;
            --teal-soft: #E6F2EF;
            --saffron: #D97706;
            --saffron-soft: #FEF3C7;
            --paper: #F7F5F0;
            --card: #FFFFFF;
            --border: #E5E0D5;
            --ink: #1C2321;
            --muted: #66706C;
            --danger: #B91C1C;
            --danger-soft: #FEE2E2;
            --success: #15803D;
            --success-soft: #DCFCE7;
            --radius: 14px;
        }
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body {
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
            background: var(--paper);
            color: var(--ink);
            line-height: 1.5;
            display: flex;
            min-height: 100vh;
        }
        a { color: var(--teal); text-decoration: none; }
        .sidebar {
            width: 248px;
            background: var(--teal);
            color: #fff;
            padding: 20px 14px;
            display: flex;
            flex-direction: column;
            gap: 6px;
            flex-shrink: 0;
            position: sticky;
            top: 0;
            height: 100vh;
            overflow-y: auto;
        }
        .brand {
            display: flex;
            align-items: center;
            gap: 10px;
            padding: 6px 10px 20px;
            border-bottom: 1px solid rgba(255,255,255,0.14);
            margin-bottom: 10px;
        }
        .brand-mark {
            width: 36px; height: 36px;
            border-radius: 10px;
            background: var(--saffron);
            display: grid; place-items: center;
            font-weight: 800; font-size: 16px;
            color: #fff;
        }
        .brand h1 { font-size: 16px; font-weight: 700; line-height: 1.2; }
        .brand span { font-size: 11px; opacity: 0.78; }
        .nav-label {
            font-size: 10px; text-transform: uppercase; letter-spacing: 0.08em;
            opacity: 0.6; padding: 12px 12px 4px;
        }
        .nav-link {
            display: flex; align-items: center; gap: 10px;
            color: rgba(255,255,255,0.88);
            padding: 10px 12px;
            border-radius: 10px;
            font-size: 14px; font-weight: 500;
            transition: background 0.15s;
        }
        .nav-link:hover, .nav-link.active {
            background: rgba(255,255,255,0.16);
            color: #fff;
        }
        .sidebar-footer {
            margin-top: auto;
            padding-top: 14px;
            border-top: 1px solid rgba(255,255,255,0.14);
        }
        .main { flex: 1; display: flex; flex-direction: column; min-width: 0; }
        .topbar {
            background: var(--card);
            border-bottom: 1px solid var(--border);
            padding: 14px 28px;
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 16px;
        }
        .topbar h2 { font-size: 20px; font-weight: 700; }
        .content { padding: 24px 28px 40px; max-width: 1320px; width: 100%; }
        .grid { display: grid; gap: 16px; }
        .grid-4 { grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); }
        .grid-3 { grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); }
        .grid-2 { grid-template-columns: repeat(auto-fit, minmax(340px, 1fr)); }
        .card {
            background: var(--card);
            border: 1px solid var(--border);
            border-radius: var(--radius);
            padding: 20px;
        }
        .stat-label { font-size: 12px; color: var(--muted); font-weight: 600; text-transform: uppercase; letter-spacing: 0.04em; }
        .stat-value { font-size: 28px; font-weight: 800; color: var(--ink); margin-top: 4px; }
        .stat-sub { font-size: 12px; color: var(--muted); margin-top: 2px; }
        .btn {
            display: inline-flex; align-items: center; justify-content: center; gap: 6px;
            padding: 9px 16px;
            border-radius: 10px;
            font-size: 13px; font-weight: 600;
            border: 1px solid transparent;
            cursor: pointer;
            transition: all 0.15s;
            background: var(--teal); color: #fff;
        }
        .btn:hover { background: var(--teal-dark); }
        .btn-sm { padding: 6px 11px; font-size: 12px; border-radius: 8px; }
        .btn-outline { background: #fff; color: var(--ink); border-color: var(--border); }
        .btn-outline:hover { background: var(--paper); }
        .btn-saffron { background: var(--saffron); color: #fff; }
        .btn-danger { background: var(--danger-soft); color: var(--danger); }
        .btn-danger:hover { background: #fecaca; }
        .alert {
            padding: 12px 16px; border-radius: 10px; margin-bottom: 16px; font-size: 14px; font-weight: 500;
        }
        .alert-success { background: var(--success-soft); color: var(--success); border: 1px solid #bbf7d0; }
        .alert-error { background: var(--danger-soft); color: var(--danger); border: 1px solid #fecaca; }
        table { width: 100%; border-collapse: collapse; font-size: 14px; }
        th, td { padding: 11px 12px; text-align: left; border-bottom: 1px solid var(--border); vertical-align: middle; }
        th { font-size: 12px; color: var(--muted); text-transform: uppercase; letter-spacing: 0.04em; background: #FAF9F6; }
        tr:last-child td { border-bottom: none; }
        .table-wrap { overflow-x: auto; }
        .thumb {
            width: 48px; height: 48px; border-radius: 10px; object-fit: cover;
            border: 1px solid var(--border); background: var(--paper); display: block;
        }
        .badge {
            display: inline-block; padding: 3px 9px; border-radius: 999px;
            font-size: 11px; font-weight: 700;
        }
        .badge-green { background: var(--success-soft); color: var(--success); }
        .badge-amber { background: var(--saffron-soft); color: #92400E; }
        .badge-red { background: var(--danger-soft); color: var(--danger); }
        .badge-teal { background: var(--teal-soft); color: var(--teal); }
        .badge-gray { background: #F1F0EC; color: var(--muted); }
        .form-row { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 16px; margin-bottom: 14px; }
        .field { display: flex; flex-direction: column; gap: 5px; margin-bottom: 12px; }
        .field label { font-size: 12px; font-weight: 700; color: var(--muted); }
        .field input[type="text"], .field input[type="number"], .field input[type="email"],
        .field input[type="password"], .field select, .field textarea {
            padding: 10px 12px; border: 1px solid var(--border); border-radius: 10px;
            font-size: 14px; background: #fff; color: var(--ink); width: 100%;
        }
        .field input:focus, .field select:focus, .field textarea:focus {
            outline: none; border-color: var(--teal); box-shadow: 0 0 0 3px var(--teal-soft);
        }
        .filters { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; margin-bottom: 16px; }
        .filters input, .filters select {
            padding: 8px 12px; border: 1px solid var(--border); border-radius: 10px; font-size: 13px; background: #fff;
        }
        .flex { display: flex; align-items: center; gap: 8px; }
        .flex-between { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
        .muted { color: var(--muted); font-size: 13px; }
        .pagination { display: flex; gap: 6px; margin-top: 16px; flex-wrap: wrap; }
        @media (max-width: 820px) {
            body { flex-direction: column; }
            .sidebar { width: 100%; height: auto; position: static; flex-direction: row; flex-wrap: wrap; align-items: center; }
            .brand { border-bottom: none; padding-bottom: 6px; margin-bottom: 0; }
            .nav-label { display: none; }
            .sidebar-footer { margin-top: 0; border-top: none; padding-top: 0; margin-left: auto; }
            .content, .topbar { padding-left: 16px; padding-right: 16px; }
        }
    </style>
</head>
<body>
    <aside class="sidebar">
        <div class="brand">
            <div class="brand-mark">HP</div>
            <div>
                <h1>Hamro Pasal</h1>
                <span>Backend Admin</span>
            </div>
        </div>

        <div class="nav-label">Catalog</div>
        <a href="{{ route('admin.dashboard') }}" class="nav-link {{ request()->routeIs('admin.dashboard') ? 'active' : '' }}">Dashboard</a>
        <a href="{{ route('admin.loose-items.index') }}" class="nav-link {{ request()->routeIs('admin.loose-items.*') ? 'active' : '' }}">Loose Items</a>
        <a href="{{ route('admin.categories.index') }}" class="nav-link {{ request()->routeIs('admin.categories.*') ? 'active' : '' }}">Categories</a>

        <div class="nav-label">Operations</div>
        <a href="{{ route('admin.shops.index') }}" class="nav-link {{ request()->routeIs('admin.shops.*') ? 'active' : '' }}">Shops</a>
        <a href="{{ route('admin.products.index') }}" class="nav-link {{ request()->routeIs('admin.products.*') ? 'active' : '' }}">Shop Products</a>
        <a href="{{ route('admin.orders.index') }}" class="nav-link {{ request()->routeIs('admin.orders.*') ? 'active' : '' }}">Online Orders</a>

        <div class="nav-label">System</div>
        <a href="{{ route('admin.database.index') }}" class="nav-link {{ request()->routeIs('admin.database.*') ? 'active' : '' }}">Database Manager</a>
        <a href="{{ url('/api/v1/loose-items') }}" target="_blank" class="nav-link">API JSON Feed ↗</a>

        <div class="sidebar-footer">
            <form method="POST" action="{{ route('admin.logout') }}">
                @csrf
                <button type="submit" class="nav-link" style="width:100%; background:rgba(255,255,255,0.1); border:none; cursor:pointer;">Sign out</button>
            </form>
        </div>
    </aside>

    <div class="main">
        <header class="topbar">
            <h2>@yield('title', 'Dashboard')</h2>
            <div class="flex">@yield('topbar-actions')</div>
        </header>

        <main class="content">
            @if (session('success'))
                <div class="alert alert-success">{{ session('success') }}</div>
            @endif
            @if ($errors->any())
                <div class="alert alert-error">
                    @foreach ($errors->all() as $error)
                        <div>{{ $error }}</div>
                    @endforeach
                </div>
            @endif

            @yield('content')
        </main>
    </div>
</body>
</html>
