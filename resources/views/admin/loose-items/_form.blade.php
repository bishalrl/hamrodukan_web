@php $item = $looseItem ?? null; @endphp

<div class="form-row">
    <div class="field">
        <label>English Name *</label>
        <input type="text" name="name" value="{{ old('name', $item?->name) }}" placeholder="e.g. Toor Dal" required>
    </div>
    <div class="field">
        <label>Hindi Name</label>
        <input type="text" name="name_hi" value="{{ old('name_hi', $item?->name_hi) }}" placeholder="e.g. तूर दाल">
    </div>
    <div class="field">
        <label>Nepali Name</label>
        <input type="text" name="name_ne" value="{{ old('name_ne', $item?->name_ne) }}" placeholder="e.g. रहर दाल">
    </div>
</div>

<div class="form-row">
    <div class="field">
        <label>Category</label>
        <select name="category_id">
            <option value="">Uncategorized</option>
            @foreach ($categories as $cat)
                <option value="{{ $cat->id }}" @selected(old('category_id', $item?->category_id) == $cat->id)>{{ $cat->name }}</option>
            @endforeach
        </select>
    </div>
    <div class="field">
        <label>Default Unit *</label>
        <select name="default_unit" required>
            @foreach ($units as $code => $labels)
                <option value="{{ $code }}" @selected(old('default_unit', $item?->default_unit ?? 'kg') === $code)>{{ $code }} — {{ $labels['en'] }}</option>
            @endforeach
        </select>
    </div>
    <div class="field">
        <label>Sort Order</label>
        <input type="number" name="sort_order" value="{{ old('sort_order', $item?->sort_order ?? 0) }}" min="0">
    </div>
</div>

<div class="form-row">
    <div class="field">
        <label>Suggested Buy Price (₹)</label>
        <input type="number" step="0.01" name="suggested_buy_price" value="{{ old('suggested_buy_price', $item?->suggested_buy_price ?? 0) }}" min="0">
    </div>
    <div class="field">
        <label>Suggested Sell Price (₹)</label>
        <input type="number" step="0.01" name="suggested_sell_price" value="{{ old('suggested_sell_price', $item?->suggested_sell_price ?? 0) }}" min="0">
    </div>
    <div class="field">
        <label>Slug (auto-generated if blank)</label>
        <input type="text" name="slug" value="{{ old('slug', $item?->slug) }}" placeholder="toor-dal">
    </div>
</div>

<div class="field">
    <label>Search Keywords (comma-separated aliases in English/Hindi/Nepali/Roman)</label>
    <input type="text" name="search_keywords" value="{{ old('search_keywords', $item?->search_keywords) }}" placeholder="dal, dhal, toor, arhar, rahar, yellow dal">
</div>

<div class="field">
    <label>Description</label>
    <textarea name="description" rows="2">{{ old('description', $item?->description) }}</textarea>
</div>

<div class="field">
    <label>Available Units</label>
    <div class="flex" style="flex-wrap:wrap; gap:14px;">
        @php $selectedUnits = old('available_units', $item?->available_units ?? ['kg', 'g']); @endphp
        @foreach ($units as $code => $labels)
            <label style="display:flex; align-items:center; gap:5px; font-weight:500; color:var(--ink);">
                <input type="checkbox" name="available_units[]" value="{{ $code }}" @checked(in_array($code, $selectedUnits, true))>
                {{ $code }}
            </label>
        @endforeach
    </div>
</div>

<div class="form-row" style="align-items:center;">
    <div class="field">
        <label>Item Image (JPG, PNG, WebP — max 4MB)</label>
        <input type="file" name="image" accept="image/jpeg,image/png,image/webp">
        @if ($item?->image_url)
            <div class="flex" style="margin-top:8px;">
                <img src="{{ $item->image_url }}" alt="{{ $item->name }}" class="thumb" style="width:72px;height:72px;">
                <label style="font-weight:500; color:var(--danger); display:flex; align-items:center; gap:6px;">
                    <input type="checkbox" name="remove_image" value="1"> Remove current image
                </label>
            </div>
        @endif
    </div>
    <div class="field">
        <label>Visibility</label>
        <div class="flex" style="gap:18px; margin-top:6px;">
            <label style="display:flex; align-items:center; gap:6px; font-weight:500; color:var(--ink);">
                <input type="checkbox" name="is_active" value="1" @checked(old('is_active', $item?->is_active ?? true))> Active in API
            </label>
            <label style="display:flex; align-items:center; gap:6px; font-weight:500; color:var(--ink);">
                <input type="checkbox" name="is_featured" value="1" @checked(old('is_featured', $item?->is_featured ?? false))> Featured
            </label>
        </div>
    </div>
</div>
