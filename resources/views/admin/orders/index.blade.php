@extends('layouts.admin')

@section('title', 'Online Orders')

@section('content')
    <div class="card" style="margin-bottom:16px;">
        <form method="GET" action="{{ route('admin.orders.index') }}" class="filters" style="margin-bottom:0;">
            <select name="status">
                <option value="">All statuses</option>
                @foreach (['new', 'accepted', 'ready', 'delivered', 'cancelled'] as $st)
                    <option value="{{ $st }}" @selected(request('status') === $st)>{{ ucfirst($st) }}</option>
                @endforeach
            </select>
            <button type="submit" class="btn btn-sm">Filter</button>
        </form>
    </div>

    <div class="card">
        <div class="table-wrap">
            <table>
                <thead>
                    <tr><th>Order</th><th>Shop</th><th>Customer</th><th>Mode / Total</th><th>Status</th><th>Update</th></tr>
                </thead>
                <tbody>
                    @forelse ($orders as $order)
                        <tr>
                            <td><strong>{{ $order->order_number }}</strong></td>
                            <td>{{ $order->shop?->name }}</td>
                            <td>
                                {{ $order->customer_name }}
                                <div class="muted" style="font-size:12px;">{{ $order->phone }}</div>
                            </td>
                            <td>
                                {{ ucfirst($order->mode) }} · <strong>₹{{ number_format($order->total, 2) }}</strong>
                            </td>
                            <td><span class="badge badge-amber">{{ ucfirst($order->status) }}</span></td>
                            <td>
                                <form method="POST" action="{{ route('admin.orders.status', $order) }}" class="flex">
                                    @csrf
                                    @method('PATCH')
                                    <select name="status" style="padding:6px;border:1px solid var(--border);border-radius:8px;font-size:12px;">
                                        @foreach (['new', 'accepted', 'ready', 'delivered', 'cancelled'] as $st)
                                            <option value="{{ $st }}" @selected($order->status === $st)>{{ ucfirst($st) }}</option>
                                        @endforeach
                                    </select>
                                    <button type="submit" class="btn btn-sm btn-outline">Save</button>
                                </form>
                            </td>
                        </tr>
                    @empty
                        <tr><td colspan="6" class="muted">No orders yet.</td></tr>
                    @endforelse
                </tbody>
            </table>
        </div>
        <div class="pagination">{{ $orders->links() }}</div>
    </div>
@endsection
