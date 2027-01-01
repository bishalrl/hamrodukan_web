<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\OnlineOrder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\View\View;

class OrderAdminController extends Controller
{
    public function index(Request $request): View
    {
        $query = OnlineOrder::with('shop')->latest();

        if ($status = $request->query('status')) {
            $query->where('status', $status);
        }

        $orders = $query->paginate(25)->withQueryString();

        return view('admin.orders.index', compact('orders'));
    }

    public function updateStatus(Request $request, OnlineOrder $order): RedirectResponse
    {
        $data = $request->validate([
            'status' => ['required', 'in:new,accepted,ready,delivered,cancelled'],
        ]);
        $order->update($data);

        return back()->with('success', "Order {$order->order_number} marked as {$data['status']}.");
    }
}
