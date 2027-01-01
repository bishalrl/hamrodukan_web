<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreProductRequest;
use App\Http\Resources\ProductResource;
use App\Models\LooseItem;
use App\Models\Product;
use App\Models\Shop;
use App\Models\StockMovement;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

class ProductController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        /** @var Shop $shop */
        $shop = $request->attributes->get('shop');

        $query = $shop->products()->with('looseItem');

        if (! $request->boolean('include_inactive')) {
            $query->active();
        }

        if ($search = $request->query('q') ?? $request->query('search')) {
            $like = '%'.mb_strtolower(trim($search)).'%';
            $query->where(function ($q) use ($like) {
                $q->whereRaw('LOWER(name) LIKE ?', [$like])
                    ->orWhereRaw('LOWER(COALESCE(barcode, \'\')) LIKE ?', [$like])
                    ->orWhereRaw('LOWER(COALESCE(category, \'\')) LIKE ?', [$like]);
            });
        }

        if ($request->has('is_loose')) {
            $query->where('is_loose', $request->boolean('is_loose'));
        }

        if ($request->boolean('low_stock')) {
            $query->lowStock();
        }

        $query->orderBy('name');

        $perPage = min(max((int) $request->query('per_page', 100), 1), 500);

        return ProductResource::collection($query->paginate($perPage));
    }

    public function show(Request $request, Product $product): ProductResource
    {
        $this->assertOwnership($request, $product);

        return new ProductResource($product->load('looseItem'));
    }

    public function byBarcode(Request $request, string $barcode): JsonResponse
    {
        /** @var Shop $shop */
        $shop = $request->attributes->get('shop');

        $product = $shop->products()
            ->with('looseItem')
            ->active()
            ->where('barcode', $barcode)
            ->first();

        if (! $product) {
            return response()->json([
                'message' => 'Barcode not found.',
                'code' => 'NOT_FOUND',
                'barcode' => $barcode,
            ], 404);
        }

        return (new ProductResource($product))->response();
    }

    public function store(StoreProductRequest $request): JsonResponse
    {
        /** @var Shop $shop */
        $shop = $request->attributes->get('shop');

        if (! $shop->canAddProduct()) {
            return response()->json([
                'message' => 'Free plan allows up to '.config('hamropasal.free_product_limit', 50).' products.',
                'code' => 'FREE_LIMIT',
            ], 422);
        }

        $data = $request->validated();
        unset($data['image']);

        if ($request->hasFile('image')) {
            $data['image_path'] = $request->file('image')->store('products/'.$shop->id, 'public');
        }

        $product = DB::transaction(function () use ($shop, $data) {
            if (! empty($data['client_id'])) {
                $existing = $shop->products()->where('client_id', $data['client_id'])->first();
                if ($existing) {
                    $existing->update($data);

                    return $existing;
                }
            }

            $product = $shop->products()->create($data);

            if ((float) $product->stock_qty > 0) {
                StockMovement::create([
                    'shop_id' => $shop->id,
                    'product_id' => $product->id,
                    'delta' => $product->stock_qty,
                    'resulting_qty' => $product->stock_qty,
                    'reason' => 'initial',
                    'note' => 'Opening stock',
                ]);
            }

            return $product;
        });

        return (new ProductResource($product->load('looseItem')))
            ->response()
            ->setStatusCode(201);
    }

    /**
     * One-tap import of a loose item (egg, dal, rice, etc.) from the master catalog into the shop.
     */
    public function importFromLooseCatalog(Request $request): JsonResponse
    {
        /** @var Shop $shop */
        $shop = $request->attributes->get('shop');

        $validated = $request->validate([
            'loose_item_id' => ['required', 'exists:loose_items,id'],
            'buy_price' => ['nullable', 'numeric', 'min:0'],
            'sell_price' => ['nullable', 'numeric', 'min:0'],
            'stock_qty' => ['nullable', 'numeric', 'min:0'],
            'low_stock_level' => ['nullable', 'numeric', 'min:0'],
            'unit' => ['nullable', 'string', 'max:20'],
            'lang' => ['nullable', 'string', 'in:en,hi,ne'],
        ]);

        if (! $shop->canAddProduct()) {
            return response()->json([
                'message' => 'Free plan allows up to '.config('hamropasal.free_product_limit', 50).' products.',
                'code' => 'FREE_LIMIT',
            ], 422);
        }

        $looseItem = LooseItem::with('category')->findOrFail($validated['loose_item_id']);
        $lang = $validated['lang'] ?? $shop->language_code ?? 'en';

        $product = DB::transaction(function () use ($shop, $looseItem, $validated, $lang) {
            $stock = (float) ($validated['stock_qty'] ?? 0);

            $product = $shop->products()->create([
                'loose_item_id' => $looseItem->id,
                'name' => $looseItem->localizedName($lang),
                'unit' => $validated['unit'] ?? $looseItem->default_unit,
                'buy_price' => $validated['buy_price'] ?? $looseItem->suggested_buy_price,
                'sell_price' => $validated['sell_price'] ?? $looseItem->suggested_sell_price,
                'stock_qty' => $stock,
                'low_stock_level' => $validated['low_stock_level'] ?? 5,
                'category' => $looseItem->category?->localizedName($lang),
                'image_path' => $looseItem->image_path,
                'is_loose' => true,
                'is_visible_online' => true,
                'is_active' => true,
            ]);

            if ($stock > 0) {
                StockMovement::create([
                    'shop_id' => $shop->id,
                    'product_id' => $product->id,
                    'delta' => $stock,
                    'resulting_qty' => $stock,
                    'reason' => 'initial',
                    'note' => 'Imported from loose catalog',
                ]);
            }

            return $product;
        });

        return (new ProductResource($product->load('looseItem')))
            ->response()
            ->setStatusCode(201);
    }

    public function update(Request $request, Product $product): ProductResource
    {
        $this->assertOwnership($request, $product);

        $data = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:150'],
            'barcode' => ['nullable', 'string', 'max:100'],
            'unit' => ['nullable', 'string', 'max:20'],
            'buy_price' => ['nullable', 'numeric', 'min:0'],
            'sell_price' => ['nullable', 'numeric', 'min:0'],
            'stock_qty' => ['nullable', 'numeric', 'min:0'],
            'low_stock_level' => ['nullable', 'numeric', 'min:0'],
            'category' => ['nullable', 'string', 'max:100'],
            'image' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:4096'],
            'image_path' => ['nullable', 'string', 'max:500'],
            'is_loose' => ['nullable', 'boolean'],
            'is_visible_online' => ['nullable', 'boolean'],
            'is_active' => ['nullable', 'boolean'],
        ]);
        unset($data['image']);

        if ($request->hasFile('image')) {
            if ($product->image_path && str_starts_with($product->image_path, 'products/')) {
                Storage::disk('public')->delete($product->image_path);
            }
            $data['image_path'] = $request->file('image')->store('products/'.$product->shop_id, 'public');
        }

        $product->update($data);

        return new ProductResource($product->load('looseItem'));
    }

    public function deactivate(Request $request, Product $product): JsonResponse
    {
        $this->assertOwnership($request, $product);
        $product->update(['is_active' => false]);

        return response()->json(['message' => 'Product deactivated.', 'id' => $product->id]);
    }

    public function lowStock(Request $request): AnonymousResourceCollection
    {
        /** @var Shop $shop */
        $shop = $request->attributes->get('shop');

        $products = $shop->products()
            ->with('looseItem')
            ->lowStock()
            ->get()
            ->sortByDesc(fn (Product $p) => ($p->low_stock_level ?? 0) - $p->stock_qty)
            ->values();

        return ProductResource::collection($products);
    }

    private function assertOwnership(Request $request, Product $product): void
    {
        /** @var Shop $shop */
        $shop = $request->attributes->get('shop');
        abort_if($product->shop_id !== $shop->id, 404);
    }
}
