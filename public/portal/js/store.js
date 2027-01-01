(() => {
  const params = new URLSearchParams(window.location.search);
  const ownerSlugParam = params.get('owner');
  const ownerShop = window.OwnerStore ? window.OwnerStore.getPublicShopBySlug(ownerSlugParam || '') : null;

  const savedRaw = localStorage.getItem('hamropasal_demo_shop');
  let savedShop = null;
  try { savedShop = savedRaw ? JSON.parse(savedRaw) : null; } catch (_) {}

  const useOwnerShop = Boolean(ownerShop && (ownerSlugParam || !params.get('shop')));
  const shopSlug = useOwnerShop ? ownerShop.slug : (savedShop?.slug || null);
  const storePaused = useOwnerShop ? Boolean(ownerShop.storePaused) : Boolean(savedShop?.storePaused);

  const shopName = params.get('shop') || (useOwnerShop ? ownerShop.name : savedShop?.name) || 'Hamro Demo Pasal';
  const shopPhone = params.get('phone') || (useOwnerShop ? ownerShop.phone : savedShop?.phone) || '9800000001';
  const shopAddress = params.get('address') || (useOwnerShop ? ownerShop.address : savedShop?.address) || 'Baneshwor, Kathmandu';
  const symbol = params.get('currency') || (useOwnerShop ? ownerShop.currencySymbol : savedShop?.currency) || '₹';

  const baseItems = window.HAMROPASAL_ITEMS || [];
  let items = baseItems;
  if (useOwnerShop) {
    items = (ownerShop.products || [])
      .filter((p) => p.isActive && p.isVisibleOnline)
      .sort((a, b) => (Number(b.stockQty) > 0 ? 1 : 0) - (Number(a.stockQty) > 0 ? 1 : 0))
      .map((p, idx) => ({
        id: idx + 1,
        productId: p.id,
        slug: p.slug || String(p.id),
        name: p.name,
        nameNe: p.nameNe || '',
        categorySlug: (p.category || 'General').toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        category: p.category || 'General',
        unit: p.unit || 'pcs',
        price: Number(p.sellPrice || 0),
        stock: Number(p.stockQty || 0),
        isLoose: Boolean(p.isLoose),
        image: p.imagePath || 'assets/app_icon.png',
        keywords: p.keywords || '',
      }));
  } else if (savedShop?.items?.length) {
    items = savedShop.items;
  }

  document.title = `${shopName} — Online Store`;
  document.getElementById('shop-name').textContent = shopName;
  document.getElementById('shop-avatar').textContent = shopName.slice(0, 2).toUpperCase();
  document.getElementById('shop-address').textContent = `📍 ${shopAddress}`;
  document.getElementById('shop-phone').textContent = `📞 ${shopPhone}`;

  if (storePaused) {
    const pill = document.querySelector('.pill-open');
    if (pill) {
      pill.textContent = '⏸ Store Temporarily Paused';
      pill.style.background = '#fee2e2';
      pill.style.color = '#b91c1c';
    }
  }

  const chipsEl = document.getElementById('category-chips');
  const gridEl = document.getElementById('product-grid');
  const searchEl = document.getElementById('store-search');
  const countEl = document.getElementById('visible-count');
  const cart = new Map();
  let activeCat = 'all';
  let activeMode = 'pickup';

  const fmt = (n) => `${symbol}${Number(n || 0).toFixed(2)}`;
  const fmtQty = (q) => Number.isInteger(q) ? String(q) : Number(q.toFixed(2)).toString();

  function renderChips() {
    const catMap = new Map();
    items.forEach((i) => {
      if (!catMap.has(i.categorySlug)) catMap.set(i.categorySlug, i.category || 'General');
    });
    const list = [{ slug: 'all', name: `All (${items.length})` }]
      .concat(Array.from(catMap.entries()).map(([slug, name]) => ({ slug, name })));
    chipsEl.innerHTML = list.map((c) =>
      `<button class="chip ${c.slug === activeCat ? 'active' : ''}" data-cat="${c.slug}">${c.name}</button>`
    ).join('');
  }

  function actionMarkup(item) {
    if (storePaused) {
      return `<button class="btn btn-sm btn-outline" style="width:100%;opacity:0.65;" disabled>Store Paused</button>`;
    }
    if (Number(item.stock ?? 1) <= 0) {
      return `<button class="btn btn-sm btn-outline" style="width:100%;opacity:0.65;" disabled>Out of Stock</button>`;
    }
    const entry = cart.get(item.id);
    if (!entry || entry.qty <= 0) {
      return `<button class="btn btn-sm" style="width:100%;" data-add="${item.id}">+ Add to cart</button>`;
    }
    return `<div class="stepper">
      <button data-dec="${item.id}">−</button>
      <span>${fmtQty(entry.qty)} ${item.unit}</span>
      <button data-inc="${item.id}">+</button>
    </div>`;
  }

  function renderGrid() {
    const q = (searchEl.value || '').trim().toLowerCase();
    const visible = items.filter((item) => {
      const matchCat = activeCat === 'all' || item.categorySlug === activeCat;
      const hay = `${item.name} ${item.nameNe || ''} ${item.category} ${item.keywords || ''}`.toLowerCase();
      return matchCat && (!q || hay.includes(q));
    });
    countEl.textContent = `${visible.length} item${visible.length === 1 ? '' : 's'}`;
    if (!visible.length) {
      gridEl.innerHTML = '<p style="color:var(--muted);padding:32px 0;">No matching products found.</p>';
      return;
    }
    gridEl.innerHTML = visible.map((item) => `
      <article class="p-card">
        <div class="p-media">
          <img src="${item.image}" alt="${item.name}" loading="lazy">
          <span class="p-badge">${item.isLoose ? 'Loose' : 'Packaged'}</span>
        </div>
        <div class="p-body">
          <div class="p-cat">${item.category}</div>
          <div class="p-title">${item.name}</div>
          ${item.nameNe ? `<div class="p-ne">${item.nameNe}</div>` : ''}
          <div class="p-price">${fmt(item.price)} <span>/ ${item.unit}</span></div>
          <div class="p-actions" data-slot="${item.id}">${actionMarkup(item)}</div>
        </div>
      </article>`).join('');
  }

  function updateCartUI() {
    let lines = 0; let total = 0;
    cart.forEach((v) => { lines += 1; total += v.qty * v.price; });
    document.getElementById('cart-count').textContent = lines ? `${lines} item${lines === 1 ? '' : 's'} in cart` : 'Cart is empty';
    document.getElementById('cart-total').textContent = fmt(total);
    document.getElementById('open-checkout').disabled = lines === 0;
    document.getElementById('modal-lines').innerHTML = Array.from(cart.values())
      .map((i) => `<div class="cart-line"><span>${i.name} × ${fmtQty(i.qty)} ${i.unit}</span><strong>${fmt(i.qty * i.price)}</strong></div>`)
      .join('');
    document.getElementById('modal-total').textContent = fmt(total);
  }

  function mutateQty(id, dir) {
    const item = items.find((i) => i.id === id);
    if (!item) return;
    const step = item.isLoose && item.unit === 'kg' ? 0.5 : 1;
    const current = cart.get(id)?.qty || 0;
    const next = Math.max(0, Number((current + dir * step).toFixed(3)));
    if (next <= 0) cart.delete(id);
    else cart.set(id, { ...item, qty: next });
    const slot = document.querySelector(`[data-slot="${id}"]`);
    if (slot) slot.innerHTML = actionMarkup(item);
    updateCartUI();
  }

  document.addEventListener('click', (e) => {
    const chip = e.target.closest('.chip');
    if (chip) { activeCat = chip.dataset.cat; renderChips(); renderGrid(); return; }
    const add = e.target.closest('[data-add]');
    if (add) return mutateQty(Number(add.dataset.add), 1);
    const inc = e.target.closest('[data-inc]');
    if (inc) return mutateQty(Number(inc.dataset.inc), 1);
    const dec = e.target.closest('[data-dec]');
    if (dec) return mutateQty(Number(dec.dataset.dec), -1);
    const mode = e.target.closest('[data-mode]');
    if (mode) {
      activeMode = mode.dataset.mode;
      document.querySelectorAll('[data-mode]').forEach((b) => b.classList.toggle('active', b === mode));
      document.getElementById('addr-group').classList.toggle('hidden', activeMode !== 'delivery');
    }
  });

  searchEl.addEventListener('input', renderGrid);
  const modal = document.getElementById('checkout-modal');
  document.getElementById('open-checkout').addEventListener('click', () => modal.classList.add('open'));
  document.getElementById('close-checkout').addEventListener('click', () => modal.classList.remove('open'));
  modal.addEventListener('click', (e) => { if (e.target === modal) modal.classList.remove('open'); });

  document.getElementById('order-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const cname = document.getElementById('c-name').value.trim();
    const cphone = document.getElementById('c-phone').value.trim();
    const caddr = document.getElementById('c-addr').value.trim();
    const cnote = document.getElementById('c-note').value.trim();
    let total = 0;
    const cartItems = Array.from(cart.values());
    const lines = cartItems.map((i) => {
      const lt = i.qty * i.price; total += lt;
      return `• ${i.name} × ${fmtQty(i.qty)} ${i.unit} = ${fmt(lt)}`;
    }).join('\n');

    let savedOrder = null;
    if (shopSlug && window.OwnerStore) {
      try {
        savedOrder = window.OwnerStore.createPublicOnlineOrder(shopSlug, {
          customerName: cname,
          phone: cphone,
          address: activeMode === 'delivery' ? caddr : '',
          mode: activeMode,
          note: cnote,
          total,
          items: cartItems.map((i) => ({
            productId: i.productId || null,
            name: i.name,
            qty: i.qty,
            unit: i.unit,
            price: i.price,
          })),
        });
      } catch (err) {
        alert(err.message);
        return;
      }
    }

    const msg = [
      savedOrder ? `🛍️ *New Order #${savedOrder.orderNumber} (${shopName})*` : `🛍️ *New Order (${shopName})*`,
      `Customer: ${cname}`,
      `Phone: ${cphone}`,
      `Mode: ${activeMode === 'pickup' ? 'Self-Pickup (at shop)' : 'Home Delivery'}`,
      caddr && activeMode === 'delivery' ? `Address: ${caddr}` : '',
      cnote ? `Note / Pickup Time: ${cnote}` : '',
      '', lines, '', `*Total: ${fmt(total)}*`,
    ].filter(Boolean).join('\n');
    const digits = shopPhone.replace(/\D+/g, '');
    window.open(`https://wa.me/${digits}?text=${encodeURIComponent(msg)}`, '_blank');
    cart.clear();
    renderGrid();
    updateCartUI();
    modal.classList.remove('open');
  });

  renderChips(); renderGrid(); updateCartUI();
})();
