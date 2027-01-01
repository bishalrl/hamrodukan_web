<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreSaleRequest;
use App\Http\Resources\SaleResource;
use App\Models\Sale;
use App\Models\Shop;
use App\Services\SaleService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Carbon;
use InvalidArgumentException;

class SaleController extends Controller
{
    public function __construct(private readonly SaleService $sales)
    {
    }

    public function index(Request $request): AnonymousResourceCollection
    {
        /** @var Shop $shop */
        $shop = $request->attributes->get('shop');

        $query = $shop->sales()->with(['items', 'customer'])->latest('sold_at');

        if ($status = $request->query('status')) {
            $query->where('status', $status);
        }

        if ($paymentType = $request->query('payment_type')) {
            $query->where('payment_type', $paymentType);
        }

        if ($from = $request->query('from')) {
            $query->where('sold_at', '>=', Carbon::parse($from)->startOfDay());
        }

        if ($to = $request->query('to')) {
            $query->where('sold_at', '<=', Carbon::parse($to)->endOfDay());
        }

        $perPage = min(max((int) $request->query('per_page', 50), 1), 200);

        return SaleResource::collection($query->paginate($perPage));
    }

    public function show(Request $request, Sale $sale): SaleResource
    {
        /** @var Shop $shop */
        $shop = $request->attributes->get('shop');
        abort_if($sale->shop_id !== $shop->id, 404);

        return new SaleResource($sale->load(['items', 'customer']));
    }

    public function store(StoreSaleRequest $request): JsonResponse
    {
        /** @var Shop $shop */
        $shop = $request->attributes->get('shop');

        try {
            $result = $this->sales->record($shop, $request->validated());
        } catch (InvalidArgumentException $e) {
            return response()->json(['message' => $e->getMessage()], 422);
        }

        return (new SaleResource($result['sale']))
            ->additional([
                'stock_low_products' => $result['stock_low_products'],
                'stock_low_note' => count($result['stock_low_products']) > 0
                    ? 'Stock was low for some items and was corrected to zero.'
                    : null,
            ])
            ->response()
            ->setStatusCode(201);
    }

    public function cancel(Request $request, Sale $sale): SaleResource
    {
        /** @var Shop $shop */
        $shop = $request->attributes->get('shop');
        abort_if($sale->shop_id !== $shop->id, 404);

        $cancelled = $this->sales->cancel($shop, $sale);

        return new SaleResource($cancelled);
    }
}
