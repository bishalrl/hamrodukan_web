<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreLooseItemRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'category_id' => ['nullable', 'exists:categories,id'],
            'name' => ['required', 'string', 'max:150'],
            'name_hi' => ['nullable', 'string', 'max:150'],
            'name_ne' => ['nullable', 'string', 'max:150'],
            'slug' => ['nullable', 'string', 'max:160', 'unique:loose_items,slug'],
            'description' => ['nullable', 'string', 'max:1000'],
            'default_unit' => ['required', 'string', 'max:20'],
            'available_units' => ['nullable', 'array'],
            'available_units.*' => ['string', 'max:20'],
            'suggested_buy_price' => ['nullable', 'numeric', 'min:0'],
            'suggested_sell_price' => ['nullable', 'numeric', 'min:0'],
            'image' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:4096'],
            'image_path' => ['nullable', 'string', 'max:500'],
            'search_keywords' => ['nullable', 'string', 'max:500'],
            'is_featured' => ['nullable', 'boolean'],
            'is_active' => ['nullable', 'boolean'],
            'sort_order' => ['nullable', 'integer', 'min:0'],
        ];
    }
}
