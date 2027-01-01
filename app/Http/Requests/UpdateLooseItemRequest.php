<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateLooseItemRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $item = $this->route('loose_item') ?? $this->route('looseItem');
        $itemId = is_object($item) ? $item->id : $item;

        return [
            'category_id' => ['nullable', 'exists:categories,id'],
            'name' => ['sometimes', 'required', 'string', 'max:150'],
            'name_hi' => ['nullable', 'string', 'max:150'],
            'name_ne' => ['nullable', 'string', 'max:150'],
            'slug' => ['nullable', 'string', 'max:160', Rule::unique('loose_items', 'slug')->ignore($itemId)],
            'description' => ['nullable', 'string', 'max:1000'],
            'default_unit' => ['sometimes', 'required', 'string', 'max:20'],
            'available_units' => ['nullable', 'array'],
            'available_units.*' => ['string', 'max:20'],
            'suggested_buy_price' => ['nullable', 'numeric', 'min:0'],
            'suggested_sell_price' => ['nullable', 'numeric', 'min:0'],
            'image' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:4096'],
            'image_path' => ['nullable', 'string', 'max:500'],
            'remove_image' => ['nullable', 'boolean'],
            'search_keywords' => ['nullable', 'string', 'max:500'],
            'is_featured' => ['nullable', 'boolean'],
            'is_active' => ['nullable', 'boolean'],
            'sort_order' => ['nullable', 'integer', 'min:0'],
        ];
    }
}
