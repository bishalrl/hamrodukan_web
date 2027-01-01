<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\ShopResource;
use App\Http\Resources\StorefrontProductResource;
use App\Models\Shop;
use App\Services\Store\StorefrontService;
use App\Services\Store\WhatsAppMessageService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class OnlineStoreController extends Controller
{
    public function __construct(
        private readonly StorefrontService $storefront,
        private readonly WhatsAppMessageService $whatsapp,
    ) {
    }

    /**
     * Public storefront payload for customers visiting /store/{slug}.
     * Never exposes buy_price or internal margins.
     */
    public function show(string $slug): JsonResponse
    {
        $shop = $this->storefront->findShopBySlug($slug);
        $products = $this->storefront->loadCatalog($shop);

        return response()->json([
            'shop' => [
                'name' => $shop->name,
                'slug' => $shop->slug,
                'address' => $shop->address,
                'phone' => $shop->phone,
                'logo_url' => $shop->logo_url,
                'currency_symbol' => $shop->currency_symbol ?: '₹',
                'store_paused' => (bool) $shop->store_paused,
                'store_url' => url('/store/'.$shop->slug),
            ],
            'categories' => $this->storefront->buildCategorySummary($products),
            'products' => StorefrontProductResource::collection($products),
        ]);
    }

    /**
     * Owner endpoint returning the shareable store link & WhatsApp broadcast payload.
     */
    public function shareLink(Request $request): JsonResponse
    {
        /** @var Shop $shop */
        $shop = $request->attributes->get('shop');

        return response()->json([
            'shop' => new ShopResource($shop),
            'store_url' => url('/store/'.$shop->slug),
            'whatsapp_message' => $this->whatsapp->storeShareMessage($shop),
            'whatsapp_share_url' => $this->whatsapp->storeShareUrl($shop),
        ]);
    }
}
