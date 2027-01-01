<?php

namespace App\Http\Controllers\Web;

use App\Http\Controllers\Controller;
use App\Services\Store\StorefrontService;
use Illuminate\View\View;

class PublicStoreController extends Controller
{
    public function __construct(private readonly StorefrontService $storefront)
    {
    }

    public function __invoke(string $slug): View
    {
        $shop = $this->storefront->findShopBySlug($slug);
        $products = $this->storefront->loadCatalog($shop);
        $categories = $this->storefront->buildCategorySummary($products);

        return view('store.show', compact('shop', 'products', 'categories'));
    }
}
