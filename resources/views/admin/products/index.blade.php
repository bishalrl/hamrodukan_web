@extends('layouts.admin')

@section('title', 'Shop Products')

@section('content')
    <div class="card" style="margin-bottom:16px;">
        <form method="GET" action="{{ route('admin.products.index') }}" class="filters" style="margin-bottom:0;">
            <input type="text" name="q" value="{{ request('q') }}" placeholder="Search product, barcode, category..." style="min-width:240px;">
            <select name="type">
                <option value="">All types</option>
                <option value="loose" @selected(request('type') === 'loose')>Loose items</option>
                <option value="packaged" @selected(request('type') === 'packaged')>Packaged items</option>
            </select>
            <button type="submit" class="btn btn-sm">Filter</button>
        </form>
    </div>

    <div class="card">
        <div class="table-wrap">
            <table>
                <thead>
                    <tr><th>Product</th><th>Shop</th><th>Buy / Sell</th><th>Stock</th><th>Type</th></tr>
                </thead>
                <tbody>
                    @forelse ($products as $p)
                        <tr>
                            <td>
                                <div class="flex">
                                    @if ($p->image_url)
                                        <img src="{{ $p->image_url }}" class="thumb" style="width:36px;height:36px;">
                                    @endif
                                    <div>
                                        <strong>{{ $p->name }}</strong>
                                        <div class="muted" style="font-size:11px;">{{ $p->barcode ?: 'No barcode' }} · {{ $p->category ?: '—' }}</div>
                                    </div>
                                </div>
                            </td>
                            <td>{{ $p->shop?->name }}</td>
                            <td>₹{{ number_format($p->buy_price, 2) }} / <strong>₹{{ number_format($p->sell_price, 2) }}</strong></td>
                            <td>{{ $p->stock_qty }} {{ $p->unit }}</td>
                            <td><span class="badge {{ $p->is_loose ? 'badge-amber' : 'badge-gray' }}">{{ $p->is_loose ? 'Loose' : 'Packaged' }}</span></td>
                        </tr>
                    @empty
                        <tr><td colspan="5" class="muted">No products found.</td></tr>
                    @endforelse
                </tbody>
            </table>
        </div>
        <div class="pagination">{{ $products->links() }}</div>
    </div>
@endsection
