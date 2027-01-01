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
            'note' => ['nullable', 'string', 'max:1000'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.product_id' => ['required', 'integer'],
            'items.*.qty' => ['required', 'numeric', 'gt:0'],
            'items.*.sell_price' => ['nullable', 'numeric', 'min:0'],
            'items.*.buy_price' => ['nullable', 'numeric', 'min:0'],
        ];
    }
}
