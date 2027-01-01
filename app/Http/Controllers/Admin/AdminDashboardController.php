<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Models\Customer;
use App\Models\LooseItem;
use App\Models\OnlineOrder;
use App\Models\Product;
use App\Models\Sale;
use App\Models\Shop;
use Illuminate\View\View;

class AdminDashboardController extends Controller
{
    public function __invoke(): View
    {
        $stats = [
            'loose_items' => LooseItem::count(),
            'active_loose_items' => LooseItem::active()->count(),
            'categories' => Category::count(),
            'shops' => Shop::count(),
            'products' => Product::count(),
            'sales' => Sale::where('status', 'done')->count(),
            'sales_volume' => (float) Sale::where('status', 'done')->sum('total'),
            'customers' => Customer::count(),
            'pending_orders' => OnlineOrder::whereIn('status', ['new', 'accepted', 'ready'])->count(),
        ];

        $recentItems = LooseItem::with('category')->latest('updated_at')->limit(8)->get();
        $recentOrders = OnlineOrder::with('shop')->latest()->limit(6)->get();

        return view('admin.dashboard', compact('stats', 'recentItems', 'recentOrders'));
    }
}
