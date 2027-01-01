<?php

namespace App\Http\Controllers\Api\V1;

use App\Actions\Store\SyncShopInventoryAction;
use App\Http\Controllers\Controller;
use App\Http\Requests\StoreInventorySyncRequest;
use App\Models\Shop;
use Illuminate\Http\JsonResponse;

class StoreInventorySyncController extends Controller
{
    public function __construct(private readonly SyncShopInventoryAction $syncInventory)
    {
    }

    public function __invoke(StoreInventorySyncRequest $request): JsonResponse
    {
        /** @var Shop $shop */
        $shop = $request->attributes->get('shop');

        $result = $this->syncInventory->execute($shop, $request->validated('products'));

        return response()->json($result);
    }
}
