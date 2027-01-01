<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\SaleItem;
use App\Models\Shop;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

class DashboardController extends Controller
{
    public function summary(Request $request): JsonResponse
    {
        /** @var Shop $shop */
        $shop = $request->attributes->get('shop');

        [$from, $to] = $this->resolveRange(
            (string) $request->query('filter', 'today'),
            $request->query('from'),
            $request->query('to'),
        );

        $salesQuery = $shop->sales()
            ->where('status', 'done')
            ->whereBetween('sold_at', [$from, $to]);

        $salesTotal = (float) (clone $salesQuery)->sum('total');
        $grossProfit = (float) (clone $salesQuery)->sum('profit');
        $salesCount = (int) (clone $salesQuery)->count();

        $cashTotal = (float) (clone $salesQuery)->where('payment_type', 'cash')->sum('total');
        $onlineTotal = (float) (clone $salesQuery)->where('payment_type', 'online')->sum('total');
        $udhaarTotal = (float) (clone $salesQuery)->where('payment_type', 'udhaar')->sum('total');

        $expensesTotal = (float) $shop->expenses()
            ->whereBetween('expense_date', [$from, $to])
            ->sum('amount');

        $netProfit = round($grossProfit - $expensesTotal, 2);
        $toCollect = (float) $shop->customers()->where('balance', '>', 0)->sum('balance');
        $toPay = (float) $shop->supplierDues()->sum('amount_owed');
        $lowStockCount = (int) $shop->products()->lowStock()->count();
        $pendingOrdersCount = (int) $shop->onlineOrders()->whereIn('status', ['new', 'accepted', 'ready'])->count();

        $topSelling = SaleItem::query()
            ->select(
                'product_id',
                'product_name',
                'unit',
                DB::raw('SUM(qty) as total_qty'),
                DB::raw('SUM(sell_price * qty) as total_sales'),
                DB::raw('SUM((sell_price - buy_price) * qty) as total_profit')
            )
            ->whereHas('sale', fn ($q) => $q->where('shop_id', $shop->id)->where('status', 'done')->whereBetween('sold_at', [$from, $to]))
            ->groupBy('product_id', 'product_name', 'unit')
            ->orderByDesc('total_sales')
            ->limit(10)
            ->get();

        return response()->json([
            'filter' => $request->query('filter', 'today'),
            'range' => [
                'from' => $from->toIso8601String(),
                'to' => $to->toIso8601String(),
            ],
            'sales_total' => $salesTotal,
            'sales_count' => $salesCount,
            'gross_profit' => $grossProfit,
            'expenses_total' => $expensesTotal,
            'net_profit' => $netProfit,
            'payment_split' => [
                'cash' => $cashTotal,
                'online' => $onlineTotal,
                'udhaar' => $udhaarTotal,
            ],
            'to_collect' => $toCollect,
            'to_pay' => $toPay,
            'low_stock_count' => $lowStockCount,
            'pending_orders_count' => $pendingOrdersCount,
            'top_selling' => $topSelling,
        ]);
    }

    /**
     * @return array{0: Carbon, 1: Carbon}
     */
    private function resolveRange(string $filter, ?string $customFrom, ?string $customTo): array
    {
        return match ($filter) {
            'yesterday' => [now()->subDay()->startOfDay(), now()->subDay()->endOfDay()],
            'week' => [now()->startOfWeek(), now()->endOfWeek()],
            'month' => [now()->startOfMonth(), now()->endOfMonth()],
            'custom' => [
                $customFrom ? Carbon::parse($customFrom)->startOfDay() : now()->startOfDay(),
                $customTo ? Carbon::parse($customTo)->endOfDay() : now()->endOfDay(),
            ],
            default => [now()->startOfDay(), now()->endOfDay()],
        };
    }
}
