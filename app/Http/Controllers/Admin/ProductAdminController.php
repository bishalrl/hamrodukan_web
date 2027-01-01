<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Product;
use Illuminate\Http\Request;
use Illuminate\View\View;

class ProductAdminController extends Controller
{
    public function index(Request $request): View
    {
        $query = Product::with(['shop', 'looseItem']);

        if ($search = $request->query('q')) {
            $like = '%'.mb_strtolower(trim($search)).'%';
            $query->where(fn ($q) => $q->whereRaw('LOWER(name) LIKE ?', [$like])
                ->orWhereRaw('LOWER(COALESCE(barcode, \'\')) LIKE ?', [$like])
                ->orWhereRaw('LOWER(COALESCE(category, \'\')) LIKE ?', [$like]));
        }

        if ($request->query('type') === 'loose') {
            $query->where('is_loose', true);
        } elseif ($request->query('type') === 'packaged') {
            $query->where('is_loose', false);
        }

        $products = $query->latest('updated_at')->paginate(30)->withQueryString();

        return view('admin.products.index', compact('products'));
    }
}
