<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\ShopResource;
use App\Models\Shop;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

class ShopController extends Controller
{
    public function store(Request $request): JsonResponse
    {
        $user = $request->user();

        $data = $request->validate([
            'name' => ['required', 'string', 'max:150'],
            'owner_name' => ['nullable', 'string', 'max:120'],
            'phone' => ['nullable', 'string', 'max:30'],
            'address' => ['nullable', 'string', 'max:255'],
            'language_code' => ['nullable', 'string', 'in:en,hi,ne'],
            'currency_code' => ['nullable', 'string', 'max:10'],
            'currency_symbol' => ['nullable', 'string', 'max:8'],
            'pan_number' => ['nullable', 'string', 'max:50'],
            'vat_number' => ['nullable', 'string', 'max:50'],
            'bill_prefix' => ['nullable', 'string', 'max:20'],
            'next_bill_number' => ['nullable', 'integer', 'min:1'],
            'vat_percent' => ['nullable', 'numeric', 'min:0', 'max:100'],
        ]);

        $shop = Shop::create([
            'user_id' => $user->id,
            'name' => trim($data['name']),
            'owner_name' => trim((string) ($data['owner_name'] ?? $user->name)),
            'phone' => trim((string) ($data['phone'] ?? $user->phone ?? '')),
            'address' => trim((string) ($data['address'] ?? '')),
            'language_code' => $data['language_code'] ?? 'en',
            'currency_code' => $data['currency_code'] ?? 'NPR',
            'currency_symbol' => $data['currency_symbol'] ?? '₹',
            'pan_number' => trim((string) ($data['pan_number'] ?? '')),
            'vat_number' => trim((string) ($data['vat_number'] ?? '')),
            'bill_prefix' => trim((string) ($data['bill_prefix'] ?? 'INV')) ?: 'INV',
            'next_bill_number' => (int) ($data['next_bill_number'] ?? 1),
            'vat_percent' => (float) ($data['vat_percent'] ?? 0),
            'plan' => 'free',
            'onboarded' => true,
        ]);

        return (new ShopResource($shop))
            ->response()
            ->setStatusCode(201);
    }

    public function show(Request $request): ShopResource
    {
        /** @var Shop $shop */
        $shop = $request->attributes->get('shop');

        return new ShopResource($shop);
    }

    public function update(Request $request): ShopResource
    {
        /** @var Shop $shop */
        $shop = $request->attributes->get('shop');

        $data = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:150'],
            'owner_name' => ['nullable', 'string', 'max:120'],
            'phone' => ['nullable', 'string', 'max:30'],
            'address' => ['nullable', 'string', 'max:255'],
            'language_code' => ['nullable', 'string', 'in:en,hi,ne'],
            'currency_code' => ['nullable', 'string', 'max:10'],
            'currency_symbol' => ['nullable', 'string', 'max:8'],
            'store_paused' => ['nullable', 'boolean'],
            'pan_number' => ['nullable', 'string', 'max:50'],
            'vat_number' => ['nullable', 'string', 'max:50'],
            'bill_prefix' => ['nullable', 'string', 'max:20'],
            'next_bill_number' => ['nullable', 'integer', 'min:1'],
            'vat_percent' => ['nullable', 'numeric', 'min:0', 'max:100'],
            'logo' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:2048'],
        ]);
        unset($data['logo']);

        if ($request->hasFile('logo')) {
            if ($shop->logo_path && ! str_starts_with($shop->logo_path, 'http')) {
                Storage::disk('public')->delete($shop->logo_path);
            }
            $data['logo_path'] = $request->file('logo')->store('shops', 'public');
        }

        $shop->update($data);

        return new ShopResource($shop->fresh());
    }

    public function togglePause(Request $request): ShopResource
    {
        /** @var Shop $shop */
        $shop = $request->attributes->get('shop');
        $shop->update(['store_paused' => ! $shop->store_paused]);

        return new ShopResource($shop->fresh());
    }

    /**
     * PRD 6.1 data safety requirement: delete account and all shop data on request.
     */
    public function deleteAccount(Request $request): JsonResponse
    {
        $user = $request->user();

        DB::transaction(function () use ($user) {
            $user->tokens()->delete();
            $user->shops()->each(function (Shop $shop) {
                if ($shop->logo_path && ! str_starts_with($shop->logo_path, 'http')) {
                    Storage::disk('public')->delete($shop->logo_path);
                }
                $shop->delete();
            });
            $user->delete();
        });

        return response()->json(['message' => 'Account and all associated shop data deleted.']);
    }
}
