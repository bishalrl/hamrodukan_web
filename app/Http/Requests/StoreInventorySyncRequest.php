<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreInventorySyncRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'products' => ['required', 'array', 'min:1', 'max:500'],
            'products.*.client_id' => ['required', 'string', 'max:100'],
            'products.*.loose_item_id' => ['nullable', 'exists:loose_items,id'],
            'products.*.name' => ['required', 'string', 'max:150'],
            'products.*.barcode' => ['nullable', 'string', 'max:100'],
            'products.*.unit' => ['nullable', 'string', 'max:20'],
            'products.*.buy_price' => ['nullable', 'numeric', 'min:0'],
            'products.*.sell_price' => ['required', 'numeric', 'min:0'],
            'products.*.stock_qty' => ['required', 'numeric', 'min:0'],
            'products.*.low_stock_level' => ['nullable', 'numeric', 'min:0'],
            'products.*.category' => ['nullable', 'string', 'max:100'],
            'products.*.image_path' => ['nullable', 'string', 'max:500'],
            'products.*.is_loose' => ['nullable', 'boolean'],
            'products.*.is_visible_online' => ['nullable', 'boolean'],
            'products.*.is_active' => ['nullable', 'boolean'],
        ];
    }
}
