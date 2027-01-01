<div class="modal" id="checkout-modal" role="dialog" aria-modal="true" aria-labelledby="checkout-title">
    <div class="modal-card">
        <div class="modal-head">
            <h3 id="checkout-title">Send Your Order</h3>
            <button type="button" class="close-btn" id="close-checkout" aria-label="Close">×</button>
        </div>

        <form id="checkout-form">
            <div class="cart-list">
                <div id="modal-cart-lines"></div>
                <div class="cart-line" style="font-size:15px; padding-top:8px;">
                    <strong>Total Payable at Shop</strong>
                    <strong id="modal-cart-total" style="color:var(--teal);">{{ $shop->currency_symbol ?: '₹' }}0.00</strong>
                </div>
            </div>

            <div class="mode-toggle">
                <button type="button" class="mode-btn active" data-mode="pickup">🏪 Self-Pickup</button>
                <button type="button" class="mode-btn" data-mode="delivery">🛵 Home Delivery</button>
            </div>

            <div class="field">
                <label for="c-name">Your Name *</label>
                <input id="c-name" type="text" required placeholder="e.g. Sita Sharma">
            </div>
            <div class="field">
                <label for="c-phone">Phone / WhatsApp Number *</label>
                <input id="c-phone" type="tel" required placeholder="e.g. 9800000000">
            </div>
            <div class="field hidden" id="address-field">
                <label for="c-address">Delivery Address *</label>
                <input id="c-address" type="text" placeholder="Street, landmark, area">
            </div>
            <div class="field">
                <label for="c-note">Pickup Time / Note (Optional)</label>
                <input id="c-note" type="text" placeholder="e.g. I will pick up at 5:30 PM">
            </div>

            <button type="submit" class="btn-wa" id="submit-order-btn">Confirm &amp; Send on WhatsApp</button>
        </form>

        <div class="success-box hidden" id="order-success">
            <h4>✅ Order Reserved!</h4>
            <p class="count-note">Order #<strong id="order-number-label"></strong></p>
            <p style="margin:12px 0; font-size:14px;">
                Your items are ready to send to <strong>{{ $shop->name }}</strong> on WhatsApp.
                Pay directly when you pick up at the shop.
            </p>
            <a id="wa-open-link" class="btn-wa" style="display:inline-block; text-decoration:none;" target="_blank" rel="noopener">
                Open WhatsApp Message
            </a>
        </div>
    </div>
</div>
