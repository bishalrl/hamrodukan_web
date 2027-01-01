<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Expense;
use App\Models\Shop;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;

class ExpenseController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        /** @var Shop $shop */
        $shop = $request->attributes->get('shop');

        $query = $shop->expenses()->latest('expense_date');

        if ($category = $request->query('category')) {
            $query->where('category', $category);
        }
        if ($from = $request->query('from')) {
            $query->where('expense_date', '>=', Carbon::parse($from)->startOfDay());
        }
        if ($to = $request->query('to')) {
            $query->where('expense_date', '<=', Carbon::parse($to)->endOfDay());
        }

        $total = (float) (clone $query)->sum('amount');

        return response()->json([
            'data' => $query->paginate(50)->items(),
            'meta' => [
                'total_expenses' => $total,
                'categories' => config('hamropasal.expense_categories'),
            ],
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        /** @var Shop $shop */
        $shop = $request->attributes->get('shop');

        $data = $request->validate([
            'client_id' => ['nullable', 'string', 'max:100'],
            'category' => ['required', 'string', 'max:50'],
            'amount' => ['required', 'numeric', 'gt:0'],
            'expense_date' => ['nullable', 'date'],
            'note' => ['nullable', 'string', 'max:500'],
        ]);

        $expense = $shop->expenses()->create([
            'client_id' => $data['client_id'] ?? null,
            'category' => $data['category'],
            'amount' => $data['amount'],
            'expense_date' => ! empty($data['expense_date']) ? Carbon::parse($data['expense_date']) : now(),
            'note' => $data['note'] ?? null,
        ]);

        return response()->json(['data' => $expense], 201);
    }

    public function destroy(Request $request, Expense $expense): JsonResponse
    {
        /** @var Shop $shop */
        $shop = $request->attributes->get('shop');
        abort_if($expense->shop_id !== $shop->id, 404);

        $expense->delete();

        return response()->json(['message' => 'Expense deleted.']);
    }
}
