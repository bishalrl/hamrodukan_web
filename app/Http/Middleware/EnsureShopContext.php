<?php

namespace App\Http\Middleware;

use App\Models\Shop;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureShopContext
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if (! $user) {
            return response()->json(['message' => 'Unauthenticated.'], 401);
        }

        $shopId = $request->header('X-Shop-Id') ?? $request->query('shop_id');
        $shop = $shopId
            ? $user->shops()->whereKey($shopId)->first()
            : $user->primaryShop;

        if (! $shop && $user->isAdmin() && $shopId) {
            $shop = Shop::find($shopId);
        }

        if (! $shop) {
            return response()->json([
                'message' => 'No shop profile found for this account.',
                'code' => 'SHOP_REQUIRED',
            ], 404);
        }

        $request->attributes->set('shop', $shop);

        return $next($request);
    }
}
