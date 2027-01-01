<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\ProductResource;
use App\Models\Shop;
use App\Models\StockMovement;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class StockMovementController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        /** @var Shop $shop */
        $shop = $request->attributes->get('shop');

        $query = $shop->stockMovements()->with('product:id,name,unit')->latest();

        if ($productId = $request->query('product_id')) {
            $query->where('product_id', $productId);
        }

        return response()->json($query->paginate(50));
    }

    public function adjust(Request $request): JsonResponse
    {
        /** @var Shop $shop */
        $shop = $request->attributes->get('shop');

        $data = $request->validate([
            'product_id' => ['required', 'integer'],
            'delta' => ['required', 'numeric'],
            'reason' => ['required', 'string', 'max:40'],
            'note' => ['nullable', 'string', 'max:500'],
        ]);

        $result = DB::transaction(function () use ($shop, $data) {
            $product = $shop->products()->lockForUpdate()->findOrFail($data['product_id']);
            $newQty = max(0, round((float) $product->stock_qty + (float) $data['delta'], 3));
            $product->update(['stock_qty' => $newQty]);

            $movement = StockMovement::create([
                'shop_id' => $shop->id,
                'product_id' => $product->id,
                'delta' => (float) $data['delta'],
                'resulting_qty' => $newQty,
                'reason' => $data['reason'],
                'note' => $data['note'] ?? null,
            ]);

            return [$product, $movement];
        });

        return response()->json([
            'product' => new ProductResource($result[0]->load('looseItem')),
            'movement' => $result[1],
        ], 201);
    }
}
