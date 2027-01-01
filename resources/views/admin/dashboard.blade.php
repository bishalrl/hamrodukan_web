@extends('layouts.admin')

@section('title', 'Dashboard')

@section('topbar-actions')
    <a href="{{ route('admin.loose-items.create') }}" class="btn">+ Add Loose Item</a>
@endsection

@section('content')
    <div class="grid grid-4" style="margin-bottom:20px;">
        <div class="card">
            <div class="stat-label">Loose Catalog Items</div>
            <div class="stat-value">{{ $stats['active_loose_items'] }}</div>
            <div class="stat-sub">{{ $stats['loose_items'] }} total across {{ $stats['categories'] }} categories</div>
        </div>
        <div class="card">
            <div class="stat-label">Registered Shops</div>
            <div class="stat-value">{{ $stats['shops'] }}</div>
            <div class="stat-sub">{{ $stats['products'] }} shop products</div>
        </div>
        <div class="card">
            <div class="stat-label">Sales Recorded</div>
            <div class="stat-value">{{ $stats['sales'] }}</div>
            <div class="stat-sub">₹{{ number_format($stats['sales_volume'], 2) }} total volume</div>
        </div>
        <div class="card">
            <div class="stat-label">Pending Online Orders</div>
            <div class="stat-value" style="color: var(--saffron);">{{ $stats['pending_orders'] }}</div>
            <div class="stat-sub">{{ $stats['customers'] }} udhaar customers</div>
        </div>
    </div>

    <div class="grid grid-2">
        <div class="card">
            <div class="flex-between" style="margin-bottom:14px;">
                <h3 style="font-size:16px;">Recently Updated Loose Items</h3>
                <a href="{{ route('admin.loose-items.index') }}" class="btn btn-sm btn-outline">Manage all</a>
            </div>
            <div class="table-wrap">
                <table>
                    <thead>
                        <tr><th>Item</th><th>Category</th><th>Unit</th><th>Price</th></tr>
                    </thead>
                    <tbody>
                        @forelse ($recentItems as $item)
                            <tr>
                                <td>
                                    <div class="flex">
                                        @if ($item->image_url)
                                            <img src="{{ $item->image_url }}" alt="{{ $item->name }}" class="thumb" style="width:36px;height:36px;">
                                        @endif
                                        <div>
                                            <strong>{{ $item->name }}</strong>
                                            @if ($item->name_ne)
                                                <div class="muted" style="font-size:11px;">{{ $item->name_ne }}</div>
                                            @endif
                                        </div>
                                    </div>
                                </td>
                                <td><span class="badge badge-teal">{{ $item->category?->name ?? '—' }}</span></td>
                                <td>{{ $item->default_unit }}</td>
                                <td>₹{{ number_format($item->suggested_sell_price, 2) }}</td>
                            </tr>
                        @empty
                            <tr><td colspan="4" class="muted">No items yet.</td></tr>
                        @endforelse
                    </tbody>
                </table>
            </div>
        </div>

        <div class="card">
            <div class="flex-between" style="margin-bottom:14px;">
                <h3 style="font-size:16px;">Latest Online Orders</h3>
                <a href="{{ route('admin.orders.index') }}" class="btn btn-sm btn-outline">View all</a>
            </div>
            <div class="table-wrap">
                <table>
                    <thead>
                        <tr><th>Order</th><th>Customer</th><th>Total</th><th>Status</th></tr>
                    </thead>
                    <tbody>
                        @forelse ($recentOrders as $order)
                            <tr>
                                <td>
                                    <strong>{{ $order->order_number }}</strong>
                                    <div class="muted" style="font-size:11px;">{{ $order->shop?->name }}</div>
                                </td>
                                <td>{{ $order->customer_name }}</td>
                                <td>₹{{ number_format($order->total, 2) }}</td>
                                <td><span class="badge badge-amber">{{ ucfirst($order->status) }}</span></td>
                            </tr>
                        @empty
                            <tr><td colspan="4" class="muted">No online orders yet.</td></tr>
                        @endforelse
                    </tbody>
                </table>
            </div>
        </div>
    </div>
@endsection
