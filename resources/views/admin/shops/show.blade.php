@extends('layouts.admin')

@section('title', $shop->name)

@section('topbar-actions')
    <a href="{{ route('store.show', $shop->slug) }}" target="_blank" class="btn btn-outline">Open Public Store ↗</a>
    <a href="{{ route('admin.shops.index') }}" class="btn btn-outline">← All Shops</a>
@endsection

@section('content')
    <div class="grid grid-4" style="margin-bottom:20px;">
        <div class="card">
            <div class="stat-label">Sales Volume</div>
            <div class="stat-value">₹{{ number_format($salesVolume, 0) }}</div>
            <div class="stat-sub">{{ $shop->sales_count }} bills</div>
        </div>
        <div class="card">
            <div class="stat-label">Gross Profit</div>
            <div class="stat-value" style="color:var(--success);">₹{{ number_format($grossProfit, 0) }}</div>
        </div>
        <div class="card">
            <div class="stat-label">Products</div>
            <div class="stat-value">{{ $shop->products_count }}</div>
        </div>
        <div class="card">
            <div class="stat-label">Customers / Orders</div>
            <div class="stat-value">{{ $shop->customers_count }} / {{ $shop->online_orders_count }}</div>
        </div>
    </div>

    <div class="card" style="margin-bottom:20px;">
        <div class="flex-between">
            <div>
                <strong>Owner:</strong> {{ $shop->owner_name }} ({{ $shop->phone ?: $shop->user?->email }}) ·
                <strong>Address:</strong> {{ $shop->address ?: '—' }} ·
                <strong>Language:</strong> {{ strtoupper($shop->language_code) }}
            </div>
            <div class="flex">
                <form method="POST" action="{{ route('admin.shops.plan', $shop) }}" class="flex">
                    @csrf
                    @method('PATCH')
                    <select name="plan" style="padding:7px 10px;border:1px solid var(--border);border-radius:8px;">
                        <option value="free" @selected($shop->plan === 'free')>Free Plan</option>
                        <option value="pro" @selected($shop->plan === 'pro')>Pro Plan</option>
                    </select>
                    <button type="submit" class="btn btn-sm">Update Plan</button>
                </form>
                <form method="POST" action="{{ route('admin.shops.toggle-pause', $shop) }}">
                    @csrf
                    <button type="submit" class="btn btn-sm {{ $shop->store_paused ? 'btn-saffron' : 'btn-outline' }}">
                        {{ $shop->store_paused ? 'Resume Store' : 'Pause Store' }}
                    </button>
                </form>
            </div>
        </div>
    </div>

    <div class="grid grid-2">
        <div class="card">
            <h3 style="font-size:16px; margin-bottom:12px;">Latest Products</h3>
            <div class="table-wrap">
                <table>
                    <thead><tr><th>Name</th><th>Price</th><th>Stock</th><th>Type</th></tr></thead>
                    <tbody>
                        @forelse ($products as $p)
                            <tr>
                                <td>
                                    <div class="flex">
                                        @if ($p->image_url)
                                            <img src="{{ $p->image_url }}" class="thumb" style="width:32px;height:32px;">
                                        @endif
                                        <span>{{ $p->name }}</span>
                                    </div>
                                </td>
                                <td>₹{{ number_format($p->sell_price, 2) }}</td>
                                <td>{{ $p->stock_qty }} {{ $p->unit }}</td>
                                <td><span class="badge {{ $p->is_loose ? 'badge-amber' : 'badge-gray' }}">{{ $p->is_loose ? 'Loose' : 'Packaged' }}</span></td>
                            </tr>
                        @empty
                            <tr><td colspan="4" class="muted">No products yet.</td></tr>
                        @endforelse
                    </tbody>
                </table>
            </div>
        </div>

        <div class="card">
            <h3 style="font-size:16px; margin-bottom:12px;">Recent Sales</h3>
            <div class="table-wrap">
                <table>
                    <thead><tr><th>Bill</th><th>Total</th><th>Profit</th><th>Mode</th></tr></thead>
                    <tbody>
                        @forelse ($sales as $s)
                            <tr>
                                <td>{{ $s->bill_number ?: '#'.$s->id }}</td>
                                <td>₹{{ number_format($s->total, 2) }}</td>
                                <td style="color:{{ $s->profit >= 0 ? 'var(--success)' : 'var(--danger)' }};">₹{{ number_format($s->profit, 2) }}</td>
                                <td><span class="badge badge-teal">{{ strtoupper($s->payment_type) }}</span></td>
                            </tr>
                        @empty
                            <tr><td colspan="4" class="muted">No sales yet.</td></tr>
                        @endforelse
                    </tbody>
                </table>
            </div>
        </div>
    </div>
@endsection
