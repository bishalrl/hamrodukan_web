<?php

namespace App\Services\Store;

use App\Models\OnlineOrder;
use App\Models\Shop;

class WhatsAppMessageService
{
    public function storeShareMessage(Shop $shop): string
    {
        $url = url('/store/'.$shop->slug);
        $count = $shop->products()
            ->active()
            ->where('is_visible_online', true)
            ->where('stock_qty', '>', 0)
            ->count();

        return "🛒 *{$shop->name}*\n"
            .($shop->address ? "📍 {$shop->address}\n" : '')
            ."Browse {$count} available items with live prices & reserve for easy shop pickup:\n"
            ."{$url}\n\n"
            .'Tap items → Add to cart → Send order on WhatsApp!';
    }

    public function storeShareUrl(Shop $shop): string
    {
        return 'https://wa.me/?text='.rawurlencode($this->storeShareMessage($shop));
    }

    public function orderMessage(Shop $shop, OnlineOrder $order): string
    {
        $symbol = $shop->currency_symbol ?: '₹';
        $items = collect($order->items_json ?? [])->map(function (array $item) use ($symbol) {
            $qty = rtrim(rtrim(number_format((float) $item['qty'], 3, '.', ''), '0'), '.');
            $total = number_format((float) $item['line_total'], 2);

            return "• {$item['name']} × {$qty} {$item['unit']} = {$symbol}{$total}";
        })->implode("\n");

        $modeLabel = $order->mode === 'pickup' ? 'Self-Pickup (at shop)' : 'Home Delivery';
        $lines = [
            "🛍️ *New Order #{$order->order_number}*",
            "Store: {$shop->name}",
            "Customer: {$order->customer_name}",
            "Phone: {$order->phone}",
            "Mode: {$modeLabel}",
        ];

        if ($order->address) {
            $lines[] = "Address: {$order->address}";
        }
        if ($order->note) {
            $lines[] = "Note / Pickup Time: {$order->note}";
        }

        $lines[] = '';
        $lines[] = $items;
        $lines[] = '';
        $lines[] = "*Total: {$symbol}".number_format((float) $order->total, 2).'*';

        return implode("\n", $lines);
    }

    public function orderUrl(Shop $shop, OnlineOrder $order): ?string
    {
        $phone = preg_replace('/\D+/', '', (string) $shop->phone);
        if (! $phone) {
            return null;
        }

        return "https://wa.me/{$phone}?text=".rawurlencode($this->orderMessage($shop, $order));
    }
}
