<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\CategoryResource;
use App\Http\Resources\CustomerResource;
use App\Http\Resources\LooseItemResource;
use App\Http\Resources\ProductResource;
use App\Http\Resources\SaleResource;
use App\Http\Resources\ShopResource;
use App\Models\Category;
use App\Models\LooseItem;
use App\Models\Shop;
use App\Models\SyncLog;
use App\Services\SaleService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;

class SyncController extends Controller
{
    public function __construct(private readonly SaleService $sales)
    {
    }

    /**
     * Push queued offline operations from Hamro Pasal's Flutter SyncQueue.
     */
    public function push(Request $request): JsonResponse
    {
        /** @var Shop $shop */
        $shop = $request->attributes->get('shop');

        $validated = $request->validate([
            'operations' => ['required', 'array', 'min:1'],
            'operations.*.type' => ['required', 'string', 'max:60'],
            'operations.*.client_id' => ['nullable', 'string', 'max:100'],
            'operations.*.payload' => ['required', 'array'],
            'operations.*.created_at' => ['nullable', 'date'],
        ]);

        $results = [];

        foreach ($validated['operations'] as $op) {
            $type = $op['type'];
            $clientId = $op['client_id'] ?? ($op['payload']['client_id'] ?? null);
            $payload = $op['payload'];

            try {
                if ($clientId && SyncLog::query()
                    ->where('shop_id', $shop->id)
                    ->where('operation_type', $type)
                    ->where('client_id', $clientId)
                    ->where('status', 'applied')
                    ->exists()) {
                    $results[] = ['type' => $type, 'client_id' => $clientId, 'status' => 'duplicate'];
                    continue;
                }

                $this->applyOperation($shop, $type, $clientId, $payload);

                SyncLog::create([
                    'shop_id' => $shop->id,
                    'operation_type' => $type,
                    'client_id' => $clientId,
                    'payload' => $payload,
                    'status' => 'applied',
                    'client_created_at' => ! empty($op['created_at']) ? Carbon::parse($op['created_at']) : null,
                ]);

                $results[] = ['type' => $type, 'client_id' => $clientId, 'status' => 'applied'];
            } catch (\Throwable $e) {
                SyncLog::create([
                    'shop_id' => $shop->id,
                    'operation_type' => $type,
                    'client_id' => $clientId,
                    'payload' => $payload,
                    'status' => 'failed',
                    'error_message' => $e->getMessage(),
                    'client_created_at' => ! empty($op['created_at']) ? Carbon::parse($op['created_at']) : null,
                ]);

                $results[] = [
                    'type' => $type,
                    'client_id' => $clientId,
                    'status' => 'failed',
                    'error' => $e->getMessage(),
                ];
            }
        }

        return response()->json([
            'results' => $results,
            'server_time' => now()->toIso8601String(),
        ]);
    }

    /**
     * Pull delta updates for multi-device restore & loose-item catalog updates.
     */
    public function pull(Request $request): JsonResponse
    {
        /** @var Shop $shop */
        $shop = $request->attributes->get('shop');
        $since = $request->query('updated_since') ? Carbon::parse($request->query('updated_since')) : null;

        $products = $shop->products()->with('looseItem');
        $customers = $shop->customers();
        $sales = $shop->sales()->with(['items', 'customer']);
        $expenses = $shop->expenses();
        $supplierDues = $shop->supplierDues();
        $looseItems = LooseItem::active()->with('category');
        $categories = Category::active();

        if ($since) {
            $products->where('updated_at', '>=', $since);
            $customers->where('updated_at', '>=', $since);
            $sales->where('updated_at', '>=', $since);
            $expenses->where('updated_at', '>=', $since);
            $supplierDues->where('updated_at', '>=', $since);
            $looseItems->where('updated_at', '>=', $since);
            $categories->where('updated_at', '>=', $since);
        }

        return response()->json([
            'server_time' => now()->toIso8601String(),
            'shop' => new ShopResource($shop),
            'categories' => CategoryResource::collection($categories->orderBy('sort_order')->get()),
            'loose_items' => LooseItemResource::collection($looseItems->orderBy('sort_order')->get()),
            'products' => ProductResource::collection($products->orderBy('name')->get()),
            'customers' => CustomerResource::collection($customers->orderBy('name')->get()),
            'sales' => SaleResource::collection($sales->latest('sold_at')->limit(500)->get()),
            'expenses' => $expenses->latest('expense_date')->limit(500)->get(),
            'supplier_dues' => $supplierDues->orderBy('supplier')->get(),
        ]);
    }

    private function applyOperation(Shop $shop, string $type, ?string $clientId, array $payload): void
    {
        match ($type) {
            'product.upsert' => $shop->products()->updateOrCreate(
                ['client_id' => $clientId ?? ($payload['client_id'] ?? uniqid('p_', true))],
                [
                    'loose_item_id' => $payload['loose_item_id'] ?? null,
                    'name' => $payload['name'],
                    'barcode' => $payload['barcode'] ?? null,
                    'unit' => $payload['unit'] ?? 'pcs',
                    'buy_price' => $payload['buy_price'] ?? 0,
                    'sell_price' => $payload['sell_price'] ?? 0,
                    'stock_qty' => $payload['stock_qty'] ?? 0,
                    'low_stock_level' => $payload['low_stock_level'] ?? null,
                    'category' => $payload['category'] ?? null,
                    'image_path' => $payload['image_path'] ?? null,
                    'is_loose' => (bool) ($payload['is_loose'] ?? false),
                    'is_visible_online' => (bool) ($payload['is_visible_online'] ?? true),
                    'is_active' => (bool) ($payload['is_active'] ?? true),
                ]
            ),
            'customer.upsert' => $shop->customers()->updateOrCreate(
                ['client_id' => $clientId ?? ($payload['client_id'] ?? uniqid('c_', true))],
                [
                    'name' => $payload['name'],
                    'phone' => $payload['phone'] ?? '',
                    'balance' => $payload['balance'] ?? 0,
                    'credit_limit' => $payload['credit_limit'] ?? null,
                ]
            ),
            'sale.create' => $this->sales->record($shop, array_merge($payload, [
                'client_id' => $clientId ?? ($payload['client_id'] ?? null),
            ])),
            'expense.create' => $shop->expenses()->create([
                'client_id' => $clientId,
                'category' => $payload['category'] ?? 'other',
                'amount' => $payload['amount'],
                'expense_date' => ! empty($payload['expense_date']) ? Carbon::parse($payload['expense_date']) : now(),
                'note' => $payload['note'] ?? null,
            ]),
            default => null,
        };
    }
}
