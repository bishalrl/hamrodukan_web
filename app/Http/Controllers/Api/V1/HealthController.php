<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Models\LooseItem;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;

class HealthController extends Controller
{
    public function __invoke(): JsonResponse
    {
        $dbOk = true;
        try {
            DB::connection()->getPdo();
        } catch (\Throwable) {
            $dbOk = false;
        }

        return response()->json([
            'status' => $dbOk ? 'ok' : 'degraded',
            'app' => config('app.name'),
            'version' => '1.0.0',
            'database' => $dbOk ? 'connected' : 'error',
            'loose_items_count' => $dbOk ? LooseItem::active()->count() : 0,
            'categories_count' => $dbOk ? Category::active()->count() : 0,
            'supported_languages' => config('hamropasal.supported_languages'),
            'server_time' => now()->toIso8601String(),
        ], $dbOk ? 200 : 503);
    }
}
