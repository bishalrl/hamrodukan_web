<section class="controls">
    <div class="container">
        <div class="search-wrap">
            <span class="search-icon">🔍</span>
            <input type="search" id="store-search" placeholder="Search egg, dal, rice, oil, snacks…">
        </div>
        <div class="chips">
            <button type="button" class="chip active" data-cat="all">All ({{ $products->count() }})</button>
            @foreach ($categories as $category)
                <button type="button" class="chip" data-cat="{{ $category['name'] }}">
                    {{ $category['name'] }} ({{ $category['count'] }})
                </button>
            @endforeach
        </div>
    </div>
</section>
