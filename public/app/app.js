/**
 * HamroDukan — Production Owner Web App Controller
 * 100% Real PostgreSQL Persistence via HdApi (/api/v1/*) + Inline Laravel Validation + Google Sign-In.
 */
(() => {
  const Api = window.HdApi;
  const Views = window.HdViews;
  const { esc, money, qty } = Views;

  const state = {
    booting: true,
    user: null,
    shops: [],
    activeShop: null,
    showWizard: false,
    authMode: window.HD_BOOT?.initialScreen || 'login',
    lastEmail: '',
    resetEmail: '',
    resetStep: false,
    section: 'overview',
    subTab: '',
    sidebarOpen: false,
    moreOpen: false,
    dashFilter: 'today',
    dashboard: null,
    products: [],
    sales: [],
    customers: [],
    selectedCustomerDetail: null,
    purchases: [],
    movements: [],
    expenses: [],
    dues: [],
    orders: [],
    looseCatalog: [],
    posQuery: '',
    posDiscount: 0,
    posNote: '',
    posBuyerName: '',
    posBuyerPan: '',
    posPayment: 'cash',
    posCustomerId: '',
    cart: [],
    prodQuery: '',
    wizTemplate: 'classic-kirana',
    storeTpl: '',
    submitting: false,
    formAlert: '',
    formSuccess: '',
    formErrors: {},
    billFormat: 'a4',
  };

  function toast(msg, kind = 'ok') {
    const wrap = document.getElementById('hd-toasts');
    const el = document.createElement('div');
    el.className = `hd-toast ${kind === 'err' ? 'err' : kind === 'warn' ? 'warn' : ''}`;
    el.textContent = msg;
    wrap.appendChild(el);
    setTimeout(() => el.remove(), 3800);
  }

  function openModal(title, html, { wide = false } = {}) {
    document.getElementById('hd-modal-title').textContent = title;
    document.getElementById('hd-modal-body').innerHTML = html;
    document.getElementById('hd-modal-card').classList.toggle('wide', wide);
    document.getElementById('hd-modal-root').classList.add('open');
  }

  function closeModal() {
    document.getElementById('hd-modal-root').classList.remove('open');
    document.getElementById('hd-modal-body').innerHTML = '';
  }

  function clearFormFeedback() {
    state.formAlert = '';
    state.formSuccess = '';
    state.formErrors = {};
  }

  function handleError(err, inline = false) {
    if (err instanceof Api.ApiError && err.status === 401) {
      state.user = null;
      state.shops = [];
      state.activeShop = null;
      render();
      toast('Session expired. Please sign in again.', 'warn');
      return;
    }
    if (inline) {
      state.formAlert = err.message || 'Please check the highlighted fields.';
      state.formErrors = err.errors || {};
      render();
    } else {
      const firstFieldErr = err.errors ? Object.values(err.errors).flat()[0] : null;
      toast(firstFieldErr || err.message || 'Something went wrong', 'err');
    }
  }

  function render() {
    const root = document.getElementById('hd-root');
    if (state.booting) return;

    if (!state.user) {
      root.innerHTML = Views.renderAuth(state);
      initGoogleButton();
      return;
    }

    if (!state.activeShop || state.showWizard) {
      root.innerHTML = Views.renderWizard(state);
      return;
    }

    root.innerHTML = Views.renderShell(state);
  }

  // ==================== BOOT & REAL DATA HYDRATION ====================
  async function boot() {
    if (!Api.getToken()) {
      state.booting = false;
      render();
      return;
    }
    try {
      const me = await Api.me();
      state.user = me.user;
      state.shops = me.shops || [];
      const savedId = Api.getActiveShopId();
      state.activeShop = state.shops.find((s) => String(s.id) === String(savedId)) || state.shops[0] || null;
      if (state.activeShop) {
        Api.setActiveShopId(state.activeShop.id);
        await loadShopData();
      }
    } catch (_) {
      Api.setToken(null);
    } finally {
      state.booting = false;
      render();
    }
  }

  async function loadShopData() {
    if (!state.activeShop) return;
    const [dashRes, prodRes, salesRes, custRes, ordRes, expRes, dueRes, purRes, mvRes] = await Promise.allSettled([
      Api.dashboard(state.dashFilter),
      Api.products({ per_page: 250 }),
      Api.sales({ per_page: 100 }),
      Api.customers(),
      Api.orders(),
      Api.expenses(),
      Api.supplierDues(),
      Api.purchases(),
      Api.stockMovements(),
    ]);

    if (dashRes.status === 'fulfilled') state.dashboard = dashRes.value;
    if (prodRes.status === 'fulfilled') state.products = prodRes.value.data || [];
    if (salesRes.status === 'fulfilled') state.sales = salesRes.value.data || [];
    if (custRes.status === 'fulfilled') state.customers = custRes.value.data || [];
    if (ordRes.status === 'fulfilled') state.orders = ordRes.value.data || [];
    if (expRes.status === 'fulfilled') state.expenses = expRes.value.data || expRes.value || [];
    if (dueRes.status === 'fulfilled') state.dues = dueRes.value.data || dueRes.value || [];
    if (purRes.status === 'fulfilled') state.purchases = purRes.value.data || [];
    if (mvRes.status === 'fulfilled') state.movements = mvRes.value.data || [];
  }

  // ==================== GOOGLE SIGN-IN ====================
  function initGoogleButton() {
    const clientId = window.HD_BOOT?.googleClientId;
    const mount = document.getElementById('hd-gis-btn');
    const fallback = document.getElementById('btn-google-signin');
    if (!clientId || !mount) return;

    const mountBtn = () => {
      if (!window.google?.accounts?.id) return;
      window.google.accounts.id.initialize({
        client_id: clientId,
        callback: async (response) => {
          try {
            state.submitting = true;
            clearFormFeedback();
            render();
            const res = await Api.googleLogin({ id_token: response.credential, device_name: 'hamrodukan-web' });
            await completeAuth(res);
          } catch (err) {
            state.submitting = false;
            handleError(err, true);
          }
        },
      });
      mount.innerHTML = '';
      window.google.accounts.id.renderButton(mount, { theme: 'outline', size: 'large', width: 368, text: 'continue_with' });
      if (fallback) fallback.style.display = 'none';
    };

    if (window.google?.accounts?.id) {
      mountBtn();
    } else if (!document.getElementById('hd-gis-sdk')) {
      const s = document.createElement('script');
      s.id = 'hd-gis-sdk';
      s.src = 'https://accounts.google.com/gsi/client';
      s.async = true;
      s.defer = true;
      s.onload = mountBtn;
      document.head.appendChild(s);
    }
  }

  async function completeAuth(res) {
    Api.setToken(res.token);
    state.user = res.user;
    state.shops = res.shops || (res.shop ? [res.shop] : []);
    state.activeShop = res.shop || state.shops[0] || null;
    state.showWizard = !state.activeShop;
    state.submitting = false;
    clearFormFeedback();
    if (state.activeShop) {
      Api.setActiveShopId(state.activeShop.id);
      await loadShopData();
    }
    toast(`Welcome, ${state.user.name}!`);
    render();
  }

  function openDemoGoogleModal() {
    openModal('Continue with Google', `
      <p style="font-size:13px;color:var(--muted);margin-bottom:14px;">
        Sign in with your Google email to create your real PostgreSQL account &amp; live Pasal website.
      </p>
      <form id="form-demo-google">
        <div class="field"><label>Full Name *</label><input name="name" required placeholder="e.g. Bishal Aryal"></div>
        <div class="field"><label>Gmail Address *</label><input name="email" type="email" required placeholder="you@gmail.com"></div>
        <button type="submit" class="btn btn-lg" style="width:100%;">Continue with Google →</button>
      </form>
    `);
  }

  // ==================== MODALS ====================
  function openBillModal(sale) {
    const shop = state.activeShop;
    const renderBody = () => {
      const bodyHtml = state.billFormat === 'a4'
        ? Views.renderNepalA4Invoice(sale, shop)
        : `<div id="hd-print-target" class="thermal-paper ${state.billFormat}">${esc(Views.buildThermalText(sale, shop))}</div>`;
      const waText = Views.buildThermalText(sale, shop);
      openModal(`Bill ${sale.bill_number}`, `
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:14px;flex-wrap:wrap;">
          <div class="subtabs" style="margin-bottom:0;">
            <button type="button" class="subtab ${state.billFormat === 'a4' ? 'active' : ''}" data-bill-fmt="a4">A4 Nepal Invoice</button>
            <button type="button" class="subtab ${state.billFormat === 'mm58' ? 'active' : ''}" data-bill-fmt="mm58">58mm Thermal</button>
            <button type="button" class="subtab ${state.billFormat === 'mm80' ? 'active' : ''}" data-bill-fmt="mm80">80mm Thermal</button>
          </div>
          <div style="display:flex;gap:8px;">
            <button type="button" class="btn btn-sm" onclick="window.print()">Print / Save PDF</button>
            <a class="btn btn-sm btn-wa" target="_blank" href="https://wa.me/?text=${encodeURIComponent(waText)}">WhatsApp</a>
          </div>
        </div>
        ${bodyHtml}
      `, { wide: true });
      window.__activeModalSale = sale;
    };
    renderBody();
  }

  function openProductModal(product = null) {
    const shop = state.activeShop;
    const units = ['pcs', 'kg', 'g', 'litre', 'ml', 'dozen', 'tray', 'packet', 'bundle'];
    openModal(product ? `Edit — ${product.name}` : 'Add New Product', `
      <form id="form-product">
        <input type="hidden" name="id" value="${esc(product?.id || '')}">
        <div class="form-grid">
          <div class="field"><label>Product Name *</label><input name="name" required value="${esc(product?.name || '')}" placeholder="e.g. Basmati Rice / Wai Wai"></div>
          <div class="field"><label>Category</label><input name="category" value="${esc(product?.category || 'General')}" placeholder="e.g. Rice & Grains"></div>
          <div class="field"><label>Buying Price (${esc(shop.currency_symbol)}) *</label><input name="buy_price" id="mp-buy" type="number" step="0.01" min="0" required value="${esc(product?.buy_price ?? '')}"></div>
          <div class="field"><label>Selling Price (${esc(shop.currency_symbol)}) *</label><input name="sell_price" id="mp-sell" type="number" step="0.01" min="0" required value="${esc(product?.sell_price ?? '')}"></div>
          <div class="field"><label>Stock Quantity *</label><input name="stock_qty" type="number" step="0.001" min="0" required value="${esc(product?.stock_qty ?? 10)}"></div>
          <div class="field">
            <label>Unit</label>
            <select name="unit">${units.map((u) => `<option value="${u}" ${(product?.unit || 'pcs') === u ? 'selected' : ''}>${u}</option>`).join('')}</select>
          </div>
          <div class="field"><label>Low-Stock Alert Level</label><input name="low_stock_level" type="number" step="0.001" min="0" value="${esc(product?.low_stock_level ?? 5)}"></div>
          <div class="field">
            <label>Barcode (optional)</label>
            <div style="display:flex;gap:6px;">
              <input name="barcode" id="mp-barcode" value="${esc(product?.barcode || '')}">
              <button type="button" class="btn btn-sm btn-outline" id="btn-mp-gen">Generate</button>
            </div>
          </div>
        </div>
        <div id="mp-loss-note" class="form-alert" style="display:none;">Selling price is below buying price — this item sells at a loss.</div>
        <div class="field"><label>Product Photo (PNG/JPG, optional)</label><input name="image" type="file" accept="image/*"></div>
        <div style="display:flex;gap:18px;margin-bottom:16px;flex-wrap:wrap;">
          <label style="display:flex;gap:6px;align-items:center;font-size:13px;font-weight:600;cursor:pointer;">
            <input type="checkbox" name="is_loose" ${product?.is_loose ? 'checked' : ''}> Loose / weighted item
          </label>
          <label style="display:flex;gap:6px;align-items:center;font-size:13px;font-weight:600;cursor:pointer;">
            <input type="checkbox" name="is_visible_online" ${product ? (product.is_visible_online ? 'checked' : '') : 'checked'}> Show on live shop website
          </label>
        </div>
        <button type="submit" class="btn btn-lg btn-accent" style="width:100%;">${product ? 'Save Changes' : 'Add Product'}</button>
      </form>
    `, { wide: true });

    const checkLoss = () => {
      const b = parseFloat(document.getElementById('mp-buy').value || '0');
      const s = parseFloat(document.getElementById('mp-sell').value || '0');
      document.getElementById('mp-loss-note').style.display = (b > 0 && s > 0 && s < b) ? 'block' : 'none';
    };
    document.getElementById('mp-buy').addEventListener('input', checkLoss);
    document.getElementById('mp-sell').addEventListener('input', checkLoss);
    document.getElementById('btn-mp-gen').addEventListener('click', () => {
      document.getElementById('mp-barcode').value = `HD${Date.now().toString().slice(-8)}`;
    });
  }

  async function openLooseModal() {
    openModal('Import from 40-Item Nepali Loose Catalog', `<div style="padding:24px;text-align:center;"><div class="hd-spinner" style="margin:0 auto;"></div></div>`, { wide: true });
    try {
      const res = await Api.looseItems();
      state.looseCatalog = res.data || [];
      const items = state.looseCatalog;
      document.getElementById('hd-modal-body').innerHTML = `
        <div class="field"><input type="search" id="loose-q" placeholder="Search egg, anda, dal, chamal, pitho, oil, nun…"></div>
        <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:10px;max-height:56vh;overflow-y:auto;">
          ${items.map((it) => `
            <div class="card" data-loose-item="${esc(`${it.name} ${it.name_ne || ''} ${it.search_keywords || ''}`.toLowerCase())}" style="padding:12px;">
              ${it.image_url ? `<img src="${esc(it.image_url)}" alt="${esc(it.name)}" style="width:100%;height:72px;object-fit:contain;margin-bottom:8px;">` : ''}
              <strong style="font-size:13px;display:block;">${esc(it.name)}</strong>
              <span style="font-size:11.5px;color:var(--muted);display:block;margin-bottom:8px;">${esc(it.name_ne || '')} · ${esc(it.default_unit)}</span>
              <button type="button" class="btn btn-sm btn-outline" style="width:100%;" data-import-loose="${it.id}">+ Import (Rs. ${it.suggested_sell_price})</button>
            </div>
          `).join('')}
        </div>
      `;
      document.getElementById('loose-q').addEventListener('input', (e) => {
        const q = e.target.value.trim().toLowerCase();
        document.querySelectorAll('[data-loose-item]').forEach((el) => {
          el.style.display = (!q || el.dataset.looseItem.includes(q)) ? '' : 'none';
        });
      });
    } catch (err) {
      closeModal();
      handleError(err);
    }
  }

  function openBarcodeModal(product) {
    const code = product.barcode || `HD${String(product.id).padStart(6, '0')}`;
    openModal(`Barcode Label — ${product.name}`, `
      <div id="hd-print-target" style="text-align:center;border:1px dashed var(--border-strong);border-radius:10px;padding:18px;margin-bottom:14px;">
        <strong>${esc(state.activeShop.name)}</strong>
        <div style="font-size:13.5px;margin:4px 0 8px;">${esc(product.name)} · <strong>${money(state.activeShop, product.sell_price)} / ${esc(product.unit)}</strong></div>
        ${Views.renderBarcodeSvg(code)}
      </div>
      <div style="display:flex;justify-content:flex-end;gap:8px;">
        <button type="button" class="btn btn-outline" data-copy="${esc(code)}">Copy Code</button>
        <button type="button" class="btn" onclick="window.print()">Print Label</button>
      </div>
    `);
  }

  function openPurchaseModal() {
    const prods = (state.products || []).filter((p) => p.is_active);
    if (!prods.length) return toast('Add at least one product first.', 'warn');
    openModal('Record Wholesaler Purchase', `
      <form id="form-purchase">
        <div class="form-grid">
          <div class="field"><label>Supplier / Wholesaler *</label><input name="supplier" required placeholder="e.g. Kalimati Wholesale"></div>
          <div class="field"><label>Amount Paid Now</label><input name="amount_paid" type="number" step="0.01" min="0" value="0"></div>
        </div>
        <div class="field"><label>Product *</label>
          <select name="product_id">${prods.map((p) => `<option value="${p.id}">${esc(p.name)} (Stock: ${qty(p.stock_qty)} ${esc(p.unit)})</option>`).join('')}</select>
        </div>
        <div class="form-grid">
          <div class="field"><label>Quantity Bought *</label><input name="qty" type="number" step="0.001" min="0.001" required value="10"></div>
          <div class="field"><label>Buy Price / Unit *</label><input name="buy_price" type="number" step="0.01" min="0" required value="${esc(prods[0].buy_price)}"></div>
        </div>
        <div class="field"><label>Note</label><input name="note" placeholder="Invoice / delivery note"></div>
        <button type="submit" class="btn btn-accent" style="width:100%;">Save Purchase &amp; Update Stock</button>
      </form>
    `);
  }

  function openAdjustModal(prodId = null) {
    const prods = (state.products || []).filter((p) => p.is_active);
    if (!prods.length) return toast('No products available.', 'warn');
    openModal('Manual Stock Correction', `
      <form id="form-adjust">
        <div class="field"><label>Product</label>
          <select name="product_id">${prods.map((p) => `<option value="${p.id}" ${String(p.id) === String(prodId) ? 'selected' : ''}>${esc(p.name)} (${qty(p.stock_qty)} ${esc(p.unit)})</option>`).join('')}</select>
        </div>
        <div class="form-grid">
          <div class="field"><label>Change (+ add / − remove) *</label><input name="delta" type="number" step="0.001" required placeholder="e.g. -2 or +5"></div>
          <div class="field"><label>Reason</label>
            <select name="reason">
              <option value="count_mismatch">Count Mismatch</option>
              <option value="damage">Damaged</option>
              <option value="expiry">Expired</option>
              <option value="return">Return</option>
            </select>
          </div>
        </div>
        <div class="field"><label>Note</label><input name="note" placeholder="Optional note"></div>
        <button type="submit" class="btn" style="width:100%;">Apply Correction</button>
      </form>
    `);
  }

  function openCustomerModal() {
    openModal('Add Udhaar Customer', `
      <form id="form-customer">
        <div class="field"><label>Customer Name *</label><input name="name" required placeholder="e.g. Hari Prasad"></div>
        <div class="form-grid">
          <div class="field"><label>Phone / WhatsApp</label><input name="phone" type="tel" placeholder="98XXXXXXXX"></div>
          <div class="field"><label>Credit Limit (optional)</label><input name="credit_limit" type="number" step="1" min="0" placeholder="No limit"></div>
        </div>
        <button type="submit" class="btn btn-accent" style="width:100%;">Save Customer</button>
      </form>
    `);
  }

  function openPayCustomerModal(c) {
    openModal(`Receive Udhaar — ${c.name}`, `
      <p style="margin-bottom:12px;">Outstanding: <strong style="color:var(--accent-hover);">${money(state.activeShop, c.balance)}</strong></p>
      <form id="form-pay-customer">
        <input type="hidden" name="customer_id" value="${c.id}">
        <div class="field"><label>Amount Received *</label><input name="amount" type="number" step="0.01" min="0.01" required value="${c.balance || ''}"></div>
        <div class="field"><label>Note</label><input name="note" placeholder="Cash / eSewa / Khalti / Fonepay"></div>
        <button type="submit" class="btn" style="width:100%;">Record Payment</button>
      </form>
    `);
  }

  function openExpenseModal() {
    openModal('Add Shop Expense', `
      <form id="form-expense">
        <div class="form-grid">
          <div class="field"><label>Category</label>
            <select name="category">
              <option value="rent">Rent</option><option value="electricity">Electricity</option>
              <option value="salary">Salary</option><option value="transport">Transport</option>
              <option value="maintenance">Maintenance</option><option value="other">Other</option>
            </select>
          </div>
          <div class="field"><label>Amount *</label><input name="amount" type="number" step="0.01" min="0.01" required></div>
        </div>
        <div class="field"><label>Date</label><input name="expense_date" type="date" value="${new Date().toISOString().slice(0, 10)}"></div>
        <div class="field"><label>Note</label><input name="note" placeholder="Optional description"></div>
        <button type="submit" class="btn btn-accent" style="width:100%;">Save Expense</button>
      </form>
    `);
  }

  function openDueModal() {
    openModal('Add Supplier Due', `
      <form id="form-due">
        <div class="field"><label>Supplier Name *</label><input name="supplier" required></div>
        <div class="field"><label>Amount Owed *</label><input name="amount_owed" type="number" step="0.01" min="0.01" required></div>
        <div class="field"><label>Note</label><input name="note"></div>
        <button type="submit" class="btn" style="width:100%;">Save Due</button>
      </form>
    `);
  }

  // ==================== CART HELPERS ====================
  function addToCart(productId) {
    const p = state.products.find((x) => String(x.id) === String(productId));
    if (!p) return;
    const step = p.is_loose && p.unit === 'kg' ? 0.5 : 1;
    const line = state.cart.find((c) => String(c.product_id) === String(p.id));
    if (line) line.qty = Math.round((line.qty + step) * 1000) / 1000;
    else state.cart.push({ product_id: p.id, name: p.name, unit: p.unit, sell_price: p.sell_price, is_loose: p.is_loose, qty: step });
    render();
  }

  // ==================== GLOBAL EVENTS ====================
  document.getElementById('hd-modal-close').addEventListener('click', closeModal);
  document.getElementById('hd-modal-root').addEventListener('click', (e) => {
    if (e.target.id === 'hd-modal-root') closeModal();
  });

  document.addEventListener('click', async (e) => {
    const authMode = e.target.closest('[data-auth-mode]');
    if (authMode) {
      e.preventDefault();
      state.authMode = authMode.dataset.authMode;
      clearFormFeedback();
      render();
      return;
    }

    if (e.target.closest('#btn-google-signin')) {
      openDemoGoogleModal();
      return;
    }

    if (e.target.closest('#btn-logout')) {
      try { await Api.logout(); } catch (_) {}
      Api.setToken(null);
      Api.setActiveShopId(null);
      state.user = null;
      state.shops = [];
      state.activeShop = null;
      state.showWizard = false;
      state.cart = [];
      clearFormFeedback();
      render();
      return;
    }

    if (e.target.closest('#btn-menu')) {
      state.sidebarOpen = !state.sidebarOpen;
      render();
      return;
    }

    const pickTpl = e.target.closest('[data-pick-tpl]');
    if (pickTpl) { state.wizTemplate = pickTpl.dataset.pickTpl; render(); return; }

    const storeTpl = e.target.closest('[data-store-tpl]');
    if (storeTpl) { state.storeTpl = storeTpl.dataset.storeTpl; render(); return; }

    const billFmt = e.target.closest('[data-bill-fmt]');
    if (billFmt && window.__activeModalSale) {
      state.billFormat = billFmt.dataset.billFmt;
      openBillModal(window.__activeModalSale);
      return;
    }

    const copyBtn = e.target.closest('[data-copy]');
    if (copyBtn) {
      try { await navigator.clipboard.writeText(copyBtn.dataset.copy); toast('Copied to clipboard'); } catch (_) {}
      return;
    }

    const secBtn = e.target.closest('[data-section]');
    if (secBtn) {
      state.section = secBtn.dataset.section;
      state.subTab = '';
      state.sidebarOpen = false;
      state.moreOpen = false;
      clearFormFeedback();
      render();
      return;
    }

    const goBtn = e.target.closest('[data-go]');
    if (goBtn) {
      const [sec, sub] = goBtn.dataset.go.split(':');
      state.section = sec;
      state.subTab = sub || '';
      state.sidebarOpen = false;
      state.moreOpen = false;
      clearFormFeedback();
      render();
      return;
    }

    const subBtn = e.target.closest('[data-subtab]');
    if (subBtn) { state.subTab = subBtn.dataset.subtab; clearFormFeedback(); render(); return; }

    const dfBtn = e.target.closest('[data-dash-filter]');
    if (dfBtn) {
      state.dashFilter = dfBtn.dataset.dashFilter;
      try { state.dashboard = await Api.dashboard(state.dashFilter); } catch (err) { handleError(err); }
      render();
      return;
    }

    const posAdd = e.target.closest('[data-pos-add]');
    if (posAdd) { addToCart(posAdd.dataset.posAdd); return; }

    const posPay = e.target.closest('[data-pos-pay]');
    if (posPay) { state.posPayment = posPay.dataset.posPay; render(); return; }

    const inc = e.target.closest('[data-cart-inc]');
    if (inc) {
      const l = state.cart.find((x) => String(x.product_id) === inc.dataset.cartInc);
      if (l) l.qty = Math.round((l.qty + (l.is_loose ? 0.5 : 1)) * 1000) / 1000;
      render();
      return;
    }
    const dec = e.target.closest('[data-cart-dec]');
    if (dec) {
      const idx = state.cart.findIndex((x) => String(x.product_id) === dec.dataset.cartDec);
      if (idx >= 0) {
        const next = Math.round((state.cart[idx].qty - (state.cart[idx].is_loose ? 0.5 : 1)) * 1000) / 1000;
        if (next <= 0) state.cart.splice(idx, 1);
        else state.cart[idx].qty = next;
      }
      render();
      return;
    }

    if (e.target.id === 'btn-submit-sale') {
      if (state.posPayment === 'udhaar' && !state.posCustomerId) {
        return toast('Select or add a customer for Udhaar billing.', 'warn');
      }
      state.submitting = true;
      render();
      try {
        const res = await Api.createSale({
          payment_type: state.posPayment,
          customer_id: state.posPayment === 'udhaar' ? Number(state.posCustomerId) : null,
          buyer_name: state.posBuyerName || null,
          buyer_pan: state.posBuyerPan || null,
          discount: Number(state.posDiscount || 0),
          note: state.posNote || null,
          items: state.cart.map((l) => ({ product_id: l.product_id, qty: l.qty, sell_price: l.sell_price })),
        });
        state.cart = [];
        state.posDiscount = 0;
        state.posNote = '';
        state.posBuyerName = '';
        state.posBuyerPan = '';
        await loadShopData();
        toast(`Bill ${res.data.bill_number} saved to database!`);
        if (res.stock_low_note) toast(res.stock_low_note, 'warn');
        openBillModal(res.data);
      } catch (err) {
        handleError(err);
      } finally {
        state.submitting = false;
        render();
      }
      return;
    }

    if (e.target.closest('[data-close-sheet]') && state.moreOpen) {
      state.moreOpen = false;
      render();
      return;
    }

    const act = e.target.closest('[data-action]')?.dataset.action;
    if (act === 'toggle-more') { state.moreOpen = !state.moreOpen; render(); return; }
    if (act === 'close-more') { state.moreOpen = false; render(); return; }
    if (act === 'open-wizard') { state.showWizard = true; state.moreOpen = false; clearFormFeedback(); render(); return; }
    if (act === 'cancel-wizard') { state.showWizard = false; clearFormFeedback(); render(); return; }
    if (act === 'pos-clear') { state.cart = []; render(); return; }
    if (act === 'modal-product') { openProductModal(); return; }
    if (act === 'modal-loose') { openLooseModal(); return; }
    if (act === 'modal-purchase') { openPurchaseModal(); return; }
    if (act === 'modal-adjust') { openAdjustModal(); return; }
    if (act === 'modal-customer') { openCustomerModal(); return; }
    if (act === 'modal-expense') { openExpenseModal(); return; }
    if (act === 'modal-due') { openDueModal(); return; }
    if (act === 'refresh-data') { await loadShopData(); toast('Data refreshed'); render(); return; }
    if (act === 'toggle-pause') {
      try {
        const res = await Api.toggleStorePause();
        state.activeShop = res.data;
        toast(state.activeShop.store_paused ? 'Storefront paused' : 'Storefront is live');
        render();
      } catch (err) { handleError(err); }
      return;
    }
    if (act === 'delete-account') {
      if (confirm('Permanently delete your HamroDukan account and all shop records? This cannot be undone.')) {
        try {
          await Api.deleteAccount();
          Api.setToken(null);
          Api.setActiveShopId(null);
          state.user = null; state.shops = []; state.activeShop = null;
          toast('Account permanently deleted');
          render();
        } catch (err) { handleError(err); }
      }
      return;
    }

    // Row actions
    const openBill = e.target.closest('[data-open-bill]');
    if (openBill) {
      const s = state.sales.find((x) => String(x.id) === openBill.dataset.openBill);
      if (s) openBillModal(s);
      return;
    }
    const cancelSale = e.target.closest('[data-cancel-sale]');
    if (cancelSale) {
      if (confirm('Cancel this bill? Stock and Udhaar balances will be reversed automatically.')) {
        try {
          await Api.cancelSale(cancelSale.dataset.cancelSale);
          await loadShopData();
          toast('Bill cancelled and stock restored');
          render();
        } catch (err) { handleError(err); }
      }
      return;
    }
    const editProd = e.target.closest('[data-edit-product]');
    if (editProd) {
      const p = state.products.find((x) => String(x.id) === editProd.dataset.editProduct);
      if (p) openProductModal(p);
      return;
    }
    const barProd = e.target.closest('[data-barcode-product]');
    if (barProd) {
      const p = state.products.find((x) => String(x.id) === barProd.dataset.barcodeProduct);
      if (p) openBarcodeModal(p);
      return;
    }
    const delProd = e.target.closest('[data-del-product]');
    if (delProd) {
      if (confirm('Deactivate this product? Past bills remain intact.')) {
        try {
          await Api.deactivateProduct(delProd.dataset.delProduct);
          await loadShopData();
          toast('Product deactivated');
          render();
        } catch (err) { handleError(err); }
      }
      return;
    }
    const impLoose = e.target.closest('[data-import-loose]');
    if (impLoose) {
      impLoose.disabled = true;
      impLoose.textContent = 'Adding…';
      try {
        await Api.importLooseItem({ loose_item_id: Number(impLoose.dataset.importLoose), stock_qty: 20 });
        await loadShopData();
        impLoose.textContent = 'Added ✓';
        toast('Imported into your Pasal & live website');
        render();
      } catch (err) {
        impLoose.disabled = false;
        impLoose.textContent = '+ Import';
        handleError(err);
      }
      return;
    }
    const adjProd = e.target.closest('[data-adjust-prod]');
    if (adjProd) { openAdjustModal(adjProd.dataset.adjustProd); return; }

    const selCust = e.target.closest('[data-select-customer]');
    if (selCust) {
      e.preventDefault();
      try {
        const res = await Api.customerDetail(selCust.dataset.selectCustomer);
        state.selectedCustomerDetail = res.data;
        if (window.innerWidth <= 860) {
          const c = res.data;
          openModal(`${c.name} — Udhaar Ledger`, `
            <div style="padding:12px;background:var(--surface-subtle);border-radius:10px;display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
              <span>Balance Owed</span>
              <strong style="font-size:18px;color:var(--accent-hover);">${money(state.activeShop, c.balance)}</strong>
            </div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:14px;">
              <button type="button" class="btn btn-sm" data-pay-customer="${c.id}">Receive Payment</button>
              ${Number(c.balance) > 0 ? `<button type="button" class="btn btn-sm btn-wa" data-remind-customer="${c.id}">WhatsApp Remind</button>` : ''}
            </div>
            ${(c.ledger_entries || []).length ? `<div class="m-list">
              ${c.ledger_entries.map((l) => `
                <div class="m-item" style="padding:10px 12px;gap:4px;">
                  <div class="m-item-top">
                    <span class="badge ${l.type === 'credit' ? 'amber' : 'green'}">${esc(l.type.toUpperCase())}</span>
                    <strong>${money(state.activeShop, l.amount)}</strong>
                  </div>
                  <div class="m-item-sub">${Views.fmtDate(l.entry_date)}${l.note ? ` · ${esc(l.note)}` : ''}</div>
                </div>
              `).join('')}
            </div>` : `<div class="empty">No ledger transactions yet.</div>`}
          `);
        } else {
          render();
        }
      } catch (err) { handleError(err); }
      return;
    }
    const payCust = e.target.closest('[data-pay-customer]');
    if (payCust) {
      const c = state.customers.find((x) => String(x.id) === payCust.dataset.payCustomer);
      if (c) openPayCustomerModal(c);
      return;
    }
    const remCust = e.target.closest('[data-remind-customer]');
    if (remCust) {
      try {
        const res = await Api.whatsappReminder(remCust.dataset.remindCustomer, state.activeShop.language_code || 'ne');
        if (res.whatsapp_url) window.open(res.whatsapp_url, '_blank');
        else toast('Add a customer phone number first to open WhatsApp.', 'warn');
      } catch (err) { handleError(err); }
      return;
    }
    const delExp = e.target.closest('[data-del-expense]');
    if (delExp) {
      try {
        await Api.deleteExpense(delExp.dataset.delExpense);
        await loadShopData();
        toast('Expense deleted');
        render();
      } catch (err) { handleError(err); }
      return;
    }
    const payDue = e.target.closest('[data-pay-due]');
    if (payDue) {
      const amt = prompt('Enter payment amount to record:');
      if (amt && Number(amt) > 0) {
        try {
          await Api.paySupplierDue(payDue.dataset.payDue, Number(amt));
          await loadShopData();
          toast('Supplier payment recorded');
          render();
        } catch (err) { handleError(err); }
      }
      return;
    }
    const ordSt = e.target.closest('[data-order-status]');
    if (ordSt) {
      const [id, status] = ordSt.dataset.orderStatus.split(':');
      try {
        await Api.updateOrderStatus(id, status);
        await loadShopData();
        toast(`Order marked ${status}`);
        render();
      } catch (err) { handleError(err); }
      return;
    }
    const fulf = e.target.closest('[data-fulfill-order]');
    if (fulf) {
      const [id, pay] = fulf.dataset.fulfillOrder.split(':');
      try {
        const res = await Api.fulfillOrder(id, pay);
        await loadShopData();
        toast(`Order fulfilled → Bill ${res.bill_number} created!`);
        render();
      } catch (err) { handleError(err); }
      return;
    }
  });

  document.addEventListener('input', (e) => {
    if (e.target.id === 'pos-search') { state.posQuery = e.target.value; render(); document.getElementById('pos-search')?.focus(); return; }
    if (e.target.id === 'pos-discount') { state.posDiscount = Number(e.target.value || 0); render(); return; }
    if (e.target.id === 'pos-note') { state.posNote = e.target.value; return; }
    if (e.target.id === 'pos-buyer-name') { state.posBuyerName = e.target.value; return; }
    if (e.target.id === 'pos-buyer-pan') { state.posBuyerPan = e.target.value; return; }
    if (e.target.id === 'prod-search') { state.prodQuery = e.target.value; render(); document.getElementById('prod-search')?.focus(); return; }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (state.moreOpen) { state.moreOpen = false; render(); return; }
      closeModal();
      return;
    }
    if (e.target.id === 'pos-search' && e.key === 'Enter') {
      e.preventDefault();
      const q = e.target.value.trim().toLowerCase();
      const match = state.products.find((p) => p.is_active && p.barcode && p.barcode.toLowerCase() === q);
      if (match) {
        addToCart(match.id);
        state.posQuery = '';
        render();
        toast(`Added ${match.name}`);
      }
    }
  });

  document.addEventListener('change', async (e) => {
    if (e.target.id === 'hd-shop-select' || e.target.id === 'hd-shop-select-mobile') {
      const next = state.shops.find((s) => String(s.id) === e.target.value);
      if (next) {
        state.activeShop = next;
        state.moreOpen = false;
        Api.setActiveShopId(next.id);
        state.cart = [];
        state.storeTpl = '';
        await loadShopData();
        render();
      }
      return;
    }
    if (e.target.id === 'pos-customer') { state.posCustomerId = e.target.value; return; }
    if (e.target.dataset.cartQty) {
      const l = state.cart.find((x) => String(x.product_id) === e.target.dataset.cartQty);
      const v = parseFloat(e.target.value);
      if (l && Number.isFinite(v) && v > 0) l.qty = Math.round(v * 1000) / 1000;
      render();
      return;
    }
    if (e.target.dataset.toggleOnline) {
      try {
        await Api.updateProduct(e.target.dataset.toggleOnline, { is_visible_online: e.target.checked });
        await loadShopData();
        toast(e.target.checked ? 'Product listed on your live website' : 'Hidden from live website');
        render();
      } catch (err) { handleError(err); }
    }
  });

  document.addEventListener('submit', async (e) => {
    const form = e.target;
    const fd = new FormData(form);

    if (form.id === 'form-login') {
      e.preventDefault();
      state.submitting = true;
      state.lastEmail = fd.get('email');
      clearFormFeedback();
      render();
      try {
        const res = await Api.login({ email: fd.get('email'), password: fd.get('password'), device_name: 'hamrodukan-web' });
        await completeAuth(res);
      } catch (err) { state.submitting = false; handleError(err, true); }
      return;
    }

    if (form.id === 'form-register') {
      e.preventDefault();
      state.submitting = true;
      clearFormFeedback();
      render();
      try {
        const res = await Api.register({
          name: fd.get('name'),
          email: fd.get('email'),
          phone: fd.get('phone') || null,
          password: fd.get('password'),
          device_name: 'hamrodukan-web',
        });
        await completeAuth(res);
      } catch (err) { state.submitting = false; handleError(err, true); }
      return;
    }

    if (form.id === 'form-demo-google') {
      e.preventDefault();
      try {
        const res = await Api.googleLogin({
          demo: true,
          name: fd.get('name'),
          email: fd.get('email'),
          device_name: 'hamrodukan-web',
        });
        closeModal();
        await completeAuth(res);
      } catch (err) { handleError(err); }
      return;
    }

    if (form.id === 'form-forgot') {
      e.preventDefault();
      state.submitting = true;
      state.resetEmail = fd.get('email');
      clearFormFeedback();
      render();
      try {
        const res = await Api.forgotPassword(state.resetEmail);
        state.resetStep = true;
        state.formSuccess = res.dev_reset_code
          ? `${res.message} (Dev code: ${res.dev_reset_code})`
          : res.message;
      } catch (err) { handleError(err, true); }
      state.submitting = false;
      render();
      return;
    }

    if (form.id === 'form-reset') {
      e.preventDefault();
      state.submitting = true;
      clearFormFeedback();
      render();
      try {
        const res = await Api.resetPassword({
          email: fd.get('email'),
          code: fd.get('code'),
          password: fd.get('password'),
          password_confirmation: fd.get('password_confirmation'),
        });
        state.authMode = 'login';
        state.resetStep = false;
        state.formSuccess = res.message;
      } catch (err) { handleError(err, true); }
      state.submitting = false;
      render();
      return;
    }

    if (form.id === 'form-create-shop') {
      e.preventDefault();
      state.submitting = true;
      clearFormFeedback();
      render();
      try {
        const res = await Api.createShop({
          name: fd.get('name'),
          owner_name: state.user?.name,
          phone: fd.get('phone'),
          address: fd.get('address'),
          opening_hours: fd.get('opening_hours'),
          currency_symbol: fd.get('currency_symbol'),
          pan_number: fd.get('pan_number') || null,
          theme_template: state.wizTemplate,
        });
        const newShop = res.data;
        state.shops.push(newShop);
        state.activeShop = newShop;
        state.showWizard = false;
        Api.setActiveShopId(newShop.id);

        if (fd.get('import_starters') === 'on') {
          try {
            const cat = await Api.looseItems();
            const starters = (cat.data || []).filter((i) => i.is_featured).slice(0, 8);
            for (const item of starters) {
              await Api.importLooseItem({ loose_item_id: item.id, stock_qty: 20 });
            }
          } catch (_) {}
        }

        await loadShopData();
        toast(`${newShop.name} is now live at ${newShop.store_url}`);
      } catch (err) { handleError(err, true); }
      state.submitting = false;
      render();
      return;
    }

    if (form.id === 'form-product') {
      e.preventDefault();
      const id = fd.get('id');
      const payload = new FormData();
      ['name', 'category', 'buy_price', 'sell_price', 'stock_qty', 'unit', 'low_stock_level', 'barcode'].forEach((k) => {
        const val = fd.get(k);
        if (val !== null && val !== '') payload.append(k, val);
      });
      payload.append('is_loose', fd.get('is_loose') === 'on' ? '1' : '0');
      payload.append('is_visible_online', fd.get('is_visible_online') === 'on' ? '1' : '0');
      const imgFile = fd.get('image');
      if (imgFile && imgFile.size > 0) payload.append('image', imgFile);
      try {
        if (id) await Api.updateProduct(id, payload, true);
        else await Api.createProduct(payload, true);
        closeModal();
        await loadShopData();
        toast(id ? 'Product updated' : 'Product added to Pasal & live website');
        render();
      } catch (err) { handleError(err); }
      return;
    }

    if (form.id === 'form-storefront-design') {
      e.preventDefault();
      state.submitting = true;
      clearFormFeedback();
      render();
      const payload = new FormData();
      payload.append('theme_template', state.storeTpl || state.activeShop.theme_template || 'classic-kirana');
      ['tagline', 'opening_hours', 'accent_color', 'delivery_enabled', 'delivery_fee', 'min_order_amount'].forEach((k) => {
        payload.append(k, fd.get(k) ?? '');
      });
      const logo = fd.get('logo');
      if (logo && logo.size > 0) payload.append('logo', logo);
      const banner = fd.get('banner');
      if (banner && banner.size > 0) payload.append('banner', banner);
      try {
        const res = await Api.updateShop(payload, true);
        state.activeShop = res.data;
        toast('Website template & design published live!');
      } catch (err) { handleError(err, true); }
      state.submitting = false;
      render();
      return;
    }

    if (form.id === 'form-settings-profile' || form.id === 'form-settings-billing') {
      e.preventDefault();
      clearFormFeedback();
      const obj = Object.fromEntries(fd.entries());
      if (obj.pan_number === '') obj.pan_number = null;
      try {
        const res = await Api.updateShop(obj);
        state.activeShop = res.data;
        const idx = state.shops.findIndex((s) => s.id === res.data.id);
        if (idx >= 0) state.shops[idx] = res.data;
        toast('Settings saved');
        render();
      } catch (err) { handleError(err, true); }
      return;
    }

    if (form.id === 'form-change-password') {
      e.preventDefault();
      clearFormFeedback();
      try {
        const res = await Api.changePassword(Object.fromEntries(fd.entries()));
        form.reset();
        toast(res.message);
      } catch (err) { handleError(err, true); }
      return;
    }

    if (form.id === 'form-purchase') {
      e.preventDefault();
      try {
        await Api.createPurchase({
          supplier: fd.get('supplier'),
          amount_paid: Number(fd.get('amount_paid') || 0),
          note: fd.get('note') || null,
          update_buy_price: true,
          items: [{ product_id: Number(fd.get('product_id')), qty: Number(fd.get('qty')), buy_price: Number(fd.get('buy_price')) }],
        });
        closeModal();
        await loadShopData();
        toast('Purchase recorded & stock updated');
        render();
      } catch (err) { handleError(err); }
      return;
    }

    if (form.id === 'form-adjust') {
      e.preventDefault();
      try {
        await Api.adjustStock({
          product_id: Number(fd.get('product_id')),
          delta: Number(fd.get('delta')),
          reason: fd.get('reason'),
          note: fd.get('note') || null,
        });
        closeModal();
        await loadShopData();
        toast('Stock adjusted');
        render();
      } catch (err) { handleError(err); }
      return;
    }

    if (form.id === 'form-customer') {
      e.preventDefault();
      try {
        const res = await Api.createCustomer({
          name: fd.get('name'),
          phone: fd.get('phone') || null,
          credit_limit: fd.get('credit_limit') ? Number(fd.get('credit_limit')) : null,
          force: true,
        });
        state.posCustomerId = res.data.id;
        closeModal();
        await loadShopData();
        toast(`Customer ${res.data.name} added`);
        render();
      } catch (err) { handleError(err); }
      return;
    }

    if (form.id === 'form-pay-customer') {
      e.preventDefault();
      try {
        const res = await Api.recordPayment(fd.get('customer_id'), {
          amount: Number(fd.get('amount')),
          note: fd.get('note') || 'Payment received',
        });
        state.selectedCustomerDetail = res.data;
        closeModal();
        await loadShopData();
        toast('Payment recorded');
        render();
      } catch (err) { handleError(err); }
      return;
    }

    if (form.id === 'form-expense') {
      e.preventDefault();
      try {
        await Api.createExpense({
          category: fd.get('category'),
          amount: Number(fd.get('amount')),
          expense_date: fd.get('expense_date'),
          note: fd.get('note') || null,
        });
        closeModal();
        await loadShopData();
        toast('Expense recorded');
        render();
      } catch (err) { handleError(err); }
      return;
    }

    if (form.id === 'form-due') {
      e.preventDefault();
      try {
        await Api.createSupplierDue({
          supplier: fd.get('supplier'),
          amount_owed: Number(fd.get('amount_owed')),
          note: fd.get('note') || null,
        });
        closeModal();
        await loadShopData();
        toast('Supplier due added');
        render();
      } catch (err) { handleError(err); }
    }
  });

  boot();
})();
