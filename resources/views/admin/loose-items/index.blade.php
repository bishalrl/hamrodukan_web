@extends('layouts.admin')

@section('title', 'Loose Items Catalog')

@section('topbar-actions')
    <a href="{{ route('admin.loose-items.export') }}" class="btn btn-outline">Export CSV</a>
    <a href="{{ route('admin.loose-items.create') }}" class="btn">+ Add Loose Item</a>
@endsection

@section('content')
    <div class="card" style="margin-bottom:16px;">
        <div class="flex-between">
            <form method="GET" action="{{ route('admin.loose-items.index') }}" class="filters" style="margin-bottom:0;">
                <input type="text" name="q" value="{{ request('q') }}" placeholder="Search egg, dal, rice, anda..." style="min-width:240px;">
                <select name="category_id">
                    <option value="">All categories</option>
                    @foreach ($categories as $cat)
                        <option value="{{ $cat->id }}" @selected(request('category_id') == $cat->id)>{{ $cat->name }}</option>
                    @endforeach
                </select>
                <select name="status">
                    <option value="">All statuses</option>
                    <option value="active" @selected(request('status') === 'active')>Active</option>
                    <option value="inactive" @selected(request('status') === 'inactive')>Inactive</option>
                </select>
                <button type="submit" class="btn btn-sm">Filter</button>
                @if (request()->hasAny(['q', 'category_id', 'status']))
                    <a href="{{ route('admin.loose-items.index') }}" class="btn btn-sm btn-outline">Reset</a>
                @endif
            </form>

            <form method="POST" action="{{ route('admin.loose-items.import') }}" enctype="multipart/form-data" class="flex">
                @csrf
                <input type="file" name="csv" accept=".csv" required style="font-size:12px;">
                <button type="submit" class="btn btn-sm btn-saffron">Import CSV</button>
            </form>
        </div>
    </div>

    <div class="card">
        <div class="table-wrap">
            <table>
                <thead>
                    <tr>
                        <th>Image</th>
                        <th>Names (EN / HI / NE)</th>
                        <th>Category</th>
                        <th>Default Unit</th>
                        <th>Buy / Sell</th>
                        <th>Status</th>
                        <th style="text-align:right;">Actions</th>
                    </tr>
                </thead>
                <tbody>
                    @forelse ($items as $item)
                        <tr>
                            <td>
                                @if ($item->image_url)
                                    <img src="{{ $item->image_url }}" alt="{{ $item->name }}" class="thumb">
                                @else
                                    <div class="thumb" style="display:grid;place-items:center;font-size:11px;color:var(--muted);">No img</div>
                                @endif
                            </td>
                            <td>
                                <strong>{{ $item->name }}</strong>
                                @if ($item->is_featured)
                                    <span class="badge badge-amber" style="margin-left:4px;">Featured</span>
                                @endif
                                <div class="muted" style="font-size:12px;">
                                    {{ $item->name_hi ?: '—' }} · {{ $item->name_ne ?: '—' }}
                                </div>
                                <div class="muted" style="font-size:11px;">Keywords: {{ $item->search_keywords ?: '—' }}</div>
                            </td>
                            <td><span class="badge badge-teal">{{ $item->category?->name ?? 'Uncategorized' }}</span></td>
                            <td>
                                <strong>{{ $item->default_unit }}</strong>
                                <div class="muted" style="font-size:11px;">{{ implode(', ', $item->available_units ?? []) }}</div>
                            </td>
                            <td>
                                <span class="muted">₹{{ number_format($item->suggested_buy_price, 0) }}</span> /
                                <strong>₹{{ number_format($item->suggested_sell_price, 0) }}</strong>
                            </td>
                            <td>
                                <span class="badge {{ $item->is_active ? 'badge-green' : 'badge-gray' }}">
                                    {{ $item->is_active ? 'Active' : 'Inactive' }}
                                </span>
                            </td>
                            <td>
                                <div class="flex" style="justify-content:flex-end;">
                                    <a href="{{ route('admin.loose-items.edit', $item) }}" class="btn btn-sm btn-outline">Edit</a>
                                    <form method="POST" action="{{ route('admin.loose-items.toggle', $item) }}">
                                        @csrf
                                        <button type="submit" class="btn btn-sm btn-outline">{{ $item->is_active ? 'Hide' : 'Show' }}</button>
                                    </form>
                                    <form method="POST" action="{{ route('admin.loose-items.destroy', $item) }}" onsubmit="return confirm('Delete this loose item?')">
                                        @csrf
                                        @method('DELETE')
                                        <button type="submit" class="btn btn-sm btn-danger">Delete</button>
                                    </form>
                                </div>
                            </td>
                        </tr>
                    @empty
                        <tr><td colspan="7" class="muted">No loose items match your filters.</td></tr>
                    @endforelse
                </tbody>
            </table>
        </div>

        <div class="pagination">
            {{ $items->links() }}
        </div>
    </div>
@endsection
