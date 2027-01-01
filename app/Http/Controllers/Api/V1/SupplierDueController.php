<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Shop;
use App\Models\SupplierDue;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SupplierDueController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        /** @var Shop $shop */
        $shop = $request->attributes->get('shop');

        $dues = $shop->supplierDues()->orderByDesc('amount_owed')->get();

        return response()->json([
            'data' => $dues,
            'meta' => [
                'total_to_pay' => (float) $dues->sum('amount_owed'),
            ],
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        /** @var Shop $shop */
        $shop = $request->attributes->get('shop');

        $data = $request->validate([
            'supplier' => ['required', 'string', 'max:150'],
            'amount_owed' => ['required', 'numeric', 'min:0'],
            'note' => ['nullable', 'string', 'max:500'],
        ]);

        $due = $shop->supplierDues()->create($data);

        return response()->json(['data' => $due], 201);
    }

    public function pay(Request $request, SupplierDue $supplierDue): JsonResponse
    {
        /** @var Shop $shop */
        $shop = $request->attributes->get('shop');
        abort_if($supplierDue->shop_id !== $shop->id, 404);

        $data = $request->validate([
            'amount' => ['required', 'numeric', 'gt:0'],
        ]);

        $newAmount = max(0, round((float) $supplierDue->amount_owed - (float) $data['amount'], 2));
        $supplierDue->update(['amount_owed' => $newAmount]);

        return response()->json(['data' => $supplierDue->fresh()]);
    }
}
