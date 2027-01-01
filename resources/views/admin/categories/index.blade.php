@extends('layouts.admin')

@section('title', 'Categories')

@section('content')
    <div class="grid grid-2" style="align-items:start;">
        <div class="card">
            <h3 style="font-size:16px; margin-bottom:14px;">All Categories</h3>
            <div class="table-wrap">
                <table>
                    <thead>
                        <tr><th>Category</th><th>Items</th><th>Order</th><th style="text-align:right;">Actions</th></tr>
                    </thead>
                    <tbody>
                        @foreach ($categories as $cat)
                            <tr>
                                <td>
                                    <div class="flex">
                                        @if ($cat->image_url)
                                            <img src="{{ $cat->image_url }}" alt="{{ $cat->name }}" class="thumb" style="width:36px;height:36px;">
                                        @endif
                                        <div>
                                            <strong>{{ $cat->name }}</strong>
                                            <div class="muted" style="font-size:11px;">{{ $cat->name_hi ?: '—' }} · {{ $cat->name_ne ?: '—' }}</div>
                                        </div>
                                    </div>
                                </td>
                                <td><span class="badge badge-teal">{{ $cat->loose_items_count }}</span></td>
                                <td>{{ $cat->sort_order }}</td>
                                <td style="text-align:right;">
                                    <form method="POST" action="{{ route('admin.categories.destroy', $cat) }}" onsubmit="return confirm('Delete this category?')">
                                        @csrf
                                        @method('DELETE')
                                        <button type="submit" class="btn btn-sm btn-danger">Delete</button>
                                    </form>
                                </td>
                            </tr>
                        @endforeach
                    </tbody>
                </table>
            </div>
        </div>

        <div class="card">
            <h3 style="font-size:16px; margin-bottom:14px;">Add New Category</h3>
            <form method="POST" action="{{ route('admin.categories.store') }}" enctype="multipart/form-data">
                @csrf
                <div class="field"><label>Name (EN) *</label><input type="text" name="name" required></div>
                <div class="field"><label>Name (Hindi)</label><input type="text" name="name_hi"></div>
                <div class="field"><label>Name (Nepali)</label><input type="text" name="name_ne"></div>
                <div class="form-row">
                    <div class="field"><label>Color Hex</label><input type="text" name="color_hex" value="#0F5C4C"></div>
                    <div class="field"><label>Sort Order</label><input type="number" name="sort_order" value="0" min="0"></div>
                </div>
                <div class="field"><label>Icon Image</label><input type="file" name="image" accept="image/jpeg,image/png,image/webp"></div>
                <button type="submit" class="btn">Add Category</button>
            </form>
        </div>
    </div>
@endsection
