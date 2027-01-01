<div class="cart-bar">
    <div class="cart-bar-inner">
        <div class="cart-summary">
            <strong id="cart-count">Your cart is empty</strong>
            <span id="cart-total">{{ $shop->currency_symbol ?: '₹' }}0.00</span>
        </div>
        <button type="button" class="btn-checkout" id="open-checkout" disabled>
            Review &amp; Order →
        </button>
    </div>
</div>
