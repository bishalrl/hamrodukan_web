@extends('layouts.admin')

@section('title', 'Registered Shops')

@section('content')
    <div class="card" style="margin-bottom:16px;">
        <form method="GET" action="{{ route('admin.shops.index') }}" class="filters" style="margin-bottom:0;">
            <input type="text" name="q" value="{{ request('q') }}" placeholder="Search shop name, owner, phone..." style="min-width:260px;">
            <button type="submit" class="btn btn-sm">Search</button>
        </form>
    </div>

    <div class="card">
        <div class="table-wrap">
            <table>
                <thead>
                    <tr><th>Shop</th><th>Owner / Phone</th><th>Plan</th><th>Records</th><th>Store</th><th></th></tr>
                </thead>
                <tbody>
                    @forelse ($shops as $shop)
                        <tr>
                            <td>
                                <strong>{{ $shop->name }}</strong>
                                <div class="muted" style="font-size:11px;">/{{ $shop->slug }}</div>
                            </td>
                            <td>
                                {{ $shop->owner_name ?: $shop->user?->name }}
                                <div class="muted" style="font-size:12px;">{{ $shop->phone ?: $shop->user?->email }}</div>
                            </td>
                            <td><span class="badge {{ $shop->plan === 'pro' ? 'badge-green' : 'badge-gray' }}">{{ strtoupper($shop->plan) }}</span></td>
                            <td class="muted" style="font-size:12px;">
                                {{ $shop->products_count }} products · {{ $shop->sales_count }} sales · {{ $shop->customers_count }} udhaar
                            </td>
                            <td>
                                <span class="badge {{ $shop->store_paused ? 'badge-red' : 'badge-teal' }}">
                                    {{ $shop->store_paused ? 'Paused' : 'Live' }}
                                </span>
                            </td>
                            <td style="text-align:right;">
                                <a href="{{ route('admin.shops.show', $shop) }}" class="btn btn-sm btn-outline">Manage</a>
                                <a href="{{ route('store.show', $shop->slug) }}" target="_blank" class="btn btn-sm btn-outline">Store ↗</a>
                            </td>
                        </tr>
                    @empty
                        <tr><td colspan="6" class="muted">No shops registered yet.</td></tr>
                    @endforelse
                </tbody>
            </table>
        </div>
        <div class="pagination">{{ $shops->links() }}</div>
    </div>
@endsection
