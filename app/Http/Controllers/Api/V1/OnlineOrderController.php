<?php

namespace App\Http\Controllers\Api\V1;

use App\Actions\Store\CreateOnlineOrderAction;
use App\Actions\Store\FulfillOnlineOrderAction;
use App\Http\Controllers\Controller;
use App\Http\Requests\StoreOnlineOrderRequest;
use App\Http\Resources\OnlineOrderResource;
use App\Models\OnlineOrder;
use App\Models\Shop;
use App\Services\Store\StorefrontService;
use App\Services\Store\WhatsAppMessageService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use InvalidArgumentException;

class OnlineOrderController extends Controller
{
    public function __construct(
        private readonly StorefrontService $storefront,
        private readonly WhatsAppMessageService $whatsapp,
        private readonly CreateOnlineOrderAction $createOrder,
        private readonly FulfillOnlineOrderAction $fulfillOrder,
    ) {
    }

    public function store(StoreOnlineOrderRequest $request, string $slug): JsonResponse
    {
        $shop = $this->storefront->findShopBySlug($slug);

        try {
            $order = $this->createOrder->execute($shop, $request->validated());
        } catch (InvalidArgumentException $e) {
            return response()->json(['message' => $e->getMessage()], 422);
        }

        return (new OnlineOrderResource($order))
            ->additional([
                'whatsapp_url' => $this->whatsapp->orderUrl($shop, $order),
                'whatsapp_message' => $this->whatsapp->orderMessage($shop, $order),
            ])
            ->response()
            ->setStatusCode(201);
    }

    public function index(Request $request): AnonymousResourceCollection
    {
        /** @var Shop $shop */
        $shop = $request->attributes->get('shop');

        $query = $shop->onlineOrders()->latest();
        if ($status = $request->query('status')) {
            $query->where('status', $status);
        }

        return OnlineOrderResource::collection($query->paginate(50));
    }

    public function updateStatus(Request $request, OnlineOrder $order): OnlineOrderResource
    {
        /** @var Shop $shop */
        $shop = $request->attributes->get('shop');
        abort_if($order->shop_id !== $shop->id, 404);

        $data = $request->validate([
            'status' => ['required', 'in:new,accepted,ready,delivered,cancelled'],
        ]);

        $order->update(['status' => $data['status']]);

        return new OnlineOrderResource($order);
    }

    public function fulfill(Request $request, OnlineOrder $order): JsonResponse
    {
        /** @var Shop $shop */
        $shop = $request->attributes->get('shop');
        abort_if($order->shop_id !== $shop->id, 404);

        $result = $this->fulfillOrder->execute(
            $shop,
            $order,
            (string) $request->input('payment_type', 'cash')
        );

        return response()->json([
            'order' => new OnlineOrderResource($result['order']),
            'sale_id' => $result['sale_id'],
            'bill_number' => $result['bill_number'],
            'stock_low_products' => $result['stock_low_products'],
        ]);
    }
}
