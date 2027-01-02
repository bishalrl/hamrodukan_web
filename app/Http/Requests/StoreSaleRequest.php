<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreSaleRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'client_id' => ['nullable', 'string', 'max:100'],
            'sold_at' => ['nullable', 'date'],
            'discount' => ['nullable', 'numeric', 'min:0'],
            'payment_type' => ['required', 'in:cash,online,udhaar'],
            'customer_id' => ['required_if:payment_type,udhaar', 'nullable', 'integer'],
            'buyer_name' => ['nullable', 'string', 'max:150'],
            'buyer_address' => ['nullable', 'string', 'max:255'],
            'buyer_pan' => ['nullable', 'string', 'max:30'],
            'note' => ['nullable', 'string', 'max:1000'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.product_id' => ['required', 'integer'],
            'items.*.qty' => ['required', 'numeric', 'gt:0'],
            'items.*.sell_price' => ['nullable', 'numeric', 'min:0'],
            'items.*.buy_price' => ['nullable', 'numeric', 'min:0'],
        ];
    }
}
