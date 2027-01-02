/**
 * Hamro Pasal / Hamro Dukan — Owner Web Portal Controller
 * Wires Google Sign-In (GIS + Demo Picker), Email Auth, Pasal Setup Wizard,
 * and all 10 shopkeeper feature modules + modals.
 */
(() => {
  const Store = window.OwnerStore;
  const Views = window.OwnerViews;
  const { esc, fmtMoney, fmtQty } = Views;

  const ui = {
    route: 'dashboard',
    dashFilter: 'today',
    dashFrom: '',
    dashTo: '',
    posQuery: '',
    posCat: 'all',
    posDiscount: 0,
    posNote: '',
    posPayment: 'cash',
    posCustomerId: '',
    cart: [],
    prodQuery: '',
    showInactive: false,
    billQuery: '',
    selectedCustomerId: null,
    wizardSelectedSlugs: new Set([
      'egg-white', 'toor-dal', 'masoor-dal', 'basmati-rice', 'wheat-flour-atta',
      'sugar', 'salt', 'mustard-oil', 'onion', 'potato',
    ]),
    wizardAddingAnother: false,
    receiptPaper: 'mm58',
  };

  const ROUTE_TITLES = {
    dashboard: 'Dashboard',
    pos: 'New Sale / Counter Billing',
    products: 'Products & Online Listings',
    bills: 'Bills History',
    stock: 'Stock & Wholesaler Purchases',
    udhaar: 'Udhaar / Khata Ledger',
    expenses: 'Expenses, Supplier Dues & Cash Book',
    store: 'Online Store & Incoming Orders',
    reports: 'Reports & EOD Summary',
    settings: 'Settings & Cloud Sync',
  };

  // ==================== TOASTS & MODALS ====================
  function toast(msg, kind = 'ok') {
    const stack = document.getElementById('toast-stack');
    const el = document.createElement('div');
    el.className = `toast ${kind === 'warn' ? 'warn' : kind === 'err' ? 'err' : ''}`;
    el.textContent = msg;
    stack.appendChild(el);
    setTimeout(() => el.remove(), 3800);
  }

  function openModal(title, html, { wide = false } = {}) {
    const backdrop = document.getElementById('owner-modal');
    const box = document.getElementById('owner-modal-box');
    document.getElementById('owner-modal-title').textContent = title;
    document.getElementById('owner-modal-body').innerHTML = html;
    box.classList.toggle('wide', wide);
    backdrop.classList.add('open');
  }

  function closeModal() {
    document.getElementById('owner-modal').classList.remove('open');
    document.getElementById('owner-modal-body').innerHTML = '';
  }

  // ==================== GOOGLE SIGN-IN (REAL GIS + DEMO PICKER) ====================
  function decodeJwtPayload(jwt) {
    const parts = String(jwt || '').split('.');
    if (parts.length < 2) return {};
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(decodeURIComponent(atob(base64).split('').map((c) => `%${(`00${c.charCodeAt(0).toString(16)}`).slice(-2)}`).join('')));
  }

  async function initGoogleSignIn() {
    let cfg = window.HamroConfig.get();
    // Auto-discover Google Client ID from Laravel backend if API_BASE_URL is configured
    if (cfg.API_BASE_URL && !cfg.GOOGLE_CLIENT_ID) {
      try {
        const res = await fetch(`${cfg.API_BASE_URL}/auth/google/config`);
        if (res.ok) {
          const remoteCfg = await res.json();
          if (remoteCfg.client_id) {
            cfg = { ...cfg, GOOGLE_CLIENT_ID: remoteCfg.client_id };
          }
        }
      } catch (_) {}
    }

    const hintEl = document.getElementById('google-mode-hint');
    const mountEl = document.getElementById('google-gis-mount');
    const fallbackBtn = document.getElementById('btn-google-continue');

    if (cfg.GOOGLE_CLIENT_ID) {
      hintEl.textContent = 'Google Identity Services active';
      if (!document.getElementById('google-gis-script')) {
        const script = document.createElement('script');
        script.id = 'google-gis-script';
        script.src = 'https://accounts.google.com/gsi/client';
        script.async = true;
        script.defer = true;
        script.onload = () => {
          if (!window.google?.accounts?.id) return;
          window.google.accounts.id.initialize({
            client_id: cfg.GOOGLE_CLIENT_ID,
            callback: async (response) => {
              try {
                const claims = decodeJwtPayload(response.credential);
                const result = await Store.continueWithGoogle({
                  idToken: response.credential,
                  email: claims.email,
                  name: claims.name,
                  avatarUrl: claims.picture,
                  googleId: claims.sub,
                });
                toast(`Signed in with Google as ${result.user.name}`);
                renderApp();
              } catch (err) {
                toast(err.message, 'err');
              }
            },
          });
          mountEl.innerHTML = '';
          window.google.accounts.id.renderButton(mountEl, {
            theme: 'outline',
            size: 'large',
            width: 396,
            text: 'continue_with',
            shape: 'rectangular',
          });
          fallbackBtn.classList.add('hidden');
        };
        document.head.appendChild(script);
      }
    } else {
      hintEl.textContent = 'Local/Demo Google mode ready · Add a Google Client ID anytime in Settings';
      fallbackBtn.classList.remove('hidden');
    }
  }

  function openDemoGooglePicker() {
    openModal('Continue with Google (Local / Demo Mode)', `
      <p style="font-size:13.5px;color:var(--muted);margin-bottom:14px;">
        Choose an account below or enter your Google name &amp; Gmail to test full owner registration and create your own private Pasal immediately.
        To use live Google OAuth, add your <code>GOOGLE_CLIENT_ID</code> in <strong>Settings → Cloud Sync</strong>.
      </p>
      <div style="display:grid;gap:8px;margin-bottom:16px;">
        <button type="button" class="google-btn" data-demo-google="Bishal Aryal|bishal.pasal@gmail.com">
          <span class="user-avatar" style="width:30px;height:30px;font-size:12px;">BA</span>
          <span style="text-align:left;flex:1;"><strong>Bishal Aryal</strong><br><small style="color:var(--muted);font-weight:500;">bishal.pasal@gmail.com</small></span>
        </button>
        <button type="button" class="google-btn" data-demo-google="Sita Sharma|sita.kirana@gmail.com">
          <span class="user-avatar" style="width:30px;height:30px;font-size:12px;background:var(--saffron-brand);">SS</span>
          <span style="text-align:left;flex:1;"><strong>Sita Sharma</strong><br><small style="color:var(--muted);font-weight:500;">sita.kirana@gmail.com</small></span>
        </button>
      </div>
      <form id="form-demo-google-custom" style="border-top:1px solid var(--border);padding-top:14px;">
        <div class="form-grid">
          <div class="field"><label>Your Name *</label><input id="dg-name" required placeholder="e.g. Ram Bahadur"></div>
          <div class="field"><label>Gmail Address *</label><input id="dg-email" type="email" required placeholder="ram.pasal@gmail.com"></div>
        </div>
        <button type="submit" class="btn" style="width:100%;">Continue as This Google Account →</button>
      </form>
    `);
  }

  // ==================== WIZARD RENDERING ====================
  function renderWizard(session) {
    document.getElementById('wizard-user-badge').textContent = `Signed in via ${session.user.authProvider === 'google' ? 'Google' : 'Email'} · ${session.user.email}`;
    const ownerInput = document.getElementById('wiz-owner-name');
    if (!ownerInput.value) ownerInput.value = session.user.name || '';
    const phoneInput = document.getElementById('wiz-phone');
    if (!phoneInput.value && session.user.phone) phoneInput.value = session.user.phone;

    const cancelBtn = document.getElementById('btn-wiz-cancel');
    cancelBtn.classList.toggle('hidden', !session.shops.length);

    const items = window.HAMROPASAL_ITEMS || [];
    document.getElementById('wiz-starter-grid').innerHTML = items.map((item) => {
      const sel = ui.wizardSelectedSlugs.has(item.slug);
      return `<div class="starter-chip ${sel ? 'selected' : ''}" data-wiz-toggle="${item.slug}">
        <img src="${esc(item.image)}" alt="${esc(item.name)}" loading="lazy">
        <strong>${esc(item.name)}</strong>
        <span style="color:var(--muted);">₹${item.price} / ${esc(item.unit)}</span>
      </div>`;
    }).join('');
  }

  // ==================== MAIN RENDER ====================
  function renderApp() {
    const session = Store.getSession();
    const authEl = document.getElementById('view-auth');
    const wizEl = document.getElementById('view-wizard');
    const appEl = document.getElementById('view-app');

    if (!session) {
      authEl.classList.remove('hidden');
      wizEl.classList.add('hidden');
      appEl.classList.add('hidden');
      initGoogleSignIn();
      return;
    }

    if (!session.activeShop || ui.wizardAddingAnother) {
      authEl.classList.add('hidden');
      wizEl.classList.remove('hidden');
      appEl.classList.add('hidden');
      renderWizard(session);
      return;
    }

    authEl.classList.add('hidden');
    wizEl.classList.add('hidden');
    appEl.classList.remove('hidden');

    const shop = session.activeShop;
    const stats = Store.computeStats(shop, ui.dashFilter, ui.dashFrom, ui.dashTo);

    // Sidebar user & shop switcher
    const switcher = document.getElementById('shop-switcher');
    switcher.innerHTML = session.shops.map((s) => `<option value="${s.id}" ${s.id === shop.id ? 'selected' : ''}>🏪 ${esc(s.name)}</option>`).join('');

    const avatarEl = document.getElementById('sidebar-avatar');
    avatarEl.innerHTML = session.user.avatarUrl
      ? `<img src="${esc(session.user.avatarUrl)}" alt="">`
      : esc((session.user.name || 'O').slice(0, 2).toUpperCase());
    document.getElementById('sidebar-user-name').textContent = session.user.name;
    document.getElementById('sidebar-user-email').textContent = session.user.email;

    // Nav active state & badges
    document.querySelectorAll('#side-nav .nav-item').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.route === ui.route);
    });
    document.getElementById('badge-products').textContent = (shop.products || []).filter((p) => p.isActive).length;
    document.getElementById('badge-lowstock').textContent = stats.lowStockItems.length;
    document.getElementById('badge-orders').textContent = stats.pendingOrdersCount;

    // Topbar
    document.getElementById('topbar-title').textContent = `${ROUTE_TITLES[ui.route] || 'Dashboard'} · ${shop.name}`;
    document.getElementById('topbar-store-link').href = Views.storePublicUrl(shop);

    const statusPill = document.getElementById('topbar-status-pill');
    if (shop.storePaused) {
      statusPill.className = 'status-pill paused';
      statusPill.textContent = 'Store Paused';
    } else if (session.cloudLinked) {
      statusPill.className = 'status-pill cloud';
      statusPill.textContent = 'Cloud Linked';
    } else {
      statusPill.className = 'status-pill';
      statusPill.textContent = 'Offline-First Local';
    }

    // Active Workspace View
    const root = document.getElementById('workspace-root');
    switch (ui.route) {
      case 'dashboard': root.innerHTML = Views.renderDashboard(shop, stats, ui); break;
      case 'pos': root.innerHTML = Views.renderPos(shop, ui); break;
      case 'products': root.innerHTML = Views.renderProducts(shop, ui); break;
      case 'bills': root.innerHTML = Views.renderBills(shop, ui); break;
      case 'stock': root.innerHTML = Views.renderStock(shop, stats); break;
      case 'udhaar': root.innerHTML = Views.renderUdhaar(shop, stats, ui); break;
      case 'expenses': root.innerHTML = Views.renderExpenses(shop, stats); break;
      case 'store': root.innerHTML = Views.renderStore(shop); break;
      case 'reports': root.innerHTML = Views.renderReports(shop, stats); break;
      case 'settings': root.innerHTML = Views.renderSettings(shop, session); break;
      default: root.innerHTML = Views.renderDashboard(shop, stats, ui);
    }
  }

  // ==================== FEATURE MODALS ====================
  function openProductModal(shop, product = null) {
    const units = ['pcs', 'kg', 'g', 'litre', 'ml', 'dozen', 'tray', 'packet', 'bundle'];
    const categories = (window.HAMROPASAL_CATEGORIES || []).map((c) => c.name).concat(['Packaged / FMCG', 'Beverages', 'Personal Care', 'General']);

    openModal(product ? `Edit Product — ${product.name}` : 'Add New Product', `
      <form id="form-product">
        <input type="hidden" name="id" value="${esc(product?.id || '')}">
        <div class="form-grid">
          <div class="field"><label>Product Name *</label><input name="name" required value="${esc(product?.name || '')}" placeholder="e.g. Wai Wai Noodles / Toor Dal"></div>
          <div class="field"><label>Nepali / Local Name (optional)</label><input name="nameNe" value="${esc(product?.nameNe || '')}" placeholder="e.g. रहर दाल"></div>
          <div class="field"><label>Buying Price (${esc(shop.currencySymbol)}) *</label><input name="buyPrice" id="pf-buy" type="number" step="0.01" min="0" required value="${esc(product?.buyPrice ?? '')}"></div>
          <div class="field"><label>Selling Price (${esc(shop.currencySymbol)}) *</label><input name="sellPrice" id="pf-sell" type="number" step="0.01" min="0" required value="${esc(product?.sellPrice ?? '')}"></div>
        </div>
        <div id="pf-loss-warn" class="alert-banner alert-warn hidden">⚠️ Selling price is lower than buying price — this product will sell at a loss.</div>
        <div class="form-grid">
          <div class="field"><label>Stock Quantity *</label><input name="stockQty" type="number" step="0.001" min="0" required value="${esc(product?.stockQty ?? 10)}"></div>
          <div class="field">
            <label>Unit</label>
            <select name="unit">
              ${units.map((u) => `<option value="${u}" ${(product?.unit || 'pcs') === u ? 'selected' : ''}>${u}</option>`).join('')}
            </select>
          </div>
          <div class="field"><label>Low-Stock Alert Level</label><input name="lowStockLevel" type="number" step="0.001" min="0" value="${esc(product?.lowStockLevel ?? 5)}" placeholder="e.g. 5"></div>
          <div class="field">
            <label>Category</label>
            <input name="category" list="cat-suggestions" value="${esc(product?.category || 'General')}">
            <datalist id="cat-suggestions">${categories.map((c) => `<option value="${esc(c)}">`).join('')}</datalist>
          </div>
          <div class="field">
            <label>Barcode (type or auto-generate)</label>
            <div style="display:flex;gap:6px;">
              <input name="barcode" id="pf-barcode" value="${esc(product?.barcode || '')}" placeholder="Optional barcode">
              <button type="button" class="btn btn-sm btn-outline" id="btn-gen-barcode">Generate</button>
            </div>
          </div>
          <div class="field">
            <label>Product Photo (upload or keep existing)</label>
            <input type="file" id="pf-image-file" accept="image/*">
            <input type="hidden" name="imagePath" id="pf-image-path" value="${esc(product?.imagePath || '')}">
          </div>
        </div>
        <div style="display:flex;gap:18px;margin:6px 0 16px;flex-wrap:wrap;">
          <label style="display:flex;align-items:center;gap:7px;font-size:13.5px;font-weight:700;cursor:pointer;">
            <input type="checkbox" name="isLoose" ${product?.isLoose ? 'checked' : ''}> Loose item (sold by weight/decimal)
          </label>
          <label style="display:flex;align-items:center;gap:7px;font-size:13.5px;font-weight:700;cursor:pointer;">
            <input type="checkbox" name="isVisibleOnline" ${product ? (product.isVisibleOnline ? 'checked' : '') : 'checked'}> List in Public Online Store
          </label>
        </div>
        <button type="submit" class="btn btn-saffron" style="width:100%;">${product ? 'Save Product Changes' : 'Save Product to Inventory'}</button>
      </form>
    `, { wide: true });

    const checkLoss = () => {
      const b = parseFloat(document.getElementById('pf-buy').value || '0');
      const s = parseFloat(document.getElementById('pf-sell').value || '0');
      document.getElementById('pf-loss-warn').classList.toggle('hidden', !(b > 0 && s > 0 && s < b));
    };
    document.getElementById('pf-buy').addEventListener('input', checkLoss);
    document.getElementById('pf-sell').addEventListener('input', checkLoss);
    checkLoss();

    document.getElementById('btn-gen-barcode').addEventListener('click', () => {
      document.getElementById('pf-barcode').value = `HP${Date.now().toString().slice(-8)}`;
    });

    document.getElementById('pf-image-file').addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const max = 280;
          const scale = Math.min(1, max / Math.max(img.width, img.height));
          canvas.width = Math.round(img.width * scale);
          canvas.height = Math.round(img.height * scale);
          canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
          document.getElementById('pf-image-path').value = canvas.toDataURL('image/jpeg', 0.78);
          toast('Product image attached');
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function openLoosePickerModal(shop) {
    const existingSlugs = new Set((shop.products || []).filter((p) => p.isActive).map((p) => p.slug));
    const catalog = window.HAMROPASAL_ITEMS || [];
    openModal('Import from 40-Item Illustrated Loose Catalog', `
      <div class="field">
        <input type="search" id="loose-picker-search" placeholder="Search egg, anda, dal, chamal, pitho, oil, nun…">
      </div>
      <form id="form-loose-import">
        <div id="loose-picker-list" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(205px,1fr));gap:10px;max-height:52vh;overflow-y:auto;padding:4px;">
          ${catalog.map((item) => {
            const exists = existingSlugs.has(item.slug);
            const defaultBuy = (item.price * 0.82).toFixed(2);
            return `<div class="starter-chip" data-loose-card="${esc(`${item.name} ${item.nameNe} ${item.keywords}`.toLowerCase())}" style="${exists ? 'opacity:0.55;' : ''}">
              <img src="${esc(item.image)}" alt="${esc(item.name)}" loading="lazy">
              <label style="display:flex;gap:6px;align-items:center;font-weight:700;cursor:pointer;">
                <input type="checkbox" name="pick" value="${item.slug}" ${exists ? 'disabled' : ''}>
                <span>${esc(item.name)} ${exists ? '(Added)' : ''}</span>
              </label>
              <div style="font-size:11.5px;color:var(--muted);">${esc(item.nameNe)} · / ${esc(item.unit)}</div>
              <div style="display:grid;grid-template-columns:1fr 1fr;gap:4px;">
                <input type="number" step="0.01" data-lp-buy="${item.slug}" value="${defaultBuy}" title="Buy price" placeholder="Buy">
                <input type="number" step="0.01" data-lp-sell="${item.slug}" value="${item.price}" title="Sell price" placeholder="Sell">
              </div>
            </div>`;
          }).join('')}
        </div>
        <button type="submit" class="btn btn-saffron" style="width:100%;margin-top:14px;">Import Selected Items to My Pasal</button>
      </form>
    `, { wide: true });

    document.getElementById('loose-picker-search').addEventListener('input', (e) => {
      const q = e.target.value.trim().toLowerCase();
      document.querySelectorAll('[data-loose-card]').forEach((card) => {
        card.classList.toggle('hidden', q && !card.dataset.looseCard.includes(q));
      });
    });
  }

  function openBarcodeModal(shop, product) {
    let code = product.barcode;
    if (!code) {
      code = `HP${String(product.id).slice(-6).toUpperCase()}`;
      Store.upsertProduct(shop.id, { ...product, barcode: code });
      renderApp();
    }
    openModal(`Barcode Label — ${product.name}`, `
      <div class="barcode-card" id="print-receipt-area">
        <strong style="display:block;font-size:15px;">${esc(shop.name)}</strong>
        <div style="font-size:14px;margin:4px 0 8px;">${esc(product.name)} · <strong>${fmtMoney(shop, product.sellPrice)} / ${esc(product.unit)}</strong></div>
        ${Views.renderBarcodeSvg(code)}
      </div>
      <div style="display:flex;gap:8px;margin-top:14px;justify-content:flex-end;">
        <button type="button" class="btn btn-outline" data-copy-text="${esc(code)}">Copy Code</button>
        <button type="button" class="btn" onclick="window.print()">🖨️ Print Label</button>
      </div>
    `);
  }

  function openReceiptModal(sale) {
    const text = Views.buildReceiptText(sale);
    openModal(`Bill ${sale.billNumber}`, `
      <div style="display:flex;gap:8px;justify-content:center;margin-bottom:10px;">
        <button type="button" class="chip-btn ${ui.receiptPaper === 'mm58' ? 'active' : ''}" data-paper="mm58">58 mm Thermal</button>
        <button type="button" class="chip-btn ${ui.receiptPaper === 'mm80' ? 'active' : ''}" data-paper="mm80">80 mm Thermal</button>
      </div>
      <div id="print-receipt-area" class="receipt-paper ${ui.receiptPaper}">${esc(text)}</div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center;">
        <button type="button" class="btn" onclick="window.print()">🖨️ Print Bill</button>
        <a class="btn btn-wa" target="_blank" href="https://wa.me/?text=${encodeURIComponent(text)}">Share on WhatsApp</a>
        <button type="button" class="btn btn-outline" data-copy-text="${esc(text)}">Copy Text</button>
      </div>
    `);
  }

  function openPurchaseModal(shop) {
    const products = (shop.products || []).filter((p) => p.isActive);
    if (!products.length) {
      toast('Add at least one product before recording a purchase.', 'warn');
      return;
    }
    openModal('Record Wholesaler Purchase', `
      <form id="form-purchase">
        <div class="form-grid">
          <div class="field"><label>Supplier / Wholesaler Name *</label><input name="supplier" required placeholder="e.g. Kathmandu Wholesale Traders"></div>
          <div class="field"><label>Amount Paid Now (${esc(shop.currencySymbol)})</label><input name="amountPaid" type="number" step="0.01" min="0" value="0"></div>
        </div>
        <div class="field"><label>Select Product *</label>
          <select name="productId" id="pur-prod">
            ${products.map((p) => `<option value="${p.id}" data-buy="${p.buyPrice}">${esc(p.name)} (Cur Stock: ${fmtQty(p.stockQty)} ${esc(p.unit)})</option>`).join('')}
          </select>
        </div>
        <div class="form-grid">
          <div class="field"><label>Quantity Purchased *</label><input name="qty" type="number" step="0.001" min="0.001" required value="10"></div>
          <div class="field"><label>Buying Price / Unit *</label><input name="buyPrice" id="pur-buy" type="number" step="0.01" min="0" required value="${esc(products[0].buyPrice)}"></div>
        </div>
        <div class="field"><label>Note</label><input name="note" placeholder="Invoice # or delivery note"></div>
        <label style="display:flex;align-items:center;gap:8px;font-size:13px;font-weight:600;margin-bottom:14px;cursor:pointer;">
          <input type="checkbox" name="updateBuyPrice" checked> Update product's default buying price if changed
        </label>
        <p style="font-size:12.5px;color:var(--muted);margin-bottom:12px;">Any unpaid balance automatically becomes a tracked Supplier Due under Expenses.</p>
        <button type="submit" class="btn btn-saffron" style="width:100%;">Save Purchase &amp; Add Stock</button>
      </form>
    `);

    document.getElementById('pur-prod').addEventListener('change', (e) => {
      const opt = e.target.selectedOptions[0];
      if (opt) document.getElementById('pur-buy').value = opt.dataset.buy || 0;
    });
  }

  function openAdjustModal(shop, productId = null) {
    const products = (shop.products || []).filter((p) => p.isActive);
    if (!products.length) return toast('Add products first.', 'warn');
    openModal('Manual Stock Correction', `
      <form id="form-adjust-stock">
        <div class="field"><label>Product *</label>
          <select name="productId">
            ${products.map((p) => `<option value="${p.id}" ${p.id === productId ? 'selected' : ''}>${esc(p.name)} (Stock: ${fmtQty(p.stockQty)} ${esc(p.unit)})</option>`).join('')}
          </select>
        </div>
        <div class="form-grid">
          <div class="field"><label>Quantity Change (+ add / − remove) *</label><input name="delta" type="number" step="0.001" required placeholder="e.g. -2 or +5"></div>
          <div class="field"><label>Reason</label>
            <select name="reason">
              <option value="count_mismatch">Count Mismatch</option>
              <option value="damage">Damaged</option>
              <option value="expiry">Expired</option>
              <option value="return">Customer Return</option>
            </select>
          </div>
        </div>
        <div class="field"><label>Note</label><input name="note" placeholder="Optional explanation"></div>
        <button type="submit" class="btn" style="width:100%;">Apply Stock Adjustment</button>
      </form>
    `);
  }

  function openCustomerModal() {
    openModal('Add Udhaar Customer', `
      <form id="form-customer">
        <div class="field"><label>Customer Name *</label><input name="name" required placeholder="e.g. Hari Prasad"></div>
        <div class="form-grid">
          <div class="field"><label>Phone / WhatsApp</label><input name="phone" type="tel" placeholder="98XXXXXXXX"></div>
          <div class="field"><label>Opening Balance Owed</label><input name="openingBalance" type="number" step="0.01" min="0" value="0"></div>
        </div>
        <div class="field"><label>Optional Credit Limit</label><input name="creditLimit" type="number" step="0.01" min="0" placeholder="Leave blank for no limit"></div>
        <button type="submit" class="btn btn-saffron" style="width:100%;">Save Customer</button>
      </form>
    `);
  }

  function openPayCustomerModal(shop, customer) {
    openModal(`Record Payment — ${customer.name}`, `
      <p style="font-size:14px;margin-bottom:12px;">Outstanding Balance: <strong style="color:var(--saffron-brand);">${fmtMoney(shop, customer.balance)}</strong></p>
      <form id="form-udhaar-pay">
        <input type="hidden" name="customerId" value="${customer.id}">
        <div class="field"><label>Amount Received (${esc(shop.currencySymbol)}) *</label><input name="amount" type="number" step="0.01" min="0.01" required value="${customer.balance || ''}"></div>
        <div class="field"><label>Note</label><input name="note" placeholder="Cash / eSewa / Khalti / UPI"></div>
        <button type="submit" class="btn" style="width:100%;">Save Payment &amp; Update Ledger</button>
      </form>
    `);
  }

  function openExpenseModal(shop) {
    const today = new Date().toISOString().slice(0, 10);
    openModal('Add Shop Expense', `
      <form id="form-expense">
        <div class="form-grid">
          <div class="field"><label>Category</label>
            <select name="category">
              <option value="rent">Rent</option>
              <option value="electricity">Electricity</option>
              <option value="salary">Staff Salary</option>
              <option value="transport">Transport</option>
              <option value="maintenance">Maintenance</option>
              <option value="other">Other</option>
            </select>
          </div>
          <div class="field"><label>Amount (${esc(shop.currencySymbol)}) *</label><input name="amount" type="number" step="0.01" min="0.01" required></div>
        </div>
        <div class="field"><label>Date</label><input name="expenseDate" type="date" value="${today}"></div>
        <div class="field"><label>Note</label><input name="note" placeholder="e.g. Monthly shop electricity bill"></div>
        <button type="submit" class="btn btn-saffron" style="width:100%;">Record Expense</button>
      </form>
    `);
  }

  function openDueModal(shop) {
    openModal('Add Supplier Due', `
      <form id="form-due">
        <div class="field"><label>Supplier Name *</label><input name="supplier" required placeholder="e.g. Bhatbhateni Wholesale"></div>
        <div class="field"><label>Amount Owed (${esc(shop.currencySymbol)}) *</label><input name="amountOwed" type="number" step="0.01" min="0.01" required></div>
        <div class="field"><label>Note</label><input name="note" placeholder="Bill ref or due date"></div>
        <button type="submit" class="btn" style="width:100%;">Save Supplier Due</button>
      </form>
    `);
  }

  function openPayDueModal(shop, due) {
    openModal(`Pay Supplier — ${due.supplier}`, `
      <p style="font-size:14px;margin-bottom:12px;">Currently Owed: <strong style="color:var(--danger);">${fmtMoney(shop, due.amountOwed)}</strong></p>
      <form id="form-pay-due">
        <input type="hidden" name="dueId" value="${due.id}">
        <div class="field"><label>Amount Paid (${esc(shop.currencySymbol)}) *</label><input name="amount" type="number" step="0.01" min="0.01" required value="${due.amountOwed}"></div>
        <button type="submit" class="btn" style="width:100%;">Record Supplier Payment</button>
      </form>
    `);
  }

  // ==================== POS CART HELPERS ====================
  function addToCart(shop, productId) {
    const prod = (shop.products || []).find((p) => p.id === productId && p.isActive);
    if (!prod) return;
    const step = prod.isLoose && prod.unit === 'kg' ? 0.5 : 1;
    const existing = ui.cart.find((c) => c.productId === prod.id);
    if (existing) existing.qty = Store.round3(existing.qty + step);
    else ui.cart.push({ productId: prod.id, name: prod.name, unit: prod.unit, sellPrice: prod.sellPrice, isLoose: prod.isLoose, qty: step });
    renderApp();
  }

  // ==================== GLOBAL EVENT WIRING ====================
  document.getElementById('owner-modal-close').addEventListener('click', closeModal);
  document.getElementById('owner-modal').addEventListener('click', (e) => {
    if (e.target.id === 'owner-modal') closeModal();
  });

  // Auth tab switching
  document.querySelectorAll('[data-auth-tab]').forEach((tab) => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('[data-auth-tab]').forEach((t) => t.classList.toggle('active', t === tab));
      const mode = tab.dataset.authTab;
      document.getElementById('form-auth-register').classList.toggle('hidden', mode !== 'register');
      document.getElementById('form-auth-login').classList.toggle('hidden', mode !== 'login');
    });
  });

  document.getElementById('btn-google-continue').addEventListener('click', openDemoGooglePicker);

  document.getElementById('form-auth-register').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await Store.registerEmail({
        name: document.getElementById('reg-name').value,
        email: document.getElementById('reg-email').value,
        phone: document.getElementById('reg-phone').value,
        password: document.getElementById('reg-pass').value,
      });
      toast('Account created! Now set up your Pasal.');
      renderApp();
    } catch (err) {
      toast(err.message, 'err');
    }
  });

  document.getElementById('form-auth-login').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await Store.loginEmail({
        email: document.getElementById('login-email').value,
        password: document.getElementById('login-pass').value,
      });
      toast('Welcome back!');
      renderApp();
    } catch (err) {
      toast(err.message, 'err');
    }
  });

  // Wizard handlers
  document.getElementById('btn-wizard-signout').addEventListener('click', () => {
    Store.logout();
    ui.wizardAddingAnother = false;
    renderApp();
  });
  document.getElementById('btn-wiz-cancel').addEventListener('click', () => {
    ui.wizardAddingAnother = false;
    renderApp();
  });
  document.getElementById('btn-wiz-select-popular').addEventListener('click', () => {
    ui.wizardSelectedSlugs = new Set([
      'egg-white', 'toor-dal', 'masoor-dal', 'basmati-rice', 'wheat-flour-atta',
      'sugar', 'salt', 'mustard-oil', 'onion', 'potato',
    ]);
    renderApp();
  });
  document.getElementById('btn-wiz-clear-starter').addEventListener('click', () => {
    ui.wizardSelectedSlugs.clear();
    renderApp();
  });
  document.getElementById('form-create-pasal').addEventListener('submit', async (e) => {
    e.preventDefault();
    const session = Store.getSession();
    if (!session) return;
    try {
      const shop = await Store.createShop(session.user.id, {
        name: document.getElementById('wiz-shop-name').value,
        ownerName: document.getElementById('wiz-owner-name').value,
        phone: document.getElementById('wiz-phone').value,
        address: document.getElementById('wiz-address').value,
        languageCode: document.getElementById('wiz-lang').value,
        currencySymbol: document.getElementById('wiz-currency').value,
        billPrefix: document.getElementById('wiz-prefix').value,
        vatPercent: document.getElementById('wiz-vat-pct').value,
        panNumber: document.getElementById('wiz-pan').value,
        vatNumber: document.getElementById('wiz-vat').value,
      }, Array.from(ui.wizardSelectedSlugs));

      ui.wizardAddingAnother = false;
      ui.route = 'dashboard';
      e.target.reset();
      toast(`🎉 ${shop.name} is ready with ${shop.products.length} starter items!`);
      renderApp();
    } catch (err) {
      toast(err.message, 'err');
    }
  });

  // Sidebar & topbar controls
  document.getElementById('shop-switcher').addEventListener('change', (e) => {
    Store.setActiveShop(e.target.value);
    ui.cart = [];
    renderApp();
  });
  document.getElementById('btn-add-another-shop').addEventListener('click', () => {
    ui.wizardAddingAnother = true;
    renderApp();
  });
  document.getElementById('btn-signout').addEventListener('click', () => {
    Store.logout();
    ui.cart = [];
    renderApp();
  });
  function setSidebarOpen(open) {
    document.getElementById('owner-sidebar')?.classList.toggle('open', open);
    document.getElementById('owner-sidebar-backdrop')?.classList.toggle('open', open);
  }
  document.getElementById('btn-mobile-menu').addEventListener('click', () => {
    const isOpen = document.getElementById('owner-sidebar').classList.contains('open');
    setSidebarOpen(!isOpen);
  });
  document.getElementById('btn-close-sidebar')?.addEventListener('click', () => setSidebarOpen(false));
  document.getElementById('owner-sidebar-backdrop')?.addEventListener('click', () => setSidebarOpen(false));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') setSidebarOpen(false);
  });
  document.getElementById('btn-quick-sale').addEventListener('click', () => {
    ui.route = 'pos';
    renderApp();
  });

  // Delegated click handler across the whole document
  document.addEventListener('click', async (e) => {
    const session = Store.getSession();
    const shop = session?.activeShop;

    // Close mobile drawer when selecting nav
    const navBtn = e.target.closest('[data-route]');
    if (navBtn) {
      ui.route = navBtn.dataset.route;
      setSidebarOpen(false);
      renderApp();
      return;
    }

    const gotoBtn = e.target.closest('[data-goto]');
    if (gotoBtn) {
      ui.route = gotoBtn.dataset.goto;
      renderApp();
      return;
    }

    // Demo Google quick account
    const demoG = e.target.closest('[data-demo-google]');
    if (demoG) {
      const [name, email] = demoG.dataset.demoGoogle.split('|');
      try {
        const res = await Store.continueWithGoogle({ demo: true, name, email });
        closeModal();
        toast(`Signed in with Google as ${res.user.name}`);
        renderApp();
      } catch (err) {
        toast(err.message, 'err');
      }
      return;
    }

    // Wizard starter item toggle
    const wizToggle = e.target.closest('[data-wiz-toggle]');
    if (wizToggle) {
      const slug = wizToggle.dataset.wizToggle;
      if (ui.wizardSelectedSlugs.has(slug)) ui.wizardSelectedSlugs.delete(slug);
      else ui.wizardSelectedSlugs.add(slug);
      renderApp();
      return;
    }

    // Copy helper
    const copyBtn = e.target.closest('[data-copy-text]');
    if (copyBtn) {
      try {
        await navigator.clipboard.writeText(copyBtn.dataset.copyText);
        toast('Copied to clipboard');
      } catch (_) {
        toast('Copy blocked by browser', 'warn');
      }
      return;
    }

    // Thermal paper width switcher
    const paperBtn = e.target.closest('[data-paper]');
    if (paperBtn) {
      ui.receiptPaper = paperBtn.dataset.paper;
      const area = document.getElementById('print-receipt-area');
      if (area) area.className = `receipt-paper ${ui.receiptPaper}`;
      document.querySelectorAll('[data-paper]').forEach((b) => b.classList.toggle('active', b === paperBtn));
      return;
    }

    if (!shop) return;

    // Dashboard date filters
    const df = e.target.closest('[data-dash-filter]');
    if (df) {
      ui.dashFilter = df.dataset.dashFilter;
      ui.dashFrom = document.getElementById('dash-from')?.value || '';
      ui.dashTo = document.getElementById('dash-to')?.value || '';
      renderApp();
      return;
    }

    // POS actions
    const posCat = e.target.closest('[data-pos-cat]');
    if (posCat) { ui.posCat = posCat.dataset.posCat; renderApp(); return; }
    const posAdd = e.target.closest('[data-pos-add]');
    if (posAdd) { addToCart(shop, posAdd.dataset.posAdd); return; }
    const posPay = e.target.closest('[data-pos-pay]');
    if (posPay) { ui.posPayment = posPay.dataset.posPay; renderApp(); return; }

    const cartInc = e.target.closest('[data-cart-inc]');
    if (cartInc) {
      const line = ui.cart.find((l) => l.productId === cartInc.dataset.cartInc);
      if (line) line.qty = Store.round3(line.qty + (line.isLoose ? 0.5 : 1));
      renderApp();
      return;
    }
    const cartDec = e.target.closest('[data-cart-dec]');
    if (cartDec) {
      const idx = ui.cart.findIndex((l) => l.productId === cartDec.dataset.cartDec);
      if (idx >= 0) {
        const step = ui.cart[idx].isLoose ? 0.5 : 1;
        const next = Store.round3(ui.cart[idx].qty - step);
        if (next <= 0) ui.cart.splice(idx, 1);
        else ui.cart[idx].qty = next;
      }
      renderApp();
      return;
    }

    if (e.target.id === 'btn-complete-sale') {
      try {
        const { sale, stockLowProducts } = Store.recordSale(shop.id, {
          items: ui.cart,
          discount: ui.posDiscount,
          paymentType: ui.posPayment,
          customerId: ui.posPayment === 'udhaar' ? ui.posCustomerId : null,
          note: ui.posNote,
        });
        ui.cart = [];
        ui.posDiscount = 0;
        ui.posNote = '';
        renderApp();
        toast(`Bill ${sale.billNumber} saved!`);
        if (stockLowProducts.length) {
          toast(`Stock clamped to 0 for: ${stockLowProducts.join(', ')} — please reconcile stock.`, 'warn');
        }
        openReceiptModal(sale);
      } catch (err) {
        toast(err.message, 'err');
      }
      return;
    }

    // Named actions
    const act = e.target.closest('[data-action]')?.dataset.action;
    if (act === 'pos-clear') { ui.cart = []; renderApp(); return; }
    if (act === 'open-product-modal') { openProductModal(shop); return; }
    if (act === 'open-loose-picker') { openLoosePickerModal(shop); return; }
    if (act === 'open-purchase-modal') { openPurchaseModal(shop); return; }
    if (act === 'open-adjust-modal') { openAdjustModal(shop); return; }
    if (act === 'open-customer-modal') { openCustomerModal(); return; }
    if (act === 'open-expense-modal') { openExpenseModal(shop); return; }
    if (act === 'open-due-modal') { openDueModal(shop); return; }
    if (act === 'toggle-pause') {
      Store.updateShopProfile(shop.id, { storePaused: !shop.storePaused });
      toast(shop.storePaused ? 'Store resumed for orders' : 'Store paused');
      renderApp();
      return;
    }
    if (act === 'sync-cloud') {
      try {
        const res = await Store.syncStoreToLaravel(shop.id);
        toast(`Synced ${res.synced_count} products & ${res.pushedCount} queued ops to Laravel API!`);
        renderApp();
      } catch (err) {
        toast(err.message, 'warn');
      }
      return;
    }
    if (act === 'export-backup') {
      const json = Store.exportBackup(shop.id);
      const blob = new Blob([json], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `${shop.slug}-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      toast('Backup JSON downloaded');
      return;
    }
    if (act === 'delete-shop') {
      if (confirm(`Permanently delete "${shop.name}" and all its local bills/inventory from this browser?`)) {
        Store.deleteShop(shop.id);
        toast('Pasal deleted');
        renderApp();
      }
      return;
    }

    // Row actions
    const editProd = e.target.closest('[data-edit-product]');
    if (editProd) {
      const p = shop.products.find((x) => x.id === editProd.dataset.editProduct);
      if (p) openProductModal(shop, p);
      return;
    }
    const barProd = e.target.closest('[data-barcode-product]');
    if (barProd) {
      const p = shop.products.find((x) => x.id === barProd.dataset.barcodeProduct);
      if (p) openBarcodeModal(shop, p);
      return;
    }
    const toggleActive = e.target.closest('[data-toggle-active]');
    if (toggleActive) {
      Store.toggleProductField(shop.id, toggleActive.dataset.toggleActive, 'isActive');
      renderApp();
      return;
    }
    const viewBill = e.target.closest('[data-view-bill]');
    if (viewBill) {
      const s = shop.sales.find((x) => x.id === viewBill.dataset.viewBill);
      if (s) openReceiptModal(s);
      return;
    }
    const cancelBill = e.target.closest('[data-cancel-bill]');
    if (cancelBill) {
      if (confirm('Cancel this bill? Stock and Udhaar balance will be reversed automatically.')) {
        Store.cancelSale(shop.id, cancelBill.dataset.cancelBill);
        toast('Bill cancelled and stock reversed');
        renderApp();
      }
      return;
    }
    const adjBtn = e.target.closest('[data-adjust-stock]');
    if (adjBtn) { openAdjustModal(shop, adjBtn.dataset.adjustStock); return; }

    const selCust = e.target.closest('[data-select-customer]');
    if (selCust) {
      e.preventDefault();
      ui.selectedCustomerId = selCust.dataset.selectCustomer;
      renderApp();
      return;
    }
    const payCust = e.target.closest('[data-pay-customer]');
    if (payCust) {
      const c = shop.customers.find((x) => x.id === payCust.dataset.payCustomer);
      if (c) openPayCustomerModal(shop, c);
      return;
    }
    const delExp = e.target.closest('[data-del-expense]');
    if (delExp) {
      Store.deleteExpense(shop.id, delExp.dataset.delExpense);
      toast('Expense removed');
      renderApp();
      return;
    }
    const payDue = e.target.closest('[data-pay-due]');
    if (payDue) {
      const d = shop.supplierDues.find((x) => x.id === payDue.dataset.payDue);
      if (d) openPayDueModal(shop, d);
      return;
    }
    const ordStatus = e.target.closest('[data-order-status]');
    if (ordStatus) {
      const [oid, st] = ordStatus.dataset.orderStatus.split(':');
      Store.updateOrderStatus(shop.id, oid, st);
      toast(`Order marked ${st}`);
      renderApp();
      return;
    }
    const fulfill = e.target.closest('[data-fulfill-order]');
    if (fulfill) {
      const [oid, pay] = fulfill.dataset.fulfillOrder.split(':');
      try {
        const res = Store.fulfillOnlineOrder(shop.id, oid, pay);
        toast(`Order fulfilled → Bill ${res.sale?.billNumber} created & stock deducted!`);
        renderApp();
        if (res.sale) openReceiptModal(res.sale);
      } catch (err) {
        toast(err.message, 'err');
      }
      return;
    }
  });

  // Delegated input & change handlers
  document.addEventListener('input', (e) => {
    if (e.target.id === 'pos-search') { ui.posQuery = e.target.value; renderApp(); document.getElementById('pos-search')?.focus(); return; }
    if (e.target.id === 'pos-discount') { ui.posDiscount = Number(e.target.value || 0); renderApp(); return; }
    if (e.target.id === 'pos-note') { ui.posNote = e.target.value; return; }
    if (e.target.id === 'prod-search') { ui.prodQuery = e.target.value; renderApp(); document.getElementById('prod-search')?.focus(); return; }
    if (e.target.id === 'bills-search') { ui.billQuery = e.target.value; renderApp(); document.getElementById('bills-search')?.focus(); return; }
  });

  document.addEventListener('keydown', (e) => {
    // Pressing Enter in POS search matches exact barcode or single filtered item
    if (e.target.id === 'pos-search' && e.key === 'Enter') {
      e.preventDefault();
      const shop = Store.getSession()?.activeShop;
      if (!shop) return;
      const q = e.target.value.trim().toLowerCase();
      if (!q) return;
      const byBarcode = (shop.products || []).find((p) => p.isActive && p.barcode && p.barcode.toLowerCase() === q);
      if (byBarcode) {
        addToCart(shop, byBarcode.id);
        ui.posQuery = '';
        renderApp();
        toast(`Added ${byBarcode.name} by barcode`);
      }
    }
  });

  document.addEventListener('change', (e) => {
    const session = Store.getSession();
    const shop = session?.activeShop;

    if (e.target.id === 'input-import-backup' && session) {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const restored = Store.importBackup(session.user.id, reader.result);
          toast(`Restored backup as "${restored.name}"`);
          renderApp();
        } catch (err) {
          toast(err.message, 'err');
        }
      };
      reader.readAsText(file);
      return;
    }

    if (!shop) return;
    if (e.target.id === 'pos-customer') { ui.posCustomerId = e.target.value; renderApp(); return; }
    if (e.target.id === 'toggle-show-inactive') { ui.showInactive = e.target.checked; renderApp(); return; }
    if (e.target.dataset.toggleOnline) {
      Store.toggleProductField(shop.id, e.target.dataset.toggleOnline, 'isVisibleOnline');
      toast('Online store listing updated');
      renderApp();
      return;
    }
    if (e.target.dataset.cartQty) {
      const line = ui.cart.find((l) => l.productId === e.target.dataset.cartQty);
      const val = parseFloat(e.target.value);
      if (line && Number.isFinite(val) && val > 0) line.qty = Store.round3(val);
      renderApp();
      return;
    }
  });

  // Delegated form submissions (modals + settings)
  document.addEventListener('submit', async (e) => {
    const form = e.target;
    const session = Store.getSession();
    const shop = session?.activeShop;

    if (form.id === 'form-demo-google-custom') {
      e.preventDefault();
      try {
        const res = await Store.continueWithGoogle({
          demo: true,
          name: document.getElementById('dg-name').value,
          email: document.getElementById('dg-email').value,
        });
        closeModal();
        toast(`Signed in with Google as ${res.user.name}`);
        renderApp();
      } catch (err) {
        toast(err.message, 'err');
      }
      return;
    }

    if (!shop) return;
    const fd = new FormData(form);

    try {
      if (form.id === 'form-product') {
        e.preventDefault();
        Store.upsertProduct(shop.id, {
          id: fd.get('id') || null,
          name: fd.get('name'),
          nameNe: fd.get('nameNe'),
          buyPrice: fd.get('buyPrice'),
          sellPrice: fd.get('sellPrice'),
          stockQty: fd.get('stockQty'),
          unit: fd.get('unit'),
          lowStockLevel: fd.get('lowStockLevel'),
          category: fd.get('category'),
          barcode: fd.get('barcode'),
          imagePath: fd.get('imagePath'),
          isLoose: fd.get('isLoose') === 'on',
          isVisibleOnline: fd.get('isVisibleOnline') === 'on',
        });
        closeModal();
        toast('Product saved');
        renderApp();
      } else if (form.id === 'form-loose-import') {
        e.preventDefault();
        const checkedSlugs = fd.getAll('pick');
        if (!checkedSlugs.length) return toast('Select at least one loose item.', 'warn');
        const itemsToAdd = (window.HAMROPASAL_ITEMS || [])
          .filter((i) => checkedSlugs.includes(i.slug))
          .map((i) => ({
            ...i,
            buyPrice: parseFloat(document.querySelector(`[data-lp-buy="${i.slug}"]`)?.value || i.price * 0.82),
            sellPrice: parseFloat(document.querySelector(`[data-lp-sell="${i.slug}"]`)?.value || i.price),
          }));
        const added = Store.importLooseItems(shop.id, itemsToAdd);
        closeModal();
        toast(`Imported ${added} loose item(s) into your Pasal!`);
        renderApp();
      } else if (form.id === 'form-purchase') {
        e.preventDefault();
        Store.recordPurchase(shop.id, {
          supplier: fd.get('supplier'),
          amountPaid: fd.get('amountPaid'),
          updateBuyPrice: fd.get('updateBuyPrice') === 'on',
          note: fd.get('note'),
          items: [{ productId: fd.get('productId'), qty: fd.get('qty'), buyPrice: fd.get('buyPrice') }],
        });
        closeModal();
        toast('Purchase recorded & stock increased');
        renderApp();
      } else if (form.id === 'form-adjust-stock') {
        e.preventDefault();
        Store.adjustStock(shop.id, {
          productId: fd.get('productId'),
          delta: fd.get('delta'),
          reason: fd.get('reason'),
          note: fd.get('note'),
        });
        closeModal();
        toast('Stock adjusted');
        renderApp();
      } else if (form.id === 'form-customer') {
        e.preventDefault();
        const cus = Store.upsertCustomer(shop.id, {
          name: fd.get('name'),
          phone: fd.get('phone'),
          openingBalance: fd.get('openingBalance'),
          creditLimit: fd.get('creditLimit'),
        });
        ui.selectedCustomerId = cus.id;
        ui.posCustomerId = cus.id;
        closeModal();
        toast(`Customer "${cus.name}" added`);
        renderApp();
      } else if (form.id === 'form-udhaar-pay') {
        e.preventDefault();
        Store.recordUdhaarPayment(shop.id, fd.get('customerId'), fd.get('amount'), fd.get('note'));
        closeModal();
        toast('Payment recorded & ledger updated');
        renderApp();
      } else if (form.id === 'form-expense') {
        e.preventDefault();
        Store.addExpense(shop.id, {
          category: fd.get('category'),
          amount: fd.get('amount'),
          expenseDate: fd.get('expenseDate'),
          note: fd.get('note'),
        });
        closeModal();
        toast('Expense recorded');
        renderApp();
      } else if (form.id === 'form-due') {
        e.preventDefault();
        Store.addSupplierDue(shop.id, {
          supplier: fd.get('supplier'),
          amountOwed: fd.get('amountOwed'),
          note: fd.get('note'),
        });
        closeModal();
        toast('Supplier due saved');
        renderApp();
      } else if (form.id === 'form-pay-due') {
        e.preventDefault();
        Store.paySupplierDue(shop.id, fd.get('dueId'), fd.get('amount'));
        closeModal();
        toast('Supplier payment recorded');
        renderApp();
      } else if (form.id === 'form-shop-settings') {
        e.preventDefault();
        Store.updateShopProfile(shop.id, {
          name: fd.get('name'),
          ownerName: fd.get('ownerName'),
          phone: fd.get('phone'),
          address: fd.get('address'),
          languageCode: fd.get('languageCode'),
          currencySymbol: fd.get('currencySymbol'),
          panNumber: fd.get('panNumber'),
          vatNumber: fd.get('vatNumber'),
          billPrefix: fd.get('billPrefix'),
          nextBillNumber: fd.get('nextBillNumber'),
          vatPercent: fd.get('vatPercent'),
          plan: fd.get('plan'),
        });
        toast('Shop & billing settings saved');
        renderApp();
      } else if (form.id === 'form-cloud-config') {
        e.preventDefault();
        window.HamroConfig.save({
          GOOGLE_CLIENT_ID: fd.get('GOOGLE_CLIENT_ID'),
          API_BASE_URL: fd.get('API_BASE_URL'),
          ALLOW_DEMO_GOOGLE: fd.get('ALLOW_DEMO_GOOGLE') === 'on',
        });
        toast('Cloud & Google settings saved');
        renderApp();
      }
    } catch (err) {
      toast(err.message, 'err');
    }
  });

  // Live cross-tab update when a customer submits an online order on store.html
  window.addEventListener('storage', (e) => {
    if (e.key === 'hamropasal_owner_db_v1') {
      renderApp();
    }
  });

  renderApp();
})();
