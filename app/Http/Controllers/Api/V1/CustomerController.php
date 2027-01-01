<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\CustomerResource;
use App\Models\Customer;
use App\Models\LedgerEntry;
use App\Models\Shop;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

class CustomerController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        /** @var Shop $shop */
        $shop = $request->attributes->get('shop');

        $query = $shop->customers()->orderByDesc('balance')->orderBy('name');

        if ($search = $request->query('q')) {
            $like = '%'.mb_strtolower(trim($search)).'%';
            $query->where(fn ($q) => $q->whereRaw('LOWER(name) LIKE ?', [$like])->orWhereRaw('LOWER(COALESCE(phone, \'\')) LIKE ?', [$like]));
        }

        return CustomerResource::collection($query->get())
            ->additional([
                'meta' => [
                    'total_to_collect' => (float) $shop->customers()->where('balance', '>', 0)->sum('balance'),
                ],
            ]);
    }

    public function show(Request $request, Customer $customer): CustomerResource
    {
        $this->assertOwnership($request, $customer);

        return new CustomerResource($customer->load('ledgerEntries'));
    }

    public function store(Request $request): JsonResponse
    {
        /** @var Shop $shop */
        $shop = $request->attributes->get('shop');

        $data = $request->validate([
            'client_id' => ['nullable', 'string', 'max:100'],
            'name' => ['required', 'string', 'max:120'],
            'phone' => ['nullable', 'string', 'max:30'],
            'credit_limit' => ['nullable', 'numeric', 'min:0'],
            'force' => ['nullable', 'boolean'],
        ]);

        // Per Product Brief section 9: warn on duplicate customer name unless forced.
        if (empty($data['force']) && empty($data['phone'])) {
            $duplicate = $shop->customers()->whereRaw('LOWER(name) = ?', [strtolower(trim($data['name']))])->exists();
            if ($duplicate) {
                return response()->json([
                    'message' => 'A customer with this name already exists. Add a phone number to distinguish or pass force=true.',
                    'code' => 'DUPLICATE_NAME',
                ], 409);
            }
        }

        unset($data['force']);
        $customer = $shop->customers()->create(array_merge($data, [
            'phone' => $data['phone'] ?? '',
            'balance' => 0,
        ]));

        return (new CustomerResource($customer))->response()->setStatusCode(201);
    }

    public function update(Request $request, Customer $customer): CustomerResource
    {
        $this->assertOwnership($request, $customer);

        $data = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:120'],
            'phone' => ['nullable', 'string', 'max:30'],
            'credit_limit' => ['nullable', 'numeric', 'min:0'],
        ]);

        $customer->update($data);

        return new CustomerResource($customer);
    }

    public function recordPayment(Request $request, Customer $customer): CustomerResource
    {
        $this->assertOwnership($request, $customer);
        /** @var Shop $shop */
        $shop = $request->attributes->get('shop');

        $data = $request->validate([
            'amount' => ['required', 'numeric', 'gt:0'],
            'entry_date' => ['nullable', 'date'],
            'note' => ['nullable', 'string', 'max:500'],
            'client_id' => ['nullable', 'string', 'max:100'],
        ]);

        DB::transaction(function () use ($shop, $customer, $data) {
            $locked = Customer::query()->lockForUpdate()->findOrFail($customer->id);
            $amount = (float) $data['amount'];

            LedgerEntry::create([
                'shop_id' => $shop->id,
                'customer_id' => $locked->id,
                'client_id' => $data['client_id'] ?? null,
                'type' => 'payment',
                'amount' => $amount,
                'entry_date' => ! empty($data['entry_date']) ? Carbon::parse($data['entry_date']) : now(),
                'note' => $data['note'] ?? 'Payment received',
            ]);

            $locked->update([
                'balance' => max(0, round((float) $locked->balance - $amount, 2)),
            ]);
        });

        return new CustomerResource($customer->fresh()->load('ledgerEntries'));
    }

    public function whatsappReminder(Request $request, Customer $customer): JsonResponse
    {
        $this->assertOwnership($request, $customer);
        /** @var Shop $shop */
        $shop = $request->attributes->get('shop');

        $amount = number_format((float) $customer->balance, 2);
        $lang = $request->query('lang', $shop->language_code ?? 'en');
        $symbol = $shop->currency_symbol ?: '₹';

        $message = match ($lang) {
            'hi' => "नमस्ते {$customer->name}, {$shop->name} में आपका {$symbol}{$amount} उधार बाकी है। कृपया सुविधा अनुसार भुगतान करें। धन्यवाद!",
            'ne' => "नमस्ते {$customer->name}, {$shop->name} मा तपाईंको {$symbol}{$amount} उधार बाँकी छ। कृपया समयमा भुक्तानी गरिदिनुहोला। धन्यवाद!",
            default => "Hello {$customer->name}, a friendly reminder that your balance at {$shop->name} is {$symbol}{$amount}. Thank you!",
        };

        $phone = preg_replace('/\D+/', '', $customer->phone);

        return response()->json([
            'message' => $message,
            'whatsapp_url' => $phone ? "https://wa.me/{$phone}?text=".rawurlencode($message) : null,
        ]);
    }

    private function assertOwnership(Request $request, Customer $customer): void
    {
        /** @var Shop $shop */
        $shop = $request->attributes->get('shop');
        abort_if($customer->shop_id !== $shop->id, 404);
    }
}
