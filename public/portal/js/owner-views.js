/**
 * Hamro Pasal / Hamro Dukan — Owner Portal View Renderers
 * Pure HTML template generators for all 10 shopkeeper modules, thermal receipts,
 * barcode labels, and localized WhatsApp messages.
 */
(() => {
  const esc = (s) => String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

  const fmtMoney = (shop, amount) => {
    const sym = shop?.currencySymbol || '₹';
    const num = Number(amount || 0);
    return `${sym}${num.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  const fmtQty = (q) => {
    const num = Number(q || 0);
    return Number.isInteger(num) ? String(num) : String(Number(num.toFixed(3)));
  };

  const fmtDate = (iso) => {
    if (!iso) return '';
    return new Date(iso).toLocaleString('en-IN', {
      day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
    });
  };

  const storePublicUrl = (shop) => {
    return new URL(`store.html?owner=${encodeURIComponent(shop.slug)}`, window.location.href).href;
  };

  function buildReceiptText(sale) {
    const sym = sale.currencySnapshot || '₹';
    const money = (v) => `${sym}${Number(v || 0).toFixed(2)}`;
    const lines = [];
    lines.push((sale.shopNameSnapshot || 'HAMRO PASAL').toUpperCase());
    if (sale.shopAddressSnapshot) lines.push(sale.shopAddressSnapshot);
    if (sale.shopPhoneSnapshot) lines.push(`Tel: ${sale.shopPhoneSnapshot}`);
    if (sale.panNumberSnapshot) lines.push(`PAN: ${sale.panNumberSnapshot}`);
    if (sale.vatNumberSnapshot) lines.push(`VAT: ${sale.vatNumberSnapshot}`);
    lines.push('--------------------------------');
    lines.push(`Bill: ${sale.billNumber}   [${String(sale.paymentType).toUpperCase()}]`);
    lines.push(fmtDate(sale.soldAt));
    if (sale.customerName) lines.push(`Customer: ${sale.customerName}`);
    if (sale.status === 'cancelled') lines.push('*** STATUS: CANCELLED ***');
    lines.push('--------------------------------');
    for (const item of sale.items || []) {
      lines.push(item.productName);
      lines.push(`  ${fmtQty(item.qty)} ${item.unit} x ${money(item.sellPrice)} = ${money(item.lineTotal)}`);
    }
    lines.push('--------------------------------');
    lines.push(`Subtotal:  ${money(sale.subtotal ?? sale.total)}`);
    if (sale.discount > 0) lines.push(`Discount: -${money(sale.discount)}`);
    if (sale.vatPercentSnapshot > 0) {
      lines.push(`Taxable:   ${money(sale.taxableAmount)}`);
      lines.push(`VAT (${fmtQty(sale.vatPercentSnapshot)}%): ${money(sale.vatAmount)}`);
    }
    lines.push(`TOTAL:     ${money(sale.total)}`);
    lines.push('--------------------------------');
    lines.push('Thank you! Visit again.');
    return lines.join('\n');
  }

  function buildUdhaarReminderUrl(shop, customer) {
    const amt = fmtMoney(shop, customer.balance);
    const lang = shop.languageCode || 'en';
    let msg = `Hello ${customer.name}, polite reminder from ${shop.name}: your outstanding udhaar balance is ${amt}. Thank you.`;
    if (lang === 'hi') {
      msg = `नमस्ते ${customer.name} जी, ${shop.name} से याद दिलाना है कि आपका बाकी ${amt} है। धन्यवाद।`;
    } else if (lang === 'ne') {
      msg = `नमस्ते ${customer.name}, ${shop.name} बाट सम्झाउन चाहन्छौं — तपाईंको बाँकी ${amt} छ। धन्यवाद।`;
    }
    const phone = String(customer.phone || '').replace(/\D+/g, '');
    return `https://wa.me/${phone}?text=${encodeURIComponent(msg)}`;
  }

  function buildWholesalerListUrl(shop, lowItems) {
    const header = `📦 *Restock List — ${shop.name}*\n${new Date().toLocaleDateString('en-IN')}\n\n`;
    const body = lowItems.map((p, i) => `${i + 1}. ${p.name} (Left: ${fmtQty(p.stockQty)} ${p.unit})`).join('\n');
    return `https://wa.me/?text=${encodeURIComponent(header + body)}`;
  }

  function renderBarcodeSvg(code) {
    const str = String(code || 'HP000000');
    let bars = '';
    let x = 10;
    for (let i = 0; i < str.length; i++) {
      const ch = str.charCodeAt(i);
      for (let b = 0; b < 7; b++) {
        const w = ((ch >> b) & 1) ? 3 : 1.5;
        if (b % 2 === 0) bars += `<rect x="${x}" y="8" width="${w}" height="64" fill="#111" />`;
        x += w + 1.2;
      }
      x += 2;
    }
    return `<svg viewBox="0 0 ${Math.ceil(x + 10)} 96" width="100%" height="96" xmlns="http://www.w3.org/2000/svg">
      <rect width="100%" height="96" fill="#fff"/>
      ${bars}
      <text x="50%" y="88" text-anchor="middle" font-family="monospace" font-size="13" font-weight="700" fill="#111">${esc(str)}</text>
    </svg>`;
  }

  function productThumb(p) {
    if (p.imagePath) {
      return `<img class="thumb-sm" src="${esc(p.imagePath)}" alt="${esc(p.name)}">`;
    }
    return `<div class="thumb-sm">${esc((p.name || 'P').slice(0, 2).toUpperCase())}</div>`;
  }

  // ==================== 1. DASHBOARD ====================
  function renderDashboard(shop, stats, ui) {
    const recentBills = (shop.sales || []).slice(0, 6);
    return `
      ${shop.storePaused ? `<div class="alert-banner alert-danger"><span>⏸️ Your Online Storefront is currently paused.</span><button class="btn btn-sm btn-outline" data-action="toggle-pause">Resume Store</button></div>` : ''}
      ${stats.lowStockItems.length ? `<div class="alert-banner alert-warn"><span>⚠️ <strong>${stats.lowStockItems.length} item(s)</strong> are low or out of stock — check "What to buy tomorrow".</span><button class="btn btn-sm btn-outline" data-goto="stock">View Low Stock →</button></div>` : ''}
      ${stats.pendingOrdersCount ? `<div class="alert-banner alert-info"><span>🛍️ <strong>${stats.pendingOrdersCount} online order(s)</strong> waiting to be packed or fulfilled.</span><button class="btn btn-sm" data-goto="store">Manage Orders →</button></div>` : ''}

      <div class="filter-row">
        ${[
          ['today', 'Today'],
          ['yesterday', 'Yesterday'],
          ['week', 'This Week'],
          ['month', 'This Month'],
          ['all', 'All Time'],
        ].map(([k, label]) => `<button class="chip-btn ${ui.dashFilter === k ? 'active' : ''}" data-dash-filter="${k}">${label}</button>`).join('')}
        <input type="date" id="dash-from" value="${esc(ui.dashFrom || '')}" style="padding:6px 10px;border:1px solid var(--border);border-radius:9px;background:#fff;font-size:12.5px;">
        <input type="date" id="dash-to" value="${esc(ui.dashTo || '')}" style="padding:6px 10px;border:1px solid var(--border);border-radius:9px;background:#fff;font-size:12.5px;">
        <button class="chip-btn ${ui.dashFilter === 'custom' ? 'active' : ''}" data-dash-filter="custom">Apply Range</button>
      </div>

      <div class="kpi-grid">
        <div class="kpi-card" data-goto="bills">
          <div class="kpi-label">Total Sales (${stats.salesCount} bills)</div>
          <div class="kpi-val">${fmtMoney(shop, stats.salesTotal)}</div>
          <div class="kpi-sub">Completed counter &amp; online sales</div>
        </div>
        <div class="kpi-card" data-goto="reports">
          <div class="kpi-label">Net Profit</div>
          <div class="kpi-val success">${fmtMoney(shop, stats.netProfit)}</div>
          <div class="kpi-sub">Gross: ${fmtMoney(shop, stats.grossProfit)} · Exp: ${fmtMoney(shop, stats.expensesTotal)}</div>
        </div>
        <div class="kpi-card" data-goto="udhaar">
          <div class="kpi-label">To Collect (Udhaar)</div>
          <div class="kpi-val saffron">${fmtMoney(shop, stats.toCollect)}</div>
          <div class="kpi-sub">${(shop.customers || []).filter((c) => c.balance > 0).length} customer(s) owe</div>
        </div>
        <div class="kpi-card" data-goto="expenses">
          <div class="kpi-label">To Pay (Suppliers)</div>
          <div class="kpi-val danger">${fmtMoney(shop, stats.toPay)}</div>
          <div class="kpi-sub">${(shop.supplierDues || []).filter((d) => d.amountOwed > 0).length} unpaid due(s)</div>
        </div>
      </div>

      <div class="split-bar">
        <div class="split-cell"><span>💵 Cash Sales</span><strong>${fmtMoney(shop, stats.cashTotal)}</strong></div>
        <div class="split-cell"><span>📱 Online / QR</span><strong>${fmtMoney(shop, stats.onlineTotal)}</strong></div>
        <div class="split-cell"><span>📒 Udhaar (Credit)</span><strong style="color:var(--saffron-brand);">${fmtMoney(shop, stats.udhaarTotal)}</strong></div>
      </div>

      <div class="two-col">
        <div class="card">
          <div class="card-head">
            <h3>Recent Bills</h3>
            <button class="btn btn-sm btn-outline" data-goto="bills">View All →</button>
          </div>
          ${recentBills.length ? `<div class="table-wrap"><table class="data-table">
            <thead><tr><th>Bill #</th><th>Payment</th><th>Total</th><th>Profit</th><th></th></tr></thead>
            <tbody>
              ${recentBills.map((s) => `<tr>
                <td><strong>${esc(s.billNumber)}</strong><div style="font-size:11.5px;color:var(--muted);">${fmtDate(s.soldAt)}</div></td>
                <td><span class="tag ${s.status === 'cancelled' ? 'red' : s.paymentType === 'udhaar' ? 'amber' : 'teal'}">${esc(s.status === 'cancelled' ? 'Cancelled' : s.paymentType.toUpperCase())}</span></td>
                <td><strong>${fmtMoney(shop, s.total)}</strong></td>
                <td style="color:var(--success);font-weight:700;">${s.status === 'cancelled' ? '—' : fmtMoney(shop, s.profit)}</td>
                <td><button class="btn btn-sm btn-outline" data-view-bill="${s.id}">Receipt</button></td>
              </tr>`).join('')}
            </tbody>
          </table></div>` : `<div class="empty-box"><strong>No bills recorded yet</strong>Start your first counter sale to see live profit immediately.<div style="margin-top:12px;"><button class="btn btn-saffron" data-goto="pos">+ Create First Bill</button></div></div>`}
        </div>

        <div class="card">
          <div class="card-head">
            <h3>Quick Actions</h3>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:16px;">
            <button class="btn btn-saffron" data-goto="pos">🧾 New Counter Bill</button>
            <button class="btn" data-action="open-product-modal">+ Add Product</button>
            <button class="btn btn-outline" data-action="open-loose-picker">🌾 Import Loose Items</button>
            <button class="btn btn-outline" data-action="open-purchase-modal">🚚 Record Purchase</button>
            <button class="btn btn-outline" data-action="open-customer-modal">📒 Add Udhaar Customer</button>
            <button class="btn btn-wa" data-goto="store">🛍️ Share Online Store</button>
          </div>
          <div style="padding-top:12px;border-top:1px solid var(--border);font-size:13px;color:var(--muted);">
            <strong>Storefront URL:</strong><br>
            <a href="${esc(storePublicUrl(shop))}" target="_blank" style="color:var(--teal);word-break:break-all;font-weight:700;">${esc(storePublicUrl(shop))}</a>
          </div>
        </div>
      </div>
    `;
  }

  // ==================== 2. POS / COUNTER BILLING ====================
  function renderPos(shop, ui) {
    const activeProducts = (shop.products || []).filter((p) => p.isActive);
    const q = (ui.posQuery || '').trim().toLowerCase();
    const cat = ui.posCat || 'all';
    const categories = Array.from(new Set(activeProducts.map((p) => p.category || 'General'))).sort();

    const filtered = activeProducts.filter((p) => {
      const catOk = cat === 'all' || (p.category || 'General') === cat;
      const hay = `${p.name} ${p.nameNe || ''} ${p.barcode || ''} ${p.category || ''} ${p.keywords || ''}`.toLowerCase();
      return catOk && (!q || hay.includes(q));
    });

    const cart = ui.cart || [];
    const subtotal = cart.reduce((sum, l) => sum + Number(l.sellPrice) * Number(l.qty), 0);
    const discount = Math.max(0, Number(ui.posDiscount || 0));
    const taxable = Math.max(0, subtotal - discount);
    const vatPct = Number(shop.vatPercent || 0);
    const vatAmt = vatPct > 0 ? (taxable * vatPct) / 100 : 0;
    const grandTotal = taxable + vatAmt;

    const selectedCustomer = (shop.customers || []).find((c) => c.id === ui.posCustomerId);
    const creditWarning = ui.posPayment === 'udhaar' && selectedCustomer?.creditLimit != null
      && (Number(selectedCustomer.balance || 0) + grandTotal) > Number(selectedCustomer.creditLimit);

    return `
      <div class="pos-layout">
        <div class="card">
          <div class="card-head">
            <h3>Select Products (No Camera Needed — Search or Type Barcode)</h3>
            <button class="btn btn-sm btn-outline" data-action="open-product-modal">+ Quick Product</button>
          </div>
          <div style="display:flex;gap:8px;margin-bottom:10px;flex-wrap:wrap;">
            <input type="search" id="pos-search" value="${esc(ui.posQuery || '')}" placeholder="Search item name, Nepali/Hindi alias, or type barcode & press Enter…" style="flex:1;min-width:220px;padding:11px 13px;border:1.5px solid var(--border);border-radius:11px;font-size:14px;">
          </div>
          <div class="filter-row" style="margin-bottom:6px;">
            <button class="chip-btn ${cat === 'all' ? 'active' : ''}" data-pos-cat="all">All (${activeProducts.length})</button>
            ${categories.map((c) => `<button class="chip-btn ${cat === c ? 'active' : ''}" data-pos-cat="${esc(c)}">${esc(c)}</button>`).join('')}
          </div>
          ${filtered.length ? `<div class="pos-grid">
            ${filtered.map((p) => `
              <button type="button" class="pos-tile" data-pos-add="${p.id}">
                ${p.imagePath ? `<img src="${esc(p.imagePath)}" alt="${esc(p.name)}">` : `<div style="height:68px;display:grid;place-items:center;background:var(--bg);border-radius:8px;font-weight:800;color:var(--teal);">${esc(p.name.slice(0, 2).toUpperCase())}</div>`}
                <div class="pos-tile-name">${esc(p.name)}</div>
                <div class="pos-tile-price">${fmtMoney(shop, p.sellPrice)} <span style="font-size:11.5px;color:var(--muted);font-weight:600;">/ ${esc(p.unit)}</span></div>
                <div class="pos-tile-stock">${Number(p.stockQty) <= (p.lowStockLevel ?? 0) ? `<span style="color:var(--danger);font-weight:700;">Stock: ${fmtQty(p.stockQty)} ${esc(p.unit)}</span>` : `Stock: ${fmtQty(p.stockQty)} ${esc(p.unit)}`}</div>
              </button>`).join('')}
          </div>` : `<div class="empty-box"><strong>No matching products</strong>Add a new product or import from the 40-item loose catalog.</div>`}
        </div>

        <div class="card bill-panel">
          <div class="card-head">
            <h3>Current Bill (${esc(shop.billPrefix || 'INV')}-${String(shop.nextBillNumber || 1).padStart(4, '0')})</h3>
            ${cart.length ? `<button class="btn btn-sm btn-outline" data-action="pos-clear">Clear</button>` : ''}
          </div>

          ${cart.length ? `<div>
            ${cart.map((l) => `
              <div class="cart-line-row">
                <div>
                  <strong style="font-size:13.5px;">${esc(l.name)}</strong>
                  <div style="font-size:12px;color:var(--muted);">${fmtMoney(shop, l.sellPrice)} / ${esc(l.unit)}</div>
                </div>
                <div class="qty-inline">
                  <button type="button" data-cart-dec="${l.productId}">−</button>
                  <input type="number" step="${l.isLoose ? '0.25' : '1'}" min="0.01" value="${fmtQty(l.qty)}" data-cart-qty="${l.productId}">
                  <button type="button" data-cart-inc="${l.productId}">+</button>
                </div>
                <div style="text-align:right;min-width:74px;">
                  <strong>${fmtMoney(shop, Number(l.sellPrice) * Number(l.qty))}</strong>
                </div>
              </div>`).join('')}
          </div>` : `<div class="empty-box" style="padding:26px 10px;"><strong>Bill is empty</strong>Click products on the left or type a barcode and press Enter.</div>`}

          <div style="margin-top:14px;padding-top:12px;border-top:1px solid var(--border);">
            <div class="form-grid">
              <div class="field"><label>Discount (${esc(shop.currencySymbol)})</label><input id="pos-discount" type="number" min="0" step="0.5" value="${esc(ui.posDiscount || 0)}"></div>
              <div class="field"><label>Note (optional)</label><input id="pos-note" value="${esc(ui.posNote || '')}" placeholder="Counter note"></div>
            </div>

            <div style="font-size:12.5px;font-weight:700;color:var(--muted);margin-bottom:6px;">Payment Method</div>
            <div class="pay-methods">
              <button type="button" class="pay-btn ${ui.posPayment === 'cash' ? 'active' : ''}" data-pos-pay="cash">💵 Cash</button>
              <button type="button" class="pay-btn ${ui.posPayment === 'online' ? 'active' : ''}" data-pos-pay="online">📱 Online</button>
              <button type="button" class="pay-btn ${ui.posPayment === 'udhaar' ? 'active' : ''}" data-pos-pay="udhaar">📒 Udhaar</button>
            </div>

            ${ui.posPayment === 'udhaar' ? `
              <div class="field">
                <label>Select Udhaar Customer *</label>
                <div style="display:flex;gap:8px;">
                  <select id="pos-customer" style="flex:1;">
                    <option value="">-- Choose Customer --</option>
                    ${(shop.customers || []).map((c) => `<option value="${c.id}" ${c.id === ui.posCustomerId ? 'selected' : ''}>${esc(c.name)} (${esc(c.phone || 'No phone')}) — Bal: ${fmtMoney(shop, c.balance)}</option>`).join('')}
                  </select>
                  <button type="button" class="btn btn-sm btn-outline" data-action="open-customer-modal">+ New</button>
                </div>
              </div>
              ${creditWarning ? `<div class="alert-banner alert-warn">⚠️ This bill exceeds ${esc(selectedCustomer.name)}'s credit limit (${fmtMoney(shop, selectedCustomer.creditLimit)}). You may still proceed.</div>` : ''}
            ` : ''}

            <div style="display:grid;gap:5px;font-size:13.5px;margin:12px 0;padding:12px;border-radius:12px;background:var(--bg);">
              <div style="display:flex;justify-content:space-between;"><span>Subtotal</span><strong>${fmtMoney(shop, subtotal)}</strong></div>
              ${discount > 0 ? `<div style="display:flex;justify-content:space-between;color:var(--danger);"><span>Discount</span><strong>-${fmtMoney(shop, discount)}</strong></div>` : ''}
              ${vatPct > 0 ? `<div style="display:flex;justify-content:space-between;"><span>VAT (${fmtQty(vatPct)}%)</span><strong>${fmtMoney(shop, vatAmt)}</strong></div>` : ''}
              <div style="display:flex;justify-content:space-between;font-size:18px;padding-top:6px;border-top:1px solid var(--border);color:var(--teal);">
                <strong>Grand Total</strong><strong>${fmtMoney(shop, grandTotal)}</strong>
              </div>
            </div>

            <button type="button" id="btn-complete-sale" class="btn btn-saffron" style="width:100%;padding:14px;" ${cart.length ? '' : 'disabled'}>
              Complete Sale &amp; Generate Bill →
            </button>
          </div>
        </div>
      </div>
    `;
  }

  // ==================== 3. PRODUCTS & ONLINE LISTINGS ====================
  function renderProducts(shop, ui) {
    const q = (ui.prodQuery || '').trim().toLowerCase();
    const showInactive = Boolean(ui.showInactive);
    const list = (shop.products || []).filter((p) => {
      if (!showInactive && !p.isActive) return false;
      const hay = `${p.name} ${p.nameNe || ''} ${p.barcode || ''} ${p.category || ''} ${p.keywords || ''}`.toLowerCase();
      return !q || hay.includes(q);
    });
    const onlineCount = (shop.products || []).filter((p) => p.isActive && p.isVisibleOnline).length;
    const activeCount = (shop.products || []).filter((p) => p.isActive).length;
    const limit = window.HamroConfig.get().FREE_PRODUCT_LIMIT || 50;

    return `
      <div class="card">
        <div class="card-head">
          <div>
            <h3>Inventory &amp; Online Store Listings (${activeCount}${shop.plan === 'free' ? ` / ${limit} Free` : ''} active · ${onlineCount} listed online)</h3>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button class="btn btn-sm btn-outline" data-action="open-loose-picker">🌾 Import from 40 Loose Items</button>
            <button class="btn btn-sm btn-saffron" data-action="open-product-modal">+ Add New Product</button>
          </div>
        </div>

        <div style="display:flex;gap:10px;align-items:center;margin-bottom:14px;flex-wrap:wrap;">
          <input type="search" id="prod-search" value="${esc(ui.prodQuery || '')}" placeholder="Search products by name, category, Nepali alias, or barcode…" style="flex:1;min-width:220px;padding:10px 12px;border:1px solid var(--border);border-radius:10px;">
          <label style="display:flex;align-items:center;gap:6px;font-size:13px;font-weight:600;cursor:pointer;">
            <input type="checkbox" id="toggle-show-inactive" ${showInactive ? 'checked' : ''}> Show deactivated
          </label>
        </div>

        ${list.length ? `<div class="table-wrap"><table class="data-table">
          <thead>
            <tr>
              <th>Product</th>
              <th>Buy / Sell</th>
              <th>Margin</th>
              <th>Stock</th>
              <th>Online Listing</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            ${list.map((p) => {
              const profit = Number(p.sellPrice) - Number(p.buyPrice);
              const isLow = Number(p.stockQty) <= (p.lowStockLevel ?? 0);
              return `<tr style="${p.isActive ? '' : 'opacity:0.55;'}">
                <td>
                  <div style="display:flex;align-items:center;gap:10px;">
                    ${productThumb(p)}
                    <div>
                      <strong>${esc(p.name)}</strong> ${p.isLoose ? '<span class="tag teal">Loose</span>' : '<span class="tag">Packaged</span>'}
                      <div style="font-size:12px;color:var(--muted);">${esc(p.category || 'General')}${p.barcode ? ` · #${esc(p.barcode)}` : ''}</div>
                    </div>
                  </div>
                </td>
                <td>
                  <div style="font-size:12px;color:var(--muted);">Buy: ${fmtMoney(shop, p.buyPrice)}</div>
                  <strong>Sell: ${fmtMoney(shop, p.sellPrice)} / ${esc(p.unit)}</strong>
                </td>
                <td>
                  <span class="tag ${profit < 0 ? 'red' : 'green'}">${profit < 0 ? 'Loss ' : '+'}${fmtMoney(shop, profit)}</span>
                </td>
                <td>
                  <span class="tag ${isLow ? 'red' : 'green'}">${fmtQty(p.stockQty)} ${esc(p.unit)}</span>
                </td>
                <td>
                  <label class="switch" title="Show on public Online Storefront">
                    <input type="checkbox" data-toggle-online="${p.id}" ${p.isVisibleOnline ? 'checked' : ''} ${p.isActive ? '' : 'disabled'}>
                    <span class="slider"></span>
                  </label>
                </td>
                <td>
                  <div style="display:flex;gap:6px;flex-wrap:wrap;">
                    <button class="btn btn-sm btn-outline" data-edit-product="${p.id}">Edit</button>
                    <button class="btn btn-sm btn-outline" data-barcode-product="${p.id}">Barcode</button>
                    <button class="btn btn-sm btn-outline" data-toggle-active="${p.id}">${p.isActive ? 'Deactivate' : 'Restore'}</button>
                  </div>
                </td>
              </tr>`;
            }).join('')}
          </tbody>
        </table></div>` : `<div class="empty-box"><strong>No products yet</strong>Add your own products or import popular kirana staples from our 40-item illustrated loose catalog.<div style="margin-top:12px;display:flex;gap:8px;justify-content:center;"><button class="btn btn-saffron" data-action="open-product-modal">+ Add Product</button><button class="btn btn-outline" data-action="open-loose-picker">🌾 Import Loose Items</button></div></div>`}
      </div>
    `;
  }

  // ==================== 4. BILLS HISTORY ====================
  function renderBills(shop, ui) {
    const q = (ui.billQuery || '').trim().toLowerCase();
    const sales = (shop.sales || []).filter((s) => {
      const hay = `${s.billNumber} ${s.customerName || ''} ${s.paymentType} ${s.status} ${(s.items || []).map((i) => i.productName).join(' ')}`.toLowerCase();
      return !q || hay.includes(q);
    });

    return `
      <div class="card">
        <div class="card-head">
          <h3>Bills History (${sales.length})</h3>
          <button class="btn btn-sm btn-saffron" data-goto="pos">+ New Bill</button>
        </div>
        <div class="field">
          <input type="search" id="bills-search" value="${esc(ui.billQuery || '')}" placeholder="Search by bill number (e.g. INV-0001), customer, item, or payment mode…">
        </div>
        ${sales.length ? `<div class="table-wrap"><table class="data-table">
          <thead><tr><th>Bill #</th><th>Date</th><th>Items</th><th>Payment</th><th>Total</th><th>Profit</th><th>Actions</th></tr></thead>
          <tbody>
            ${sales.map((s) => `<tr>
              <td><strong>${esc(s.billNumber)}</strong>${s.status === 'cancelled' ? ' <span class="tag red">Cancelled</span>' : ''}</td>
              <td style="font-size:12.5px;color:var(--muted);">${fmtDate(s.soldAt)}</td>
              <td>${(s.items || []).length} item(s)${s.customerName ? `<div style="font-size:12px;color:var(--muted);">${esc(s.customerName)}</div>` : ''}</td>
              <td><span class="tag ${s.paymentType === 'udhaar' ? 'amber' : 'teal'}">${esc(s.paymentType.toUpperCase())}</span></td>
              <td><strong>${fmtMoney(shop, s.total)}</strong></td>
              <td style="color:var(--success);font-weight:700;">${s.status === 'cancelled' ? '—' : fmtMoney(shop, s.profit)}</td>
              <td>
                <div style="display:flex;gap:6px;">
                  <button class="btn btn-sm btn-outline" data-view-bill="${s.id}">Print / Share</button>
                  ${s.status === 'done' ? `<button class="btn btn-sm btn-outline" style="color:var(--danger);" data-cancel-bill="${s.id}">Cancel</button>` : ''}
                </div>
              </td>
            </tr>`).join('')}
          </tbody>
        </table></div>` : `<div class="empty-box"><strong>No bills found</strong>Completed sales appear here with immutable PAN/VAT snapshots for reprinting or cancellation.</div>`}
      </div>
    `;
  }

  // ==================== 5. STOCK & PURCHASES ====================
  function renderStock(shop, stats) {
    const movements = (shop.stockMovements || []).slice(0, 25);
    const purchases = (shop.purchases || []).slice(0, 12);

    return `
      <div class="two-col">
        <div class="card">
          <div class="card-head">
            <h3>What to Buy Tomorrow (${stats.lowStockItems.length})</h3>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              ${stats.lowStockItems.length ? `<a class="btn btn-sm btn-wa" target="_blank" href="${esc(buildWholesalerListUrl(shop, stats.lowStockItems))}">Share on WhatsApp</a>` : ''}
              <button class="btn btn-sm btn-saffron" data-action="open-purchase-modal">+ Record Purchase</button>
            </div>
          </div>
          ${stats.lowStockItems.length ? `<div class="table-wrap"><table class="data-table">
            <thead><tr><th>Product</th><th>Current Stock</th><th>Alert Level</th><th></th></tr></thead>
            <tbody>
              ${stats.lowStockItems.map((p) => `<tr>
                <td><strong>${esc(p.name)}</strong><div style="font-size:12px;color:var(--muted);">Buy: ${fmtMoney(shop, p.buyPrice)} / ${esc(p.unit)}</div></td>
                <td><span class="tag red">${fmtQty(p.stockQty)} ${esc(p.unit)}</span></td>
                <td>${p.lowStockLevel != null ? `${fmtQty(p.lowStockLevel)} ${esc(p.unit)}` : '0 (default)'}</td>
                <td><button class="btn btn-sm btn-outline" data-adjust-stock="${p.id}">Adjust</button></td>
              </tr>`).join('')}
            </tbody>
          </table></div>` : `<div class="empty-box"><strong>All stocked up!</strong>No products are currently at or below their low-stock threshold.</div>`}
        </div>

        <div class="card">
          <div class="card-head">
            <h3>Manual Stock Adjustment</h3>
            <button class="btn btn-sm btn-outline" data-action="open-adjust-modal">+ Correct Stock</button>
          </div>
          <p style="font-size:13.5px;color:var(--muted);margin-bottom:14px;">Record damaged items, expired goods, returns, or physical count mismatches with a full audit log.</p>
          <h4 style="font-size:14px;margin-bottom:8px;">Recent Purchases (${purchases.length})</h4>
          ${purchases.length ? purchases.map((pur) => `
            <div style="padding:10px 0;border-bottom:1px solid var(--border);display:flex;justify-content:space-between;gap:10px;">
              <div>
                <strong>${esc(pur.supplier)}</strong>
                <div style="font-size:12px;color:var(--muted);">${fmtDate(pur.purchasedAt)} · ${(pur.items || []).length} item(s)</div>
              </div>
              <div style="text-align:right;">
                <strong>${fmtMoney(shop, pur.total)}</strong>
                <div style="font-size:12px;color:${pur.total > pur.amountPaid ? 'var(--danger)' : 'var(--success)'};">Paid: ${fmtMoney(shop, pur.amountPaid)}</div>
              </div>
            </div>`).join('') : `<p style="font-size:13px;color:var(--muted);">No wholesaler purchases recorded yet.</p>`}
        </div>
      </div>

      <div class="card" style="margin-top:16px;">
        <div class="card-head"><h3>Recent Stock Movements</h3></div>
        ${movements.length ? `<div class="table-wrap"><table class="data-table">
          <thead><tr><th>Date</th><th>Product</th><th>Change</th><th>Resulting Qty</th><th>Reason &amp; Note</th></tr></thead>
          <tbody>
            ${movements.map((m) => `<tr>
              <td style="font-size:12px;color:var(--muted);">${fmtDate(m.createdAt)}</td>
              <td><strong>${esc(m.productName)}</strong></td>
              <td><span class="tag ${m.delta >= 0 ? 'green' : 'amber'}">${m.delta >= 0 ? '+' : ''}${fmtQty(m.delta)}</span></td>
              <td>${fmtQty(m.resultingQty)}</td>
              <td><span class="tag">${esc(m.reason)}</span> ${esc(m.note || '')}</td>
            </tr>`).join('')}
          </tbody>
        </table></div>` : `<div class="empty-box">No stock movements logged yet.</div>`}
      </div>
    `;
  }

  // ==================== 6. UDHAAR / KHATA ====================
  function renderUdhaar(shop, stats, ui) {
    const customers = [...(shop.customers || [])].sort((a, b) => Number(b.balance || 0) - Number(a.balance || 0));
    const selected = customers.find((c) => c.id === ui.selectedCustomerId) || customers[0] || null;
    const ledger = selected ? (shop.ledgerEntries || []).filter((l) => l.customerId === selected.id) : [];

    return `
      <div class="alert-banner alert-warn" style="margin-bottom:16px;">
        <div><strong>Total Udhaar to Collect:</strong> <span style="font-size:18px;margin-left:6px;">${fmtMoney(shop, stats.toCollect)}</span></div>
        <button class="btn btn-sm btn-saffron" data-action="open-customer-modal">+ Add Customer</button>
      </div>

      <div class="two-col">
        <div class="card">
          <div class="card-head"><h3>Customers (${customers.length})</h3></div>
          ${customers.length ? `<div class="table-wrap"><table class="data-table">
            <thead><tr><th>Customer</th><th>Balance Owed</th><th>Actions</th></tr></thead>
            <tbody>
              ${customers.map((c) => `<tr style="${selected?.id === c.id ? 'background:var(--teal-soft);' : ''}">
                <td>
                  <a href="#" data-select-customer="${c.id}" style="font-weight:700;color:var(--ink);">${esc(c.name)}</a>
                  <div style="font-size:12px;color:var(--muted);">${esc(c.phone || 'No phone')}${c.creditLimit != null ? ` · Limit: ${fmtMoney(shop, c.creditLimit)}` : ''}</div>
                </td>
                <td><strong style="color:${c.balance > 0 ? 'var(--saffron-brand)' : 'var(--success)'};">${fmtMoney(shop, c.balance)}</strong></td>
                <td>
                  <div style="display:flex;gap:6px;flex-wrap:wrap;">
                    <button class="btn btn-sm btn-outline" data-pay-customer="${c.id}">Receive</button>
                    ${c.balance > 0 ? `<a class="btn btn-sm btn-wa" target="_blank" href="${esc(buildUdhaarReminderUrl(shop, c))}">WhatsApp</a>` : ''}
                  </div>
                </td>
              </tr>`).join('')}
            </tbody>
          </table></div>` : `<div class="empty-box"><strong>No Udhaar customers yet</strong>Add customers here or directly from New Sale when choosing Udhaar payment.</div>`}
        </div>

        <div class="card">
          <div class="card-head">
            <h3>${selected ? `${esc(selected.name)} — Ledger` : 'Customer Ledger'}</h3>
            ${selected ? `<div style="display:flex;gap:6px;">
              <button class="btn btn-sm" data-pay-customer="${selected.id}">Record Payment</button>
              ${selected.balance > 0 ? `<a class="btn btn-sm btn-wa" target="_blank" href="${esc(buildUdhaarReminderUrl(shop, selected))}">Remind</a>` : ''}
            </div>` : ''}
          </div>
          ${selected ? `
            <div style="padding:12px;background:var(--bg);border-radius:12px;margin-bottom:12px;display:flex;justify-content:space-between;align-items:center;">
              <span>Current Outstanding Balance</span>
              <strong style="font-size:20px;color:${selected.balance > 0 ? 'var(--saffron-brand)' : 'var(--success)'};">${fmtMoney(shop, selected.balance)}</strong>
            </div>
            ${ledger.length ? `<div class="table-wrap"><table class="data-table">
              <thead><tr><th>Date</th><th>Type</th><th>Amount</th><th>Note</th></tr></thead>
              <tbody>
                ${ledger.map((l) => `<tr>
                  <td style="font-size:12px;color:var(--muted);">${fmtDate(l.entryDate)}</td>
                  <td><span class="tag ${l.type === 'credit' ? 'amber' : l.type === 'payment' ? 'green' : 'teal'}">${esc(l.type.toUpperCase())}</span></td>
                  <td><strong>${l.type === 'credit' ? '+' : '-'}${fmtMoney(shop, l.amount)}</strong></td>
                  <td style="font-size:12.5px;">${esc(l.note || '')}</td>
                </tr>`).join('')}
              </tbody>
            </table></div>` : `<div class="empty-box">No ledger entries for this customer yet.</div>`}
          ` : `<div class="empty-box">Select a customer on the left to inspect their dated credit &amp; payment history.</div>`}
        </div>
      </div>
    `;
  }

  // ==================== 7. EXPENSES, SUPPLIER DUES & CASH BOOK ====================
  function renderExpenses(shop, stats) {
    const expenses = (shop.expenses || []).slice(0, 40);
    const dues = (shop.supplierDues || []).filter((d) => d.amountOwed > 0);
    return `
      <div class="split-bar">
        <div class="split-cell"><span>📥 Money In (Cash + Udhaar Paid)</span><strong style="color:var(--success);">${fmtMoney(shop, stats.cashIn)}</strong></div>
        <div class="split-cell"><span>📤 Money Out (Expenses + Suppliers)</span><strong style="color:var(--danger);">${fmtMoney(shop, stats.cashOut)}</strong></div>
        <div class="split-cell"><span>💰 Net Cash Flow</span><strong>${fmtMoney(shop, stats.cashIn - stats.cashOut)}</strong></div>
      </div>

      <div class="two-col">
        <div class="card">
          <div class="card-head">
            <h3>Shop Expenses</h3>
            <button class="btn btn-sm btn-saffron" data-action="open-expense-modal">+ Add Expense</button>
          </div>
          ${expenses.length ? `<div class="table-wrap"><table class="data-table">
            <thead><tr><th>Date</th><th>Category</th><th>Amount</th><th>Note</th><th></th></tr></thead>
            <tbody>
              ${expenses.map((e) => `<tr>
                <td style="font-size:12px;color:var(--muted);">${fmtDate(e.expenseDate)}</td>
                <td><span class="tag">${esc(e.category)}</span></td>
                <td><strong>${fmtMoney(shop, e.amount)}</strong></td>
                <td style="font-size:12.5px;">${esc(e.note || '')}</td>
                <td><button class="btn btn-sm btn-outline" style="color:var(--danger);" data-del-expense="${e.id}">Delete</button></td>
              </tr>`).join('')}
            </tbody>
          </table></div>` : `<div class="empty-box"><strong>No expenses logged</strong>Record rent, electricity, transport, or staff costs to track true net profit.</div>`}
        </div>

        <div class="card">
          <div class="card-head">
            <h3>Money to Pay (Supplier Dues)</h3>
            <button class="btn btn-sm btn-outline" data-action="open-due-modal">+ Add Supplier Due</button>
          </div>
          ${dues.length ? `<div class="table-wrap"><table class="data-table">
            <thead><tr><th>Supplier</th><th>Owed</th><th></th></tr></thead>
            <tbody>
              ${dues.map((d) => `<tr>
                <td><strong>${esc(d.supplier)}</strong><div style="font-size:12px;color:var(--muted);">${esc(d.note || '')}</div></td>
                <td><strong style="color:var(--danger);">${fmtMoney(shop, d.amountOwed)}</strong></td>
                <td><button class="btn btn-sm" data-pay-due="${d.id}">Record Payment</button></td>
              </tr>`).join('')}
            </tbody>
          </table></div>` : `<div class="empty-box"><strong>Zero supplier dues!</strong>Unpaid balances from wholesaler purchases appear here automatically.</div>`}
        </div>
      </div>
    `;
  }

  // ==================== 8. ONLINE STORE & ORDERS ====================
  function renderStore(shop) {
    const url = storePublicUrl(shop);
    const activeOnline = (shop.products || []).filter((p) => p.isActive && p.isVisibleOnline);
    const waShareMsg = `🛒 *${shop.name}*\n${shop.address ? `📍 ${shop.address}\n` : ''}Browse ${activeOnline.length} items with live prices & send your order on WhatsApp:\n${url}`;
    const orders = shop.onlineOrders || [];

    return `
      <div class="card" style="margin-bottom:16px;">
        <div class="card-head">
          <div>
            <h3>Your Shareable Online Storefront</h3>
            <div style="font-size:13px;color:var(--muted);margin-top:2px;">${activeOnline.length} products currently published · Orders placed from this link appear below automatically.</div>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button class="btn btn-sm ${shop.storePaused ? 'btn-saffron' : 'btn-outline'}" data-action="toggle-pause">${shop.storePaused ? '▶ Resume Store' : '⏸ Pause Store'}</button>
            <button class="btn btn-sm btn-outline" data-action="sync-cloud">☁️ Sync to Cloud API</button>
          </div>
        </div>
        <div style="background:var(--bg);border:1px solid var(--border);border-radius:12px;padding:12px 14px;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;">
          <code style="font-size:13px;color:var(--teal-dark);word-break:break-all;">${esc(url)}</code>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button class="btn btn-sm btn-outline" data-copy-text="${esc(url)}">Copy Link</button>
            <a class="btn btn-sm" href="${esc(url)}" target="_blank">Preview Store ↗</a>
            <a class="btn btn-sm btn-wa" target="_blank" href="https://wa.me/?text=${encodeURIComponent(waShareMsg)}">Share on WhatsApp</a>
          </div>
        </div>
      </div>

      <div class="two-col">
        <div class="card">
          <div class="card-head"><h3>Incoming Online Orders (${orders.length})</h3></div>
          ${orders.length ? orders.map((o) => `
            <div style="border:1px solid var(--border);border-radius:13px;padding:14px;margin-bottom:12px;background:#fff;">
              <div style="display:flex;justify-content:space-between;align-items:start;gap:10px;margin-bottom:8px;">
                <div>
                  <strong>${esc(o.orderNumber)} — ${esc(o.customerName)}</strong>
                  <div style="font-size:12.5px;color:var(--muted);">📞 ${esc(o.phone)} · ${o.mode === 'delivery' ? `🛵 Delivery (${esc(o.address || '')})` : '🏪 Self-Pickup'} · ${fmtDate(o.createdAt)}</div>
                </div>
                <span class="tag ${o.status === 'delivered' ? 'green' : o.status === 'cancelled' ? 'red' : 'amber'}">${esc(o.status.toUpperCase())}</span>
              </div>
              <div style="font-size:13px;background:var(--bg);padding:8px 10px;border-radius:9px;margin-bottom:10px;">
                ${(o.items || []).map((i) => `<div>• ${esc(i.name)} × ${fmtQty(i.qty)} ${esc(i.unit)} = <strong>${fmtMoney(shop, (i.price ?? i.sellPrice) * i.qty)}</strong></div>`).join('')}
                ${o.note ? `<div style="margin-top:4px;color:var(--muted);">Note: ${esc(o.note)}</div>` : ''}
              </div>
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
                <strong style="font-size:16px;color:var(--teal);">Total: ${fmtMoney(shop, o.total)}</strong>
                <div style="display:flex;gap:6px;flex-wrap:wrap;">
                  ${o.status === 'new' ? `<button class="btn btn-sm btn-outline" data-order-status="${o.id}:accepted">Accept</button>` : ''}
                  ${['new', 'accepted'].includes(o.status) ? `<button class="btn btn-sm btn-outline" data-order-status="${o.id}:ready">Mark Ready</button>` : ''}
                  ${!['delivered', 'cancelled'].includes(o.status) ? `<button class="btn btn-sm btn-saffron" data-fulfill-order="${o.id}:cash">✓ Fulfill (Cash Sale)</button><button class="btn btn-sm" data-fulfill-order="${o.id}:online">✓ Fulfill (Online)</button><button class="btn btn-sm btn-outline" style="color:var(--danger);" data-order-status="${o.id}:cancelled">Cancel</button>` : ''}
                  ${o.billNumber ? `<span class="tag green">Bill ${esc(o.billNumber)}</span>` : ''}
                </div>
              </div>
            </div>`).join('') : `<div class="empty-box"><strong>No online orders yet</strong>Click <strong>Preview Store ↗</strong> above and place a test pickup/delivery order — it will arrive right here!</div>`}
        </div>

        <div class="card">
          <div class="card-head">
            <h3>Online Visibility Toggles</h3>
            <button class="btn btn-sm btn-outline" data-goto="products">Manage All</button>
          </div>
          ${(shop.products || []).filter((p) => p.isActive).map((p) => `
            <div style="display:flex;justify-content:space-between;align-items:center;padding:8px 0;border-bottom:1px solid var(--border);">
              <div>
                <strong style="font-size:13.5px;">${esc(p.name)}</strong>
                <div style="font-size:12px;color:var(--muted);">${fmtMoney(shop, p.sellPrice)} / ${esc(p.unit)} · Stock: ${fmtQty(p.stockQty)}</div>
              </div>
              <label class="switch">
                <input type="checkbox" data-toggle-online="${p.id}" ${p.isVisibleOnline ? 'checked' : ''}>
                <span class="slider"></span>
              </label>
            </div>`).join('') || `<div class="empty-box">Add products first to publish them online.</div>`}
        </div>
      </div>
    `;
  }

  // ==================== 9. REPORTS & EOD ====================
  function renderReports(shop, stats) {
    const eodMsg = `📊 *End-of-Day Summary — ${shop.name}*\n${new Date().toLocaleDateString('en-IN')}\n\n`
      + `Sales (${stats.salesCount} bills): ${fmtMoney(shop, stats.salesTotal)}\n`
      + `• Cash: ${fmtMoney(shop, stats.cashTotal)}\n• Online: ${fmtMoney(shop, stats.onlineTotal)}\n• Udhaar: ${fmtMoney(shop, stats.udhaarTotal)}\n\n`
      + `Gross Profit: ${fmtMoney(shop, stats.grossProfit)}\nExpenses: ${fmtMoney(shop, stats.expensesTotal)}\n*Net Profit: ${fmtMoney(shop, stats.netProfit)}*\n\n`
      + `Total To Collect: ${fmtMoney(shop, stats.toCollect)}\nLow Stock Items: ${stats.lowStockItems.length}`;

    return `
      <div class="card" style="margin-bottom:16px;">
        <div class="card-head">
          <h3>End-of-Day Business Summary</h3>
          <a class="btn btn-sm btn-wa" target="_blank" href="https://wa.me/?text=${encodeURIComponent(eodMsg)}">Share Summary on WhatsApp</a>
        </div>
        <div class="kpi-grid" style="margin-bottom:0;">
          <div class="kpi-card"><div class="kpi-label">Sales</div><div class="kpi-val">${fmtMoney(shop, stats.salesTotal)}</div></div>
          <div class="kpi-card"><div class="kpi-label">Gross Profit</div><div class="kpi-val success">${fmtMoney(shop, stats.grossProfit)}</div></div>
          <div class="kpi-card"><div class="kpi-label">Expenses</div><div class="kpi-val danger">${fmtMoney(shop, stats.expensesTotal)}</div></div>
          <div class="kpi-card"><div class="kpi-label">Net Profit</div><div class="kpi-val success">${fmtMoney(shop, stats.netProfit)}</div></div>
        </div>
      </div>

      <div class="two-col">
        <div class="card">
          <div class="card-head"><h3>Top-Selling Items</h3></div>
          ${stats.topSelling.length ? `<div class="table-wrap"><table class="data-table">
            <thead><tr><th>Product</th><th>Qty Sold</th><th>Revenue</th><th>Profit</th></tr></thead>
            <tbody>
              ${stats.topSelling.map((i) => `<tr>
                <td><strong>${esc(i.name)}</strong></td>
                <td>${fmtQty(i.qty)} ${esc(i.unit)}</td>
                <td>${fmtMoney(shop, i.revenue)}</td>
                <td style="color:var(--success);font-weight:700;">${fmtMoney(shop, i.profit)}</td>
              </tr>`).join('')}
            </tbody>
          </table></div>` : `<div class="empty-box">No sales in selected period.</div>`}
        </div>

        <div class="card">
          <div class="card-head"><h3>Lowest-Margin Products (Pricing Check)</h3></div>
          ${stats.lowMargin.length ? `<div class="table-wrap"><table class="data-table">
            <thead><tr><th>Product</th><th>Buy</th><th>Sell</th><th>Margin %</th></tr></thead>
            <tbody>
              ${stats.lowMargin.map((p) => `<tr>
                <td><strong>${esc(p.name)}</strong></td>
                <td>${fmtMoney(shop, p.buyPrice)}</td>
                <td>${fmtMoney(shop, p.sellPrice)}</td>
                <td><span class="tag ${p.marginPct < 5 ? 'red' : 'amber'}">${p.marginPct}%</span></td>
              </tr>`).join('')}
            </tbody>
          </table></div>` : `<div class="empty-box">No active products yet.</div>`}
        </div>
      </div>
    `;
  }

  // ==================== 10. SETTINGS & CLOUD SYNC ====================
  function renderSettings(shop, session) {
    const cfg = window.HamroConfig.get();
    return `
      <div class="two-col">
        <div class="card">
          <div class="card-head"><h3>Shop Profile &amp; Bill / Tax Settings</h3></div>
          <form id="form-shop-settings">
            <div class="form-grid">
              <div class="field"><label>Shop Name *</label><input name="name" required value="${esc(shop.name)}"></div>
              <div class="field"><label>Owner Name</label><input name="ownerName" value="${esc(shop.ownerName)}"></div>
              <div class="field"><label>WhatsApp / Phone</label><input name="phone" value="${esc(shop.phone)}"></div>
              <div class="field"><label>Address</label><input name="address" value="${esc(shop.address)}"></div>
              <div class="field">
                <label>Language</label>
                <select name="languageCode">
                  <option value="en" ${shop.languageCode === 'en' ? 'selected' : ''}>English</option>
                  <option value="ne" ${shop.languageCode === 'ne' ? 'selected' : ''}>नेपाली (Nepali)</option>
                  <option value="hi" ${shop.languageCode === 'hi' ? 'selected' : ''}>हिन्दी (Hindi)</option>
                </select>
              </div>
              <div class="field">
                <label>Currency Symbol</label>
                <select name="currencySymbol">
                  <option value="₹" ${shop.currencySymbol === '₹' ? 'selected' : ''}>₹</option>
                  <option value="Rs." ${shop.currencySymbol === 'Rs.' ? 'selected' : ''}>Rs.</option>
                  <option value="NPR " ${shop.currencySymbol === 'NPR ' ? 'selected' : ''}>NPR</option>
                </select>
              </div>
              <div class="field"><label>PAN Number</label><input name="panNumber" value="${esc(shop.panNumber)}"></div>
              <div class="field"><label>VAT Number</label><input name="vatNumber" value="${esc(shop.vatNumber)}"></div>
              <div class="field"><label>Bill Prefix</label><input name="billPrefix" value="${esc(shop.billPrefix || 'INV')}"></div>
              <div class="field"><label>Next Bill #</label><input name="nextBillNumber" type="number" min="1" value="${esc(shop.nextBillNumber || 1)}"></div>
              <div class="field"><label>VAT %</label><input name="vatPercent" type="number" step="0.1" min="0" max="100" value="${esc(shop.vatPercent || 0)}"></div>
              <div class="field">
                <label>Plan Tier</label>
                <select name="plan">
                  <option value="free" ${shop.plan === 'free' ? 'selected' : ''}>Free (up to 50 products)</option>
                  <option value="pro" ${shop.plan === 'pro' ? 'selected' : ''}>Pro (Unlimited products)</option>
                </select>
              </div>
            </div>
            <button type="submit" class="btn">Save Shop Settings</button>
          </form>
        </div>

        <div style="display:grid;gap:16px;">
          <div class="card">
            <div class="card-head"><h3>Google Sign-In &amp; Laravel Cloud API</h3></div>
            <p style="font-size:13px;color:var(--muted);margin-bottom:12px;">
              Connect a Google Cloud Web OAuth Client ID for live Google Sign-In and your Laravel backend URL to sync inventory, bills, and online orders.
            </p>
            <form id="form-cloud-config">
              <div class="field"><label>Google OAuth Web Client ID</label><input name="GOOGLE_CLIENT_ID" value="${esc(cfg.GOOGLE_CLIENT_ID)}" placeholder="xxxx.apps.googleusercontent.com"></div>
              <div class="field"><label>Laravel API Base URL</label><input name="API_BASE_URL" value="${esc(cfg.API_BASE_URL)}" placeholder="http://127.0.0.1:8000/api/v1"></div>
              <label style="display:flex;align-items:center;gap:8px;font-size:13px;font-weight:600;margin-bottom:12px;cursor:pointer;">
                <input type="checkbox" name="ALLOW_DEMO_GOOGLE" ${cfg.ALLOW_DEMO_GOOGLE ? 'checked' : ''}> Allow Local/Demo Google Sign-In mode
              </label>
              <div style="display:flex;gap:8px;flex-wrap:wrap;">
                <button type="submit" class="btn btn-sm">Save Cloud Config</button>
                <button type="button" class="btn btn-sm btn-outline" data-action="sync-cloud">Sync Now (${(shop.syncQueue || []).length} queued)</button>
              </div>
            </form>
          </div>

          <div class="card">
            <div class="card-head"><h3>Backup, Restore &amp; Data Control</h3></div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px;">
              <button class="btn btn-sm btn-outline" data-action="export-backup">⬇ Export JSON Backup</button>
              <label class="btn btn-sm btn-outline" style="cursor:pointer;">
                ⬆ Restore Backup <input type="file" id="input-import-backup" accept="application/json" style="display:none;">
              </label>
            </div>
            <div style="padding-top:12px;border-top:1px solid var(--border);display:flex;justify-content:space-between;align-items:center;gap:10px;">
              <span style="font-size:12.5px;color:var(--muted);">Account: ${esc(session.user.email)} (${esc(session.user.authProvider)})</span>
              <button class="btn btn-sm btn-outline" style="color:var(--danger);" data-action="delete-shop">Delete This Pasal</button>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  window.OwnerViews = {
    esc,
    fmtMoney,
    fmtQty,
    fmtDate,
    storePublicUrl,
    buildReceiptText,
    renderBarcodeSvg,
    renderDashboard,
    renderPos,
    renderProducts,
    renderBills,
    renderStock,
    renderUdhaar,
    renderExpenses,
    renderStore,
    renderReports,
    renderSettings,
  };
})();
