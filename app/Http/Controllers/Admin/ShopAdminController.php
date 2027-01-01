<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Shop;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\View\View;

class ShopAdminController extends Controller
{
    public function index(Request $request): View
    {
        $query = Shop::with('user')
            ->withCount(['products', 'sales', 'customers', 'onlineOrders']);

        if ($search = $request->query('q')) {
            $like = '%'.mb_strtolower(trim($search)).'%';
            $query->where(fn ($q) => $q->whereRaw('LOWER(name) LIKE ?', [$like])
                ->orWhereRaw('LOWER(COALESCE(owner_name, \'\')) LIKE ?', [$like])
                ->orWhereRaw('LOWER(COALESCE(phone, \'\')) LIKE ?', [$like]));
        }

        $shops = $query->latest()->paginate(20)->withQueryString();

        return view('admin.shops.index', compact('shops'));
    }

    public function show(Shop $shop): View
    {
        $shop->load('user')
            ->loadCount(['products', 'sales', 'customers', 'onlineOrders', 'expenses']);

        $products = $shop->products()->with('looseItem')->latest()->limit(25)->get();
        $sales = $shop->sales()->with('customer')->latest('sold_at')->limit(15)->get();
        $salesVolume = (float) $shop->sales()->where('status', 'done')->sum('total');
        $grossProfit = (float) $shop->sales()->where('status', 'done')->sum('profit');

        return view('admin.shops.show', compact('shop', 'products', 'sales', 'salesVolume', 'grossProfit'));
    }

    public function updatePlan(Request $request, Shop $shop): RedirectResponse
    {
        $data = $request->validate([
            'plan' => ['required', 'in:free,pro'],
        ]);
        $shop->update($data);

        return back()->with('success', "Shop plan updated to {$data['plan']}.");
    }

    public function togglePause(Shop $shop): RedirectResponse
    {
        $shop->update(['store_paused' => ! $shop->store_paused]);

        return back()->with('success', $shop->store_paused ? 'Store paused.' : 'Store resumed.');
    }
}
