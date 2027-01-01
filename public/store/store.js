(() => {
  const cfg = window.STORE_CONFIG || {};
  const symbol = cfg.currencySymbol || '₹';
  const cart = new Map();
  let activeCategory = 'all';
  let activeMode = 'pickup';

  const cards = Array.from(document.querySelectorAll('.product-card'));
  const searchInput = document.getElementById('store-search');
  const countEl = document.getElementById('visible-count');
  const emptyEl = document.getElementById('empty-results');
  const modal = document.getElementById('checkout-modal');
  const formEl = document.getElementById('checkout-form');
  const successEl = document.getElementById('order-success');

  function fmt(num) {
    return symbol + Number(num || 0).toFixed(2);
  }

  function fmtQty(q) {
    return Number.isInteger(q) ? String(q) : Number(q.toFixed(2)).toString();
  }

  function applyFilters() {
    const q = (searchInput?.value || '').trim().toLowerCase();
    let shown = 0;
    cards.forEach((card) => {
      const cat = card.dataset.category || '';
      const name = card.dataset.name || '';
      const matchCat = activeCategory === 'all' || cat === activeCategory;
      const matchQ = !q || name.includes(q) || cat.toLowerCase().includes(q);
      const visible = matchCat && matchQ;
      card.classList.toggle('hidden', !visible);
      if (visible) shown += 1;
    });
    if (countEl) countEl.textContent = `${shown} item${shown === 1 ? '' : 's'}`;
    if (emptyEl) emptyEl.classList.toggle('hidden', shown > 0);
  }

  function renderCardAction(id) {
    const wrap = document.querySelector(`[data-action-for="${id}"]`);
    if (!wrap) return;
    const item = cart.get(id);
    if (!item || item.qty <= 0) {
      wrap.innerHTML = `<button type="button" class="btn-add" data-add="${id}">+ Add to cart</button>`;
      return;
    }
    wrap.innerHTML = `
      <div class="stepper">
        <button type="button" data-dec="${id}" aria-label="Decrease">−</button>
        <span>${fmtQty(item.qty)} ${item.unit}</span>
        <button type="button" data-inc="${id}" aria-label="Increase">+</button>
      </div>`;
  }

  function updateCartUI() {
    let lines = 0;
    let total = 0;
    cart.forEach((item) => {
      lines += 1;
      total += item.qty * item.price;
    });
    document.getElementById('cart-count').textContent =
      lines === 0 ? 'Your cart is empty' : `${lines} product${lines === 1 ? '' : 's'} selected`;
    document.getElementById('cart-total').textContent = fmt(total);
    document.getElementById('open-checkout').disabled = lines === 0;

    const listEl = document.getElementById('modal-cart-lines');
    if (listEl) {
      listEl.innerHTML = Array.from(cart.values())
        .map((i) => `<div class="cart-line"><span>${i.name} × ${fmtQty(i.qty)} ${i.unit}</span><strong>${fmt(i.qty * i.price)}</strong></div>`)
        .join('');
    }
    const modalTotal = document.getElementById('modal-cart-total');
    if (modalTotal) modalTotal.textContent = fmt(total);
  }

  function changeQty(id, delta) {
    const card = document.querySelector(`.product-card[data-id="${id}"]`);
    if (!card) return;
    const isLoose = card.dataset.loose === '1';
    const step = delta === 0 ? (isLoose ? 0.5 : 1) : delta * (isLoose ? 0.5 : 1);
    const maxStock = parseFloat(card.dataset.stock || '0');
    const existing = cart.get(id) || {
      id,
      name: card.dataset.title,
      price: parseFloat(card.dataset.price || '0'),
      unit: card.dataset.unit || 'pcs',
      qty: 0,
    };
    const nextQty = Math.min(maxStock, Math.max(0, Number((existing.qty + step).toFixed(3))));
    if (nextQty <= 0) cart.delete(id);
    else cart.set(id, { ...existing, qty: nextQty });
    renderCardAction(id);
    updateCartUI();
  }

  document.addEventListener('click', (e) => {
    const chip = e.target.closest('.chip');
    if (chip) {
      document.querySelectorAll('.chip').forEach((c) => c.classList.remove('active'));
      chip.classList.add('active');
      activeCategory = chip.dataset.cat || 'all';
      applyFilters();
      return;
    }
    const addBtn = e.target.closest('[data-add]');
    if (addBtn) return changeQty(Number(addBtn.dataset.add), 1);
    const incBtn = e.target.closest('[data-inc]');
    if (incBtn) return changeQty(Number(incBtn.dataset.inc), 1);
    const decBtn = e.target.closest('[data-dec]');
    if (decBtn) return changeQty(Number(decBtn.dataset.dec), -1);

    const modeBtn = e.target.closest('[data-mode]');
    if (modeBtn) {
      activeMode = modeBtn.dataset.mode;
      document.querySelectorAll('[data-mode]').forEach((b) => b.classList.toggle('active', b === modeBtn));
      document.getElementById('address-field').classList.toggle('hidden', activeMode !== 'delivery');
      document.getElementById('c-address').required = activeMode === 'delivery';
    }
  });

  searchInput?.addEventListener('input', applyFilters);
  document.getElementById('open-checkout')?.addEventListener('click', () => {
    formEl.classList.remove('hidden');
    successEl.classList.add('hidden');
    modal.classList.add('open');
  });
  document.getElementById('close-checkout')?.addEventListener('click', () => modal.classList.remove('open'));
  modal?.addEventListener('click', (e) => { if (e.target === modal) modal.classList.remove('open'); });

  formEl?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = document.getElementById('submit-order-btn');
    btn.disabled = true;
    btn.textContent = 'Placing order...';
    try {
      const res = await fetch(cfg.orderEndpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          customer_name: document.getElementById('c-name').value.trim(),
          phone: document.getElementById('c-phone').value.trim(),
          mode: activeMode,
          address: activeMode === 'delivery' ? document.getElementById('c-address').value.trim() : null,
          note: document.getElementById('c-note').value.trim() || null,
          items: Array.from(cart.values()).map((i) => ({ product_id: i.id, qty: i.qty })),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Could not place order.');

      document.getElementById('order-number-label').textContent = data.data?.order_number || '';
      const waLink = document.getElementById('wa-open-link');
      if (data.whatsapp_url) {
        waLink.href = data.whatsapp_url;
        waLink.classList.remove('hidden');
        window.open(data.whatsapp_url, '_blank');
      } else {
        waLink.classList.add('hidden');
      }
      formEl.classList.add('hidden');
      successEl.classList.remove('hidden');
      cart.clear();
      cards.forEach((c) => renderCardAction(Number(c.dataset.id)));
      updateCartUI();
    } catch (err) {
      alert(err.message);
    } finally {
      btn.disabled = false;
      btn.textContent = 'Confirm & Send on WhatsApp';
    }
  });

  applyFilters();
  updateCartUI();
})();
