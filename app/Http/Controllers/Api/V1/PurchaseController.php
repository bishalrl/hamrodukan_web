<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\StorePurchaseRequest;
use App\Models\Purchase;
use App\Models\Shop;
use App\Models\StockMovement;
use App\Models\SupplierDue;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use InvalidArgumentException;

class PurchaseController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        /** @var Shop $shop */
        $shop = $request->attributes->get('shop');

        $purchases = $shop->purchases()
            ->with('items.product:id,name,unit')
            ->latest('purchased_at')
            ->paginate(50);

        return response()->json($purchases);
    }

    public function store(StorePurchaseRequest $request): JsonResponse
    {
        /** @var Shop $shop */
        $shop = $request->attributes->get('shop');
        $data = $request->validated();

        try {
            $purchase = DB::transaction(function () use ($shop, $data) {
                $total = 0.0;
                $prepared = [];

                foreach ($data['items'] as $row) {
                    $product = $shop->products()->lockForUpdate()->find($row['product_id']);
                    if (! $product) {
                        throw new InvalidArgumentException("Product #{$row['product_id']} not found in this shop.");
                    }

                    $qty = (float) $row['qty'];
                    $buyPrice = (float) $row['buy_price'];
                    $total += $qty * $buyPrice;

                    $prepared[] = compact('product', 'qty', 'buyPrice');
                }

                $total = round($total, 2);
                $amountPaid = min($total, max(0.0, (float) ($data['amount_paid'] ?? $total)));
                $purchasedAt = ! empty($data['purchased_at']) ? Carbon::parse($data['purchased_at']) : now();

                $purchase = Purchase::create([
                    'shop_id' => $shop->id,
                    'client_id' => $data['client_id'] ?? null,
                    'supplier' => trim($data['supplier']),
                    'purchased_at' => $purchasedAt,
                    'total' => $total,
                    'amount_paid' => $amountPaid,
                    'note' => $data['note'] ?? null,
                ]);

                $updateBuyPrices = (bool) ($data['update_buy_prices'] ?? true);

                foreach ($prepared as $line) {
                    $product = $line['product'];
                    $newQty = round((float) $product->stock_qty + $line['qty'], 3);

                    $updates = ['stock_qty' => $newQty];
                    if ($updateBuyPrices) {
                        $updates['buy_price'] = $line['buyPrice'];
                    }
                    $product->update($updates);

                    $purchase->items()->create([
                        'product_id' => $product->id,
                        'qty' => $line['qty'],
                        'buy_price' => $line['buyPrice'],
                    ]);

                    StockMovement::create([
                        'shop_id' => $shop->id,
                        'product_id' => $product->id,
                        'delta' => $line['qty'],
                        'resulting_qty' => $newQty,
                        'reason' => 'purchase',
                        'note' => 'From '.$purchase->supplier,
                    ]);
                }

                $unpaid = round($total - $amountPaid, 2);
                if ($unpaid > 0) {
                    $due = SupplierDue::firstOrCreate(
                        ['shop_id' => $shop->id, 'supplier' => $purchase->supplier],
                        ['amount_owed' => 0, 'note' => 'From purchases']
                    );
                    $due->increment('amount_owed', $unpaid);
                }

                return $purchase->load('items.product:id,name,unit');
            });
        } catch (InvalidArgumentException $e) {
            return response()->json(['message' => $e->getMessage()], 422);
        }

        return response()->json(['data' => $purchase], 201);
    }
}
