/**
 * HamroDukan — Production Owner Web App Views
 * Clean 6-section workspace + Nepal standard A4/Thermal billing + Website template studio.
 */
(() => {
  const I = window.HdIcons;

  const esc = (s) => String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

  const money = (shop, v) => {
    const sym = shop?.currency_symbol || 'Rs.';
    const n = Number(v || 0);
    return `${sym} ${n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  const qty = (v) => {
    const n = Number(v || 0);
    return Number.isInteger(n) ? String(n) : String(Number(n.toFixed(3)));
  };

  const fmtDate = (iso) => iso
    ? new Date(iso).toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
    : '';

  const TEMPLATES = [
    { id: 'classic-kirana', name: 'Classic Kirana', desc: 'Warm ledger & deep teal header', bg: 'linear-gradient(135deg,#0F5C4C,#0A3D34)', fg: '#fff' },
    { id: 'fresh-mart', name: 'Fresh Mart', desc: 'Crisp grocery green & wide hero', bg: 'linear-gradient(135deg,#15803D,#14532D)', fg: '#fff' },
    { id: 'minimal-bazaar', name: 'Minimal Bazaar', desc: 'Clean modern editorial white', bg: 'linear-gradient(135deg,#1F2937,#111827)', fg: '#fff' },
  ];

  function fieldErr(errors, name) {
    const msgs = errors?.[name];
    if (!msgs) return '';
    const msg = Array.isArray(msgs) ? msgs[0] : msgs;
    return `<div class="field-error">${esc(msg)}</div>`;
  }

  function thumb(url, name) {
    if (url) return `<img class="thumb" src="${esc(url)}" alt="${esc(name)}">`;
    return `<div class="thumb">${esc((name || 'P').slice(0, 2).toUpperCase())}</div>`;
  }

  function buildThermalText(sale, shop) {
    const sym = shop?.currency_symbol || 'Rs.';
    const m = (v) => `${sym} ${Number(v || 0).toFixed(2)}`;
    const lines = [
      (sale.shop_name_snapshot || shop?.name || 'HAMRODUKAN').toUpperCase(),
    ];
    if (sale.shop_address_snapshot) lines.push(sale.shop_address_snapshot);
    if (sale.shop_phone_snapshot) lines.push(`Tel: ${sale.shop_phone_snapshot}`);
    if (sale.pan_number_snapshot) lines.push(`PAN: ${sale.pan_number_snapshot}`);
    if (sale.vat_number_snapshot) lines.push(`VAT: ${sale.vat_number_snapshot}`);
    lines.push('--------------------------------');
    lines.push(sale.invoice_title || 'SALES BILL');
    lines.push(`Bill No: ${sale.bill_number}  (${String(sale.payment_type || '').toUpperCase()})`);
    if (sale.bs_date) lines.push(`Date (BS): ${sale.bs_date}  FY: ${sale.fiscal_year || ''}`);
    lines.push(`Date (AD): ${fmtDate(sale.sold_at)}`);
    if (sale.buyer_name || sale.customer_name) lines.push(`Buyer: ${sale.buyer_name || sale.customer_name}`);
    if (sale.buyer_pan) lines.push(`Buyer PAN: ${sale.buyer_pan}`);
    if (sale.status === 'cancelled') lines.push('*** CANCELLED BILL ***');
    lines.push('--------------------------------');
    (sale.items || []).forEach((it, idx) => {
      lines.push(`${idx + 1}. ${it.product_name}`);
      lines.push(`   ${qty(it.qty)} ${it.unit} x ${m(it.sell_price)} = ${m(it.line_total)}`);
    });
    lines.push('--------------------------------');
    lines.push(`Gross Amt:   ${m(sale.subtotal)}`);
    if (sale.discount > 0) lines.push(`Discount:   -${m(sale.discount)}`);
    if (sale.vat_percent_snapshot > 0) {
      lines.push(`Taxable:     ${m(sale.taxable_amount)}`);
      lines.push(`VAT (${qty(sale.vat_percent_snapshot)}%):  ${m(sale.vat_amount)}`);
    }
    lines.push(`NET PAYABLE: ${m(sale.total)}`);
    lines.push('--------------------------------');
    if (sale.amount_in_words) lines.push(sale.amount_in_words);
    lines.push('Thank you for shopping with us!');
    return lines.join('\n');
  }

  function renderNepalA4Invoice(sale, shop) {
    const sym = shop?.currency_symbol || 'Rs.';
    const m = (v) => `${sym} ${Number(v || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    return `
      <div class="nepal-invoice-wrap">
      <div class="nepal-invoice" id="hd-print-target">
        <div class="nepal-invoice-head">
          <h2>${esc(sale.shop_name_snapshot || shop?.name || 'HamroDukan')}</h2>
          <div style="font-size:12.5px;color:#374151;">
            ${esc(sale.shop_address_snapshot || '')}${sale.shop_phone_snapshot ? ` · Tel: ${esc(sale.shop_phone_snapshot)}` : ''}
          </div>
          <div style="font-size:12.5px;font-weight:600;margin-top:3px;">
            ${sale.pan_number_snapshot ? `PAN No: ${esc(sale.pan_number_snapshot)}` : ''}
            ${sale.vat_number_snapshot ? ` &nbsp;|&nbsp; VAT No: ${esc(sale.vat_number_snapshot)}` : ''}
          </div>
          <div class="nepal-invoice-title">${esc(sale.invoice_title || 'SALES BILL')}${sale.status === 'cancelled' ? ' (CANCELLED)' : ''}</div>
        </div>

        <div class="nepal-meta-grid">
          <div>
            <div><strong>Bill No:</strong> ${esc(sale.bill_number)}</div>
            <div><strong>Buyer's Name:</strong> ${esc(sale.buyer_name || sale.customer_name || 'Walk-in Customer')}</div>
            ${sale.buyer_address ? `<div><strong>Address:</strong> ${esc(sale.buyer_address)}</div>` : ''}
            ${sale.buyer_pan ? `<div><strong>Buyer PAN:</strong> ${esc(sale.buyer_pan)}</div>` : ''}
          </div>
          <div style="text-align:right;">
            ${sale.bs_date ? `<div><strong>Date (B.S.):</strong> ${esc(sale.bs_date)}</div>` : ''}
            <div><strong>Date (A.D.):</strong> ${fmtDate(sale.sold_at)}</div>
            ${sale.fiscal_year ? `<div><strong>Fiscal Year:</strong> ${esc(sale.fiscal_year)}</div>` : ''}
            <div><strong>Payment Mode:</strong> ${esc(String(sale.payment_type || '').toUpperCase())}</div>
          </div>
        </div>

        <table class="nepal-table">
          <thead>
            <tr>
              <th style="width:44px;">S.N.</th>
              <th>Particulars</th>
              <th style="width:92px;text-align:right;">Qty</th>
              <th style="width:104px;text-align:right;">Rate</th>
              <th style="width:116px;text-align:right;">Amount</th>
            </tr>
          </thead>
          <tbody>
            ${(sale.items || []).map((it, idx) => `<tr>
              <td>${idx + 1}</td>
              <td>${esc(it.product_name)}</td>
              <td style="text-align:right;">${qty(it.qty)} ${esc(it.unit)}</td>
              <td style="text-align:right;">${m(it.sell_price)}</td>
              <td style="text-align:right;"><strong>${m(it.line_total)}</strong></td>
            </tr>`).join('')}
          </tbody>
        </table>

        <div class="invoice-footer-grid">
          <div style="font-size:12px;">
            <div><strong>In Words:</strong> ${esc(sale.amount_in_words || '')}</div>
            ${sale.note ? `<div style="margin-top:4px;color:#4B5563;"><strong>Note:</strong> ${esc(sale.note)}</div>` : ''}
          </div>
          <div class="nepal-totals">
            <div><span>Gross Amount</span><span>${m(sale.subtotal)}</span></div>
            ${sale.discount > 0 ? `<div><span>Discount</span><span>-${m(sale.discount)}</span></div>` : ''}
            ${sale.vat_percent_snapshot > 0 ? `
              <div><span>Taxable Amount</span><span>${m(sale.taxable_amount)}</span></div>
              <div><span>VAT (${qty(sale.vat_percent_snapshot)}% ${sale.vat_mode_snapshot === 'inclusive' ? 'Incl.' : 'Excl.'})</span><span>${m(sale.vat_amount)}</span></div>
            ` : ''}
            <div class="grand"><span>Net Payable</span><span>${m(sale.total)}</span></div>
          </div>
        </div>

        <div style="display:flex;justify-content:space-between;margin-top:34px;padding-top:10px;border-top:1px dashed #D1D5DB;font-size:12px;color:#4B5563;">
          <span>Customer Signature</span>
          <span>Prepared By / Authorized Signatory</span>
        </div>
      </div>
      </div>
    `;
  }

  function renderBarcodeSvg(code) {
    const str = String(code || 'HD000001');
    let bars = '', x = 10;
    for (let i = 0; i < str.length; i++) {
      const ch = str.charCodeAt(i);
      for (let b = 0; b < 7; b++) {
        const w = ((ch >> b) & 1) ? 3 : 1.5;
        if (b % 2 === 0) bars += `<rect x="${x}" y="8" width="${w}" height="60" fill="#111"/>`;
        x += w + 1.2;
      }
      x += 2;
    }
    return `<svg viewBox="0 0 ${Math.ceil(x + 10)} 90" width="100%" height="90" xmlns="http://www.w3.org/2000/svg">
      <rect width="100%" height="90" fill="#fff"/>${bars}
      <text x="50%" y="83" text-anchor="middle" font-family="monospace" font-size="13" font-weight="700" fill="#111">${esc(str)}</text>
    </svg>`;
  }

  // ==================== AUTH VIEW ====================
  function renderAuth(state) {
    const mode = state.authMode || 'login';
    const errs = state.formErrors || {};
    const boot = window.HD_BOOT || {};
    const showGoogle = Boolean(boot.googleClientId || boot.allowDemoGoogle);

    return `
      <div class="auth-layout">
        <div class="auth-side">
          <a href="${esc(boot.appOrigin || '/')}" class="auth-brand">
            <img src="${esc(boot.logoUrl)}" alt="HamroDukan">
            <span>HamroDukan</span>
          </a>
          <div>
            <h1>Your Pasal's billing, inventory &amp; online website — in one place.</h1>
            <p>Launch your own live shop website on hamrodukan.com in under 2 minutes, print standard Nepal PAN/VAT bills, and track real daily profit &amp; Udhaar.</p>
            <ul class="auth-points">
              <li>${I.check} Real cloud database — access from laptop, tablet &amp; mobile</li>
              <li>${I.check} Instant customizable shop website at hamrodukan.com/store/your-pasal</li>
              <li>${I.check} Standard Nepal bill format (B.S. date, PAN/VAT, 58/80mm &amp; A4 PDF)</li>
              <li>${I.check} 40+ illustrated Nepali kirana staples ready to import</li>
            </ul>
          </div>
          <div style="font-size:12.5px;opacity:0.76;">© ${new Date().getFullYear()} HamroDukan · Built for Nepal &amp; South Asian Retailers</div>
        </div>

        <div class="auth-main">
          <div class="auth-box">
            <div class="mobile-auth-header">
              <a href="${esc(boot.appOrigin || '/')}" class="sb-brand">
                <img src="${esc(boot.logoUrl)}" alt="HamroDukan">
                <span>HamroDukan</span>
              </a>
              <a href="${esc(boot.appOrigin || '/')}" style="font-size:12.5px;font-weight:600;color:var(--muted);">Home</a>
            </div>
            <h2>${mode === 'register' ? 'Create your HamroDukan account' : mode === 'forgot' ? 'Reset your password' : 'Welcome back'}</h2>
            <p class="auth-sub">${mode === 'register' ? 'Start free and launch your own Pasal website right away.' : mode === 'forgot' ? 'Enter your account email to receive a 6-digit reset code.' : 'Sign in to manage your Pasal, bills, and live storefront.'}</p>

            ${state.formAlert ? `<div class="form-alert">${esc(state.formAlert)}</div>` : ''}
            ${state.formSuccess ? `<div class="form-success">${esc(state.formSuccess)}</div>` : ''}

            ${mode !== 'forgot' && showGoogle ? `
              <div id="hd-gis-btn" style="margin-bottom:8px;"></div>
              <button type="button" id="btn-google-signin" class="google-btn">
                ${I.google}
                <span>Continue with Google</span>
              </button>
              <div class="divider">or with email</div>
            ` : ''}

            ${mode === 'login' ? `
              <form id="form-login" novalidate>
                <div class="field ${errs.email ? 'has-error' : ''}">
                  <label>Email or Phone</label>
                  <input name="email" type="text" required autocomplete="username" placeholder="you@gmail.com or 98XXXXXXXX" value="${esc(state.lastEmail || '')}">
                  ${fieldErr(errs, 'email')}
                </div>
                <div class="field ${errs.password ? 'has-error' : ''}">
                  <div style="display:flex;justify-content:space-between;align-items:center;">
                    <label>Password</label>
                    <a href="#" data-auth-mode="forgot" style="font-size:12px;color:var(--brand);font-weight:600;">Forgot password?</a>
                  </div>
                  <input name="password" type="password" required autocomplete="current-password" placeholder="Enter your password">
                  ${fieldErr(errs, 'password')}
                </div>
                <button type="submit" class="btn btn-lg" style="width:100%;" ${state.submitting ? 'disabled' : ''}>
                  ${state.submitting ? 'Signing in…' : 'Sign In'}
                </button>
              </form>
              <p style="margin-top:18px;text-align:center;font-size:13px;color:var(--muted);">
                New to HamroDukan? <a href="#" data-auth-mode="register" style="color:var(--brand);font-weight:700;">Create free account</a>
              </p>
            ` : mode === 'register' ? `
              <form id="form-register" novalidate>
                <div class="field ${errs.name ? 'has-error' : ''}">
                  <label>Owner Full Name *</label>
                  <input name="name" required placeholder="e.g. Bishal Aryal">
                  ${fieldErr(errs, 'name')}
                </div>
                <div class="field ${errs.email ? 'has-error' : ''}">
                  <label>Email Address *</label>
                  <input name="email" type="email" required placeholder="you@gmail.com">
                  ${fieldErr(errs, 'email')}
                </div>
                <div class="field ${errs.phone ? 'has-error' : ''}">
                  <label>WhatsApp / Mobile Number</label>
                  <input name="phone" type="tel" placeholder="98XXXXXXXX">
                  ${fieldErr(errs, 'phone')}
                </div>
                <div class="field ${errs.password ? 'has-error' : ''}">
                  <label>Password (min 6 characters) *</label>
                  <input name="password" type="password" minlength="6" required placeholder="Create a password">
                  ${fieldErr(errs, 'password')}
                </div>
                <button type="submit" class="btn btn-lg btn-accent" style="width:100%;" ${state.submitting ? 'disabled' : ''}>
                  ${state.submitting ? 'Creating account…' : 'Create Account & Launch Pasal'}
                </button>
              </form>
              <p style="margin-top:18px;text-align:center;font-size:13px;color:var(--muted);">
                Already have a Pasal? <a href="#" data-auth-mode="login" style="color:var(--brand);font-weight:700;">Sign in</a>
              </p>
            ` : `
              <form id="form-forgot" novalidate>
                <div class="field ${errs.email ? 'has-error' : ''}">
                  <label>Account Email *</label>
                  <input name="email" type="email" required placeholder="you@gmail.com" value="${esc(state.resetEmail || '')}">
                  ${fieldErr(errs, 'email')}
                </div>
                <button type="submit" class="btn" style="width:100%;margin-bottom:16px;" ${state.submitting ? 'disabled' : ''}>Send 6-Digit Reset Code</button>
              </form>
              ${state.resetStep ? `
                <form id="form-reset" style="padding-top:14px;border-top:1px solid var(--border);" novalidate>
                  <input type="hidden" name="email" value="${esc(state.resetEmail || '')}">
                  <div class="field ${errs.code ? 'has-error' : ''}">
                    <label>6-Digit Reset Code *</label>
                    <input name="code" required maxlength="6" placeholder="123456">
                    ${fieldErr(errs, 'code')}
                  </div>
                  <div class="field ${errs.password ? 'has-error' : ''}">
                    <label>New Password *</label>
                    <input name="password" type="password" required minlength="6">
                    ${fieldErr(errs, 'password')}
                  </div>
                  <div class="field">
                    <label>Confirm New Password *</label>
                    <input name="password_confirmation" type="password" required minlength="6">
                  </div>
                  <button type="submit" class="btn btn-accent" style="width:100%;">Update Password</button>
                </form>
              ` : ''}
              <p style="margin-top:16px;text-align:center;font-size:13px;">
                <a href="#" data-auth-mode="login" style="color:var(--brand);font-weight:700;">← Back to Sign In</a>
              </p>
            `}
          </div>
        </div>
      </div>
    `;
  }

  // ==================== ONBOARDING WIZARD ====================
  function renderWizard(state) {
    const errs = state.formErrors || {};
    const tpl = state.wizTemplate || 'classic-kirana';
    return `
      <div class="wizard-wrap">
        <div class="wizard-box">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:18px;gap:12px;flex-wrap:wrap;">
            <div>
              <span class="badge brand">Signed in as ${esc(state.user?.email)}</span>
              <h2 style="font-size:24px;font-weight:800;margin-top:8px;">Launch Your Own Pasal Website</h2>
              <p style="color:var(--muted);font-size:14px;">Your shop will go live immediately at <strong>hamrodukan.com/store/your-pasal</strong>.</p>
            </div>
            <button type="button" class="btn btn-sm btn-outline" id="btn-logout">Sign Out</button>
          </div>

          ${state.formAlert ? `<div class="form-alert">${esc(state.formAlert)}</div>` : ''}

          <form id="form-create-shop" novalidate>
            <div class="form-grid">
              <div class="field ${errs.name ? 'has-error' : ''}">
                <label>Pasal / Shop Name *</label>
                <input name="name" required placeholder="e.g. Everest Kirana & Mart">
                ${fieldErr(errs, 'name')}
              </div>
              <div class="field ${errs.phone ? 'has-error' : ''}">
                <label>WhatsApp / Shop Phone *</label>
                <input name="phone" type="tel" required placeholder="98XXXXXXXX" value="${esc(state.user?.phone || '')}">
                ${fieldErr(errs, 'phone')}
              </div>
              <div class="field ${errs.address ? 'has-error' : ''}">
                <label>Shop Address *</label>
                <input name="address" required placeholder="e.g. New Baneshwor, Kathmandu">
                ${fieldErr(errs, 'address')}
              </div>
              <div class="field">
                <label>Opening Hours</label>
                <input name="opening_hours" value="7:00 AM – 9:00 PM Daily" placeholder="e.g. 7 AM – 9 PM">
              </div>
              <div class="field">
                <label>Currency</label>
                <select name="currency_symbol">
                  <option value="Rs." selected>Rs. (Nepal NPR)</option>
                  <option value="NPR">NPR</option>
                  <option value="₹">₹ (INR)</option>
                </select>
              </div>
              <div class="field ${errs.pan_number ? 'has-error' : ''}">
                <label>PAN Number (9 digits, optional)</label>
                <input name="pan_number" maxlength="9" placeholder="e.g. 601234567">
                ${fieldErr(errs, 'pan_number')}
              </div>
            </div>

            <div class="field">
              <label>Choose Your Online Website Template</label>
              <input type="hidden" name="theme_template" value="${esc(tpl)}">
              <div class="template-grid">
                ${TEMPLATES.map((t) => `
                  <div class="template-card ${tpl === t.id ? 'selected' : ''}" data-pick-tpl="${t.id}">
                    <div class="template-preview" style="background:${t.bg};color:${t.fg};">
                      <span style="font-size:11px;font-weight:700;opacity:0.9;">hamrodukan.com/store/…</span>
                      <strong style="font-size:13px;">${esc(t.name)}</strong>
                    </div>
                    <div style="font-size:12px;color:var(--muted);">${esc(t.desc)}</div>
                  </div>
                `).join('')}
              </div>
            </div>

            <label style="display:flex;align-items:center;gap:8px;font-size:13.5px;font-weight:600;margin-bottom:18px;cursor:pointer;">
              <input type="checkbox" name="import_starters" checked>
              Pre-load 8 popular Nepal daily staples (Rice, Dal, Egg, Oil, Atta, Sugar, Salt, Onion) so my website looks ready immediately
            </label>

            <div style="display:flex;justify-content:flex-end;gap:10px;">
              ${state.shops?.length ? `<button type="button" class="btn btn-outline" data-action="cancel-wizard">Cancel</button>` : ''}
              <button type="submit" class="btn btn-lg btn-accent" ${state.submitting ? 'disabled' : ''}>
                ${state.submitting ? 'Launching your Pasal…' : 'Launch My Pasal Website →'}
              </button>
            </div>
          </form>
        </div>
      </div>
    `;
  }

  // ==================== 1. OVERVIEW ====================
  function renderOverview(state) {
    const shop = state.activeShop;
    const d = state.dashboard || {};
    const productsCount = state.products?.length || 0;
    const salesCount = state.sales?.length || 0;
    const showChecklist = productsCount < 3 || salesCount === 0;

    return `
      ${showChecklist ? `
        <div class="checklist-card">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;">
            <div>
              <strong style="font-size:16px;display:block;">Get your Pasal ready in 3 steps</strong>
              <span style="font-size:13px;opacity:0.86;">Your live website is ready at <u>${esc(shop.store_url)}</u></span>
            </div>
            <a href="${esc(shop.store_url)}" target="_blank" class="btn btn-sm btn-accent">Preview Live Website ${I.external}</a>
          </div>
          <div class="checklist-steps">
            <div class="check-step done">
              <strong style="font-size:13.5px;">1. Shop Created ✓</strong>
              <span style="font-size:12px;opacity:0.88;">${esc(shop.name)} is live in cloud database.</span>
            </div>
            <div class="check-step ${productsCount >= 3 ? 'done' : ''}">
              <strong style="font-size:13.5px;">2. Add Products ${productsCount >= 3 ? '✓' : `(${productsCount}/3)`}</strong>
              <span style="font-size:12px;opacity:0.88;">Add your goods or import from 40 loose staples.</span>
              ${productsCount < 3 ? `<button class="btn btn-sm btn-outline" style="margin-top:auto;" data-go="inventory">Add Products →</button>` : ''}
            </div>
            <div class="check-step ${salesCount > 0 ? 'done' : ''}">
              <strong style="font-size:13.5px;">3. Create First Bill ${salesCount > 0 ? '✓' : ''}</strong>
              <span style="font-size:12px;opacity:0.88;">Generate your first Nepal PAN/VAT bill.</span>
              ${salesCount === 0 ? `<button class="btn btn-sm btn-outline" style="margin-top:auto;" data-go="billing">Open Billing →</button>` : ''}
            </div>
          </div>
        </div>
      ` : ''}

      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:14px;flex-wrap:wrap;">
        <div class="subtabs" style="margin-bottom:0;">
          ${[['today', 'Today'], ['yesterday', 'Yesterday'], ['week', 'This Week'], ['month', 'This Month']].map(([k, lbl]) => `
            <button class="subtab ${state.dashFilter === k ? 'active' : ''}" data-dash-filter="${k}">${lbl}</button>
          `).join('')}
        </div>
        <button class="btn btn-sm btn-accent" data-go="billing">${I.plus} New Bill</button>
      </div>

      <div class="kpi-grid">
        <div class="kpi clickable" data-go="billing">
          <div class="kpi-label">Total Sales (${d.sales_count ?? 0} bills)</div>
          <div class="kpi-value">${money(shop, d.sales_total)}</div>
          <div class="kpi-meta">Completed counter &amp; online bills</div>
        </div>
        <div class="kpi clickable" data-go="finance">
          <div class="kpi-label">Real Net Profit</div>
          <div class="kpi-value green">${money(shop, d.net_profit)}</div>
          <div class="kpi-meta">Gross ${money(shop, d.gross_profit)} · Exp ${money(shop, d.expenses_total)}</div>
        </div>
        <div class="kpi clickable" data-go="finance">
          <div class="kpi-label">Udhaar To Collect</div>
          <div class="kpi-value amber">${money(shop, d.to_collect)}</div>
          <div class="kpi-meta">Customer credit balances</div>
        </div>
        <div class="kpi clickable" data-go="inventory">
          <div class="kpi-label">Low Stock</div>
          <div class="kpi-value ${(d.low_stock_count || 0) > 0 ? 'red' : ''}">${d.low_stock_count ?? 0}</div>
          <div class="kpi-meta">${d.pending_orders_count ?? 0} pending web orders</div>
        </div>
      </div>

      <div class="split-grid">
        <div class="split-item"><span style="color:var(--muted);font-weight:600;">Cash</span><strong>${money(shop, d.payment_split?.cash)}</strong></div>
        <div class="split-item"><span style="color:var(--muted);font-weight:600;">Online / QR</span><strong>${money(shop, d.payment_split?.online)}</strong></div>
        <div class="split-item"><span style="color:var(--muted);font-weight:600;">Udhaar</span><strong style="color:var(--accent-hover);">${money(shop, d.payment_split?.udhaar)}</strong></div>
      </div>

      <div class="two-col">
        <div class="card">
          <div class="card-head">
            <h3>Recent Bills</h3>
            <button class="btn btn-sm btn-outline" data-go="billing:history">View All</button>
          </div>
          ${(state.sales || []).length ? `
          <div class="desktop-only table-wrap"><table class="hd-table">
            <thead><tr><th>Bill No</th><th>Payment</th><th>Total</th><th>Profit</th><th></th></tr></thead>
            <tbody>
              ${state.sales.slice(0, 6).map((s) => `<tr>
                <td><strong>${esc(s.bill_number)}</strong><div style="font-size:11.5px;color:var(--muted);">${esc(s.bs_date || fmtDate(s.sold_at))}</div></td>
                <td><span class="badge ${s.status === 'cancelled' ? 'red' : s.payment_type === 'udhaar' ? 'amber' : 'brand'}">${esc(s.status === 'cancelled' ? 'Cancelled' : s.payment_type.toUpperCase())}</span></td>
                <td><strong>${money(shop, s.total)}</strong></td>
                <td style="color:var(--success);font-weight:600;">${s.status === 'cancelled' ? '—' : money(shop, s.profit)}</td>
                <td><button class="btn btn-sm btn-outline" data-open-bill="${s.id}">View Bill</button></td>
              </tr>`).join('')}
            </tbody>
          </table></div>
          <div class="mobile-only m-list">
            ${state.sales.slice(0, 5).map((s) => `
              <div class="m-item" data-open-bill="${s.id}" style="cursor:pointer;">
                <div class="m-item-top">
                  <div>
                    <div class="m-item-title">${esc(s.bill_number)}</div>
                    <div class="m-item-sub">${esc(s.bs_date || fmtDate(s.sold_at))}</div>
                  </div>
                  <div style="text-align:right;">
                    <strong style="font-size:15px;">${money(shop, s.total)}</strong>
                    <div style="margin-top:3px;"><span class="badge ${s.status === 'cancelled' ? 'red' : s.payment_type === 'udhaar' ? 'amber' : 'brand'}">${esc(s.status === 'cancelled' ? 'Cancelled' : s.payment_type.toUpperCase())}</span></div>
                  </div>
                </div>
              </div>
            `).join('')}
          </div>
          ` : `<div class="empty"><strong>No bills yet</strong>Record your first sale to see live profit &amp; Nepal invoices.</div>`}
        </div>

        <div class="card">
          <div class="card-head">
            <h3>Your Live Storefront</h3>
            <span class="badge ${shop.store_paused ? 'red' : 'green'}">${shop.store_paused ? 'Paused' : 'Live'}</span>
          </div>
          <p style="font-size:13px;color:var(--muted);margin-bottom:10px;">Share your real shop link on WhatsApp so customers order online.</p>
          <div class="store-url-box" style="margin-bottom:12px;">${esc(shop.store_url)}</div>
          <div class="store-actions-grid" style="display:flex;gap:8px;flex-wrap:wrap;">
            <button class="btn btn-sm btn-outline" data-copy="${esc(shop.store_url)}">Copy Link</button>
            <a class="btn btn-sm" href="${esc(shop.store_url)}" target="_blank">Open Site ${I.external}</a>
            <button class="btn btn-sm btn-outline" data-go="storefront">Customize</button>
          </div>
        </div>
      </div>
    `;
  }

  // ==================== 2. BILLING (POS + HISTORY) ====================
  function renderBilling(state) {
    const shop = state.activeShop;
    const sub = state.subTab || 'pos';
    const activeProducts = (state.products || []).filter((p) => p.is_active);
    const q = (state.posQuery || '').trim().toLowerCase();
    const filtered = activeProducts.filter((p) => !q || `${p.name} ${p.barcode || ''} ${p.category || ''}`.toLowerCase().includes(q));

    const cart = state.cart || [];
    const subtotal = cart.reduce((s, l) => s + Number(l.sell_price) * Number(l.qty), 0);
    const disc = Math.max(0, Number(state.posDiscount || 0));
    const afterDisc = Math.max(0, subtotal - disc);
    const vatPct = Number(shop.vat_percent || 0);
    const vatMode = shop.vat_mode || 'inclusive';
    const vatAmt = vatPct > 0
      ? (vatMode === 'exclusive' ? afterDisc * vatPct / 100 : afterDisc * vatPct / (100 + vatPct))
      : 0;
    const total = vatMode === 'exclusive' ? afterDisc + vatAmt : afterDisc;

    return `
      <div class="subtabs">
        <button class="subtab ${sub === 'pos' ? 'active' : ''}" data-subtab="pos">New Counter Bill</button>
        <button class="subtab ${sub === 'history' ? 'active' : ''}" data-subtab="history">Bills History (${(state.sales || []).length})</button>
      </div>

      ${sub === 'pos' ? `
        <div class="pos-grid-layout">
          <div class="card">
            <div class="card-head">
              <h3>Catalog (Search or Type Barcode + Enter)</h3>
              <button class="btn btn-sm btn-outline" data-action="modal-product">${I.plus} Quick Product</button>
            </div>
            <input type="search" id="pos-search" value="${esc(state.posQuery || '')}" placeholder="Search product name, category, or type barcode and press Enter…" style="width:100%;padding:10px 12px;border:1px solid var(--border-strong);border-radius:10px;">
            ${filtered.length ? `<div class="pos-items">
              ${filtered.map((p) => `
                <button type="button" class="pos-tile" data-pos-add="${p.id}">
                  ${p.image_url ? `<img src="${esc(p.image_url)}" alt="${esc(p.name)}">` : `<div style="height:64px;background:var(--surface-subtle);border-radius:8px;display:grid;place-items:center;font-weight:700;color:var(--brand);">${esc(p.name.slice(0, 2).toUpperCase())}</div>`}
                  <strong style="font-size:13px;line-height:1.25;">${esc(p.name)}</strong>
                  <span style="font-weight:700;color:var(--brand);font-size:13px;">${money(shop, p.sell_price)} / ${esc(p.unit)}</span>
                  <span style="font-size:11.5px;color:${p.is_low_stock ? 'var(--danger)' : 'var(--muted)'};">Stock: ${qty(p.stock_qty)} ${esc(p.unit)}</span>
                </button>
              `).join('')}
            </div>` : `<div class="empty"><strong>No matching products</strong>Add products under Inventory to start billing.</div>`}
          </div>

          <div class="card pos-bill-card" id="hd-pos-bill-card">
            <div class="card-head">
              <h3>Current Bill</h3>
              ${cart.length ? `<button class="btn btn-sm btn-ghost" data-action="pos-clear">Clear</button>` : ''}
            </div>
            ${cart.length ? cart.map((l) => `
              <div class="cart-row">
                <div>
                  <strong style="font-size:13px;">${esc(l.name)}</strong>
                  <div style="font-size:11.5px;color:var(--muted);">${money(shop, l.sell_price)} / ${esc(l.unit)}</div>
                </div>
                <div class="qty-box">
                  <button type="button" data-cart-dec="${l.product_id}">−</button>
                  <input type="number" step="${l.is_loose ? '0.25' : '1'}" min="0.01" value="${qty(l.qty)}" data-cart-qty="${l.product_id}">
                  <button type="button" data-cart-inc="${l.product_id}">+</button>
                </div>
                <strong style="min-width:74px;text-align:right;">${money(shop, l.sell_price * l.qty)}</strong>
              </div>
            `).join('') : `<div class="empty" style="padding:22px 10px;"><strong>Cart is empty</strong>Click items on the left to build a bill.</div>`}

            <div style="margin-top:14px;padding-top:12px;border-top:1px solid var(--border);">
              <div class="form-grid">
                <div class="field"><label>Discount (${esc(shop.currency_symbol)})</label><input id="pos-discount" type="number" step="0.5" min="0" value="${esc(state.posDiscount || 0)}"></div>
                <div class="field"><label>Note</label><input id="pos-note" value="${esc(state.posNote || '')}" placeholder="Optional bill note"></div>
              </div>

              <details style="margin-bottom:12px;border:1px solid var(--border);border-radius:10px;padding:9px 12px;background:var(--surface-subtle);">
                <summary style="cursor:pointer;font-size:12.5px;font-weight:600;color:var(--brand);">Optional Buyer Details (Nepal PAN / Tax Invoice)</summary>
                <div class="form-grid" style="margin-top:10px;">
                  <div class="field" style="margin-bottom:6px;"><label>Buyer Name</label><input id="pos-buyer-name" value="${esc(state.posBuyerName || '')}" placeholder="Walk-in / Company name"></div>
                  <div class="field" style="margin-bottom:6px;"><label>Buyer PAN (9 digits)</label><input id="pos-buyer-pan" maxlength="9" value="${esc(state.posBuyerPan || '')}" placeholder="Optional"></div>
                </div>
              </details>

              <div class="pay-tabs">
                <button type="button" class="pay-tab ${state.posPayment === 'cash' ? 'active' : ''}" data-pos-pay="cash">Cash</button>
                <button type="button" class="pay-tab ${state.posPayment === 'online' ? 'active' : ''}" data-pos-pay="online">Online / QR</button>
                <button type="button" class="pay-tab ${state.posPayment === 'udhaar' ? 'active' : ''}" data-pos-pay="udhaar">Udhaar</button>
              </div>

              ${state.posPayment === 'udhaar' ? `
                <div class="field">
                  <label>Udhaar Customer *</label>
                  <div style="display:flex;gap:8px;">
                    <select id="pos-customer" style="flex:1;">
                      <option value="">-- Select customer --</option>
                      ${(state.customers || []).map((c) => `<option value="${c.id}" ${String(c.id) === String(state.posCustomerId) ? 'selected' : ''}>${esc(c.name)} (${esc(c.phone || 'No phone')}) · Bal ${money(shop, c.balance)}</option>`).join('')}
                    </select>
                    <button type="button" class="btn btn-sm btn-outline" data-action="modal-customer">+ New</button>
                  </div>
                </div>
              ` : ''}

              <div style="background:var(--surface-subtle);border-radius:10px;padding:12px;margin:12px 0;font-size:13px;display:grid;gap:4px;">
                <div style="display:flex;justify-content:space-between;"><span>Gross Amount</span><strong>${money(shop, subtotal)}</strong></div>
                ${disc > 0 ? `<div style="display:flex;justify-content:space-between;color:var(--danger);"><span>Discount</span><strong>-${money(shop, disc)}</strong></div>` : ''}
                ${vatPct > 0 ? `<div style="display:flex;justify-content:space-between;"><span>VAT (${qty(vatPct)}% ${vatMode})</span><strong>${money(shop, vatAmt)}</strong></div>` : ''}
                <div style="display:flex;justify-content:space-between;font-size:17px;padding-top:6px;border-top:1px solid var(--border);color:var(--brand);">
                  <strong>Net Payable</strong><strong>${money(shop, total)}</strong>
                </div>
              </div>

              <button type="button" id="btn-submit-sale" class="btn btn-lg btn-accent" style="width:100%;" ${!cart.length || state.submitting ? 'disabled' : ''}>
                ${state.submitting ? 'Generating Bill…' : 'Complete Sale & Generate Nepal Bill'}
              </button>
            </div>
          </div>
        </div>
        ${cart.length ? `
          <div class="pos-mobile-bar">
            <div>
              <div style="font-size:11.5px;opacity:0.88;">${cart.length} item(s) in bill</div>
              <strong style="font-size:16px;">${money(shop, total)}</strong>
            </div>
            <button type="button" class="btn btn-sm btn-accent" onclick="document.getElementById('hd-pos-bill-card')?.scrollIntoView({behavior:'smooth'})">Review &amp; Save Bill ↓</button>
          </div>
        ` : ''}
      ` : `
        <div class="card">
          <div class="card-head">
            <h3>All Bills</h3>
            <button class="btn btn-sm btn-accent" data-subtab="pos">${I.plus} New Bill</button>
          </div>
          ${(state.sales || []).length ? `
          <div class="desktop-only table-wrap"><table class="hd-table">
            <thead><tr><th>Bill No</th><th>Date (B.S. / A.D.)</th><th>Buyer / Items</th><th>Mode</th><th>Total</th><th>Profit</th><th>Actions</th></tr></thead>
            <tbody>
              ${state.sales.map((s) => `<tr>
                <td><strong>${esc(s.bill_number)}</strong>${s.status === 'cancelled' ? ' <span class="badge red">Cancelled</span>' : ''}</td>
                <td style="font-size:12px;color:var(--muted);">${s.bs_date ? `<strong>${esc(s.bs_date)}</strong> · ` : ''}${fmtDate(s.sold_at)}</td>
                <td>${esc(s.buyer_name || s.customer_name || 'Walk-in')} (${(s.items || []).length} items)</td>
                <td><span class="badge ${s.payment_type === 'udhaar' ? 'amber' : 'brand'}">${esc(s.payment_type.toUpperCase())}</span></td>
                <td><strong>${money(shop, s.total)}</strong></td>
                <td style="color:var(--success);font-weight:600;">${s.status === 'cancelled' ? '—' : money(shop, s.profit)}</td>
                <td>
                  <div style="display:flex;gap:6px;">
                    <button class="btn btn-sm btn-outline" data-open-bill="${s.id}">View / Print</button>
                    ${s.status === 'done' ? `<button class="btn btn-sm btn-danger" data-cancel-sale="${s.id}">Cancel</button>` : ''}
                  </div>
                </td>
              </tr>`).join('')}
            </tbody>
          </table></div>
          <div class="mobile-only m-list">
            ${state.sales.map((s) => `
              <div class="m-item">
                <div class="m-item-top">
                  <div>
                    <div class="m-item-title">${esc(s.bill_number)} ${s.status === 'cancelled' ? '<span class="badge red">Cancelled</span>' : ''}</div>
                    <div class="m-item-sub">${s.bs_date ? `${esc(s.bs_date)} · ` : ''}${esc(s.buyer_name || s.customer_name || 'Walk-in')} · ${(s.items || []).length} items</div>
                  </div>
                  <div style="text-align:right;">
                    <strong style="font-size:15.5px;">${money(shop, s.total)}</strong>
                    <div style="margin-top:3px;"><span class="badge ${s.payment_type === 'udhaar' ? 'amber' : 'brand'}">${esc(s.payment_type.toUpperCase())}</span></div>
                  </div>
                </div>
                <div class="m-item-actions">
                  <button class="btn btn-sm btn-outline" data-open-bill="${s.id}">View / Print</button>
                  ${s.status === 'done' ? `<button class="btn btn-sm btn-danger" data-cancel-sale="${s.id}">Cancel Bill</button>` : ''}
                </div>
              </div>
            `).join('')}
          </div>
          ` : `<div class="empty"><strong>No bills recorded yet</strong>Complete a sale to see your Nepal PAN/VAT bills here.</div>`}
        </div>
      `}
    `;
  }

  // ==================== 3. INVENTORY ====================
  function renderInventory(state) {
    const shop = state.activeShop;
    const sub = state.subTab || 'products';
    const q = (state.prodQuery || '').trim().toLowerCase();
    const products = (state.products || []).filter((p) => !q || `${p.name} ${p.barcode || ''} ${p.category || ''}`.toLowerCase().includes(q));
    const lowStock = (state.products || []).filter((p) => p.is_active && p.is_low_stock);
    const limit = window.HD_BOOT?.freeProductLimit || 50;

    return `
      <div class="subtabs">
        <button class="subtab ${sub === 'products' ? 'active' : ''}" data-subtab="products">Products (${(state.products || []).length})</button>
        <button class="subtab ${sub === 'low' ? 'active' : ''}" data-subtab="low">Low Stock (${lowStock.length})</button>
        <button class="subtab ${sub === 'purchases' ? 'active' : ''}" data-subtab="purchases">Purchases</button>
        <button class="subtab ${sub === 'movements' ? 'active' : ''}" data-subtab="movements">Stock Log</button>
      </div>

      ${sub === 'products' ? `
        <div class="card">
          <div class="card-head">
            <div>
              <h3>Shop Products</h3>
              <span style="font-size:12px;color:var(--muted);">${shop.plan === 'pro' ? 'Pro Plan · Unlimited products' : `Free Plan · ${(state.products || []).length} / ${limit} active products`}</span>
            </div>
            <div class="action-row">
              <button class="btn btn-sm btn-outline" data-action="modal-loose">Import Loose</button>
              <button class="btn btn-sm btn-accent" data-action="modal-product">${I.plus} Add Product</button>
            </div>
          </div>
          <div class="field"><input type="search" id="prod-search" value="${esc(state.prodQuery || '')}" placeholder="Search by product name, barcode, or category…"></div>
          ${products.length ? `
          <div class="desktop-only table-wrap"><table class="hd-table">
            <thead><tr><th>Product</th><th>Buy / Sell</th><th>Stock</th><th>Online Store</th><th>Actions</th></tr></thead>
            <tbody>
              ${products.map((p) => `<tr>
                <td>
                  <div style="display:flex;align-items:center;gap:10px;">
                    ${thumb(p.image_url, p.name)}
                    <div>
                      <strong>${esc(p.name)}</strong> ${p.is_loose ? '<span class="badge brand">Loose</span>' : ''}
                      <div style="font-size:12px;color:var(--muted);">${esc(p.category || 'General')}${p.barcode ? ` · #${esc(p.barcode)}` : ''}</div>
                    </div>
                  </div>
                </td>
                <td>
                  <div style="font-size:11.5px;color:var(--muted);">Buy ${money(shop, p.buy_price)}</div>
                  <strong>${money(shop, p.sell_price)} / ${esc(p.unit)}</strong>
                </td>
                <td><span class="badge ${p.is_low_stock ? 'red' : 'green'}">${qty(p.stock_qty)} ${esc(p.unit)}</span></td>
                <td>
                  <label class="switch">
                    <input type="checkbox" data-toggle-online="${p.id}" ${p.is_visible_online ? 'checked' : ''}>
                    <span class="slider"></span>
                  </label>
                </td>
                <td>
                  <div style="display:flex;gap:6px;">
                    <button class="btn btn-sm btn-outline" data-edit-product="${p.id}">Edit</button>
                    <button class="btn btn-sm btn-outline" data-barcode-product="${p.id}">Barcode</button>
                    <button class="btn btn-sm btn-danger" data-del-product="${p.id}">Remove</button>
                  </div>
                </td>
              </tr>`).join('')}
            </tbody>
          </table></div>
          <div class="mobile-only m-list">
            ${products.map((p) => `
              <div class="m-item">
                <div class="m-item-top">
                  <div class="m-item-main">
                    ${thumb(p.image_url, p.name)}
                    <div style="min-width:0;">
                      <div class="m-item-title">${esc(p.name)}</div>
                      <div class="m-item-sub">${esc(p.category || 'General')}${p.barcode ? ` · #${esc(p.barcode)}` : ''}</div>
                    </div>
                  </div>
                  <div style="display:flex;flex-direction:column;align-items:flex-end;gap:3px;">
                    <label class="switch" title="List online">
                      <input type="checkbox" data-toggle-online="${p.id}" ${p.is_visible_online ? 'checked' : ''}>
                      <span class="slider"></span>
                    </label>
                    <span style="font-size:10px;color:var(--muted);font-weight:600;">${p.is_visible_online ? 'Online' : 'Hidden'}</span>
                  </div>
                </div>
                <div class="m-item-meta">
                  <div><strong style="color:var(--brand);">${money(shop, p.sell_price)}</strong> <span style="font-size:12px;color:var(--muted);">/ ${esc(p.unit)} · Buy ${money(shop, p.buy_price)}</span></div>
                  <span class="badge ${p.is_low_stock ? 'red' : 'green'}">Stock: ${qty(p.stock_qty)} ${esc(p.unit)}</span>
                </div>
                <div class="m-item-actions">
                  <button class="btn btn-sm btn-outline" data-edit-product="${p.id}">Edit</button>
                  <button class="btn btn-sm btn-outline" data-barcode-product="${p.id}">Barcode</button>
                  <button class="btn btn-sm btn-danger" data-del-product="${p.id}">Remove</button>
                </div>
              </div>
            `).join('')}
          </div>
          ` : `<div class="empty"><strong>No products in your Pasal yet</strong>Add your own product or import Nepali staples with photos in 1 click.</div>`}
        </div>
      ` : sub === 'low' ? `
        <div class="card">
          <div class="card-head">
            <h3>What to Buy Tomorrow (${lowStock.length})</h3>
            <div class="action-row">
              ${lowStock.length ? `<a class="btn btn-sm btn-wa" target="_blank" href="https://wa.me/?text=${encodeURIComponent(`Restock List - ${shop.name}\n\n` + lowStock.map((p, i) => `${i + 1}. ${p.name} (Left: ${qty(p.stock_qty)} ${p.unit})`).join('\n'))}">WhatsApp List</a>` : ''}
              <button class="btn btn-sm btn-accent" data-action="modal-purchase">Record Purchase</button>
            </div>
          </div>
          ${lowStock.length ? `
          <div class="desktop-only table-wrap"><table class="hd-table">
            <thead><tr><th>Product</th><th>Remaining</th><th>Alert Level</th><th></th></tr></thead>
            <tbody>
              ${lowStock.map((p) => `<tr>
                <td><strong>${esc(p.name)}</strong></td>
                <td><span class="badge red">${qty(p.stock_qty)} ${esc(p.unit)}</span></td>
                <td>${p.low_stock_level ?? 0} ${esc(p.unit)}</td>
                <td><button class="btn btn-sm btn-outline" data-adjust-prod="${p.id}">Adjust</button></td>
              </tr>`).join('')}
            </tbody>
          </table></div>
          <div class="mobile-only m-list">
            ${lowStock.map((p) => `
              <div class="m-item">
                <div class="m-item-top">
                  <div><div class="m-item-title">${esc(p.name)}</div><div class="m-item-sub">Alert level: ${p.low_stock_level ?? 0} ${esc(p.unit)}</div></div>
                  <span class="badge red">${qty(p.stock_qty)} ${esc(p.unit)}</span>
                </div>
                <button class="btn btn-sm btn-outline" style="width:100%;" data-adjust-prod="${p.id}">Adjust Stock</button>
              </div>
            `).join('')}
          </div>
          ` : `<div class="empty"><strong>All shelves are stocked!</strong>No items are below their low-stock threshold.</div>`}
        </div>
      ` : sub === 'purchases' ? `
        <div class="card">
          <div class="card-head">
            <h3>Wholesaler Purchases</h3>
            <button class="btn btn-sm btn-accent" data-action="modal-purchase">${I.plus} Record Purchase</button>
          </div>
          ${(state.purchases || []).length ? `
          <div class="desktop-only table-wrap"><table class="hd-table">
            <thead><tr><th>Supplier</th><th>Date</th><th>Total</th><th>Paid</th></tr></thead>
            <tbody>
              ${state.purchases.map((pur) => `<tr>
                <td><strong>${esc(pur.supplier || 'Wholesaler')}</strong><div style="font-size:12px;color:var(--muted);">${esc(pur.note || '')}</div></td>
                <td style="font-size:12.5px;color:var(--muted);">${fmtDate(pur.purchased_at)}</td>
                <td><strong>${money(shop, pur.total)}</strong></td>
                <td style="color:${Number(pur.amount_paid) < Number(pur.total) ? 'var(--danger)' : 'var(--success)'};font-weight:600;">${money(shop, pur.amount_paid)}</td>
              </tr>`).join('')}
            </tbody>
          </table></div>
          <div class="mobile-only m-list">
            ${state.purchases.map((pur) => `
              <div class="m-item">
                <div class="m-item-top">
                  <div><div class="m-item-title">${esc(pur.supplier || 'Wholesaler')}</div><div class="m-item-sub">${fmtDate(pur.purchased_at)}</div></div>
                  <strong>${money(shop, pur.total)}</strong>
                </div>
                <div class="m-item-meta">
                  <span style="color:var(--muted);">${esc(pur.note || 'Wholesaler restock')}</span>
                  <span class="badge ${Number(pur.amount_paid) < Number(pur.total) ? 'red' : 'green'}">Paid ${money(shop, pur.amount_paid)}</span>
                </div>
              </div>
            `).join('')}
          </div>
          ` : `<div class="empty"><strong>No purchases logged yet</strong>Log wholesaler restocks to automatically update inventory &amp; supplier dues.</div>`}
        </div>
      ` : `
        <div class="card">
          <div class="card-head">
            <h3>Stock Movement Audit Log</h3>
            <button class="btn btn-sm btn-outline" data-action="modal-adjust">Manual Correction</button>
          </div>
          ${(state.movements || []).length ? `
          <div class="desktop-only table-wrap"><table class="hd-table">
            <thead><tr><th>Product &amp; Date</th><th>Change</th><th>Resulting</th><th>Reason</th></tr></thead>
            <tbody>
              ${state.movements.map((m) => `<tr>
                <td><strong>${esc(m.product?.name || `#${m.product_id}`)}</strong><div style="font-size:11.5px;color:var(--muted);">${fmtDate(m.created_at)}</div></td>
                <td><span class="badge ${Number(m.delta) >= 0 ? 'green' : 'amber'}">${Number(m.delta) >= 0 ? '+' : ''}${qty(m.delta)}</span></td>
                <td>${qty(m.resulting_qty)}</td>
                <td><span class="badge">${esc(m.reason)}</span> <span style="font-size:12px;color:var(--muted);">${esc(m.note || '')}</span></td>
              </tr>`).join('')}
            </tbody>
          </table></div>
          <div class="mobile-only m-list">
            ${state.movements.map((m) => `
              <div class="m-item">
                <div class="m-item-top">
                  <div><div class="m-item-title">${esc(m.product?.name || `#${m.product_id}`)}</div><div class="m-item-sub">${fmtDate(m.created_at)}</div></div>
                  <span class="badge ${Number(m.delta) >= 0 ? 'green' : 'amber'}">${Number(m.delta) >= 0 ? '+' : ''}${qty(m.delta)} → ${qty(m.resulting_qty)}</span>
                </div>
                <div class="m-item-sub"><span class="badge">${esc(m.reason)}</span> ${esc(m.note || '')}</div>
              </div>
            `).join('')}
          </div>
          ` : `<div class="empty">No stock movements logged yet.</div>`}
        </div>
      `}
    `;
  }

  // ==================== 4. MY WEBSITE & ORDERS ====================
  function renderStorefront(state) {
    const shop = state.activeShop;
    const sub = state.subTab || 'design';
    const errs = state.formErrors || {};
    const tpl = state.storeTpl || shop.theme_template || 'classic-kirana';
    const orders = state.orders || [];

    return `
      <div class="subtabs">
        <button class="subtab ${sub === 'design' ? 'active' : ''}" data-subtab="design">Website Template &amp; Settings</button>
        <button class="subtab ${sub === 'orders' ? 'active' : ''}" data-subtab="orders">Incoming Orders (${orders.filter((o) => !['delivered', 'cancelled'].includes(o.status)).length})</button>
      </div>

      ${sub === 'design' ? `
        <div class="card" style="margin-bottom:14px;">
          <div style="margin-bottom:12px;">
            <span class="badge ${shop.store_paused ? 'red' : 'green'}">${shop.store_paused ? 'Store Paused' : 'Live & Accepting Orders'}</span>
            <div class="store-url-box" style="margin-top:10px;">${esc(shop.store_url)}</div>
          </div>
          <div class="store-actions-grid" style="display:flex;gap:8px;flex-wrap:wrap;">
            <button class="btn btn-sm btn-outline" data-copy="${esc(shop.store_url)}">Copy Link</button>
            <a class="btn btn-sm" href="${esc(shop.store_url)}" target="_blank">Open Website ${I.external}</a>
            <a class="btn btn-sm btn-wa" target="_blank" href="https://wa.me/?text=${encodeURIComponent(`Shop online at ${shop.name} & order via WhatsApp:\n${shop.store_url}`)}">WhatsApp</a>
            <button class="btn btn-sm ${shop.store_paused ? 'btn-accent' : 'btn-outline'}" data-action="toggle-pause">${shop.store_paused ? 'Resume' : 'Pause Store'}</button>
          </div>
        </div>

        <div class="card">
          <div class="card-head"><h3>Customize Your Shop Website Template</h3></div>
          <form id="form-storefront-design">
            <input type="hidden" name="theme_template" value="${esc(tpl)}">
            <div class="template-grid">
              ${TEMPLATES.map((t) => `
                <div class="template-card ${tpl === t.id ? 'selected' : ''}" data-store-tpl="${t.id}">
                  <div class="template-preview" style="background:${t.bg};color:${t.fg};">
                    <span style="font-size:11px;opacity:0.85;">Template</span>
                    <strong style="font-size:13.5px;">${esc(t.name)}</strong>
                  </div>
                  <div style="font-size:12px;color:var(--muted);">${esc(t.desc)}</div>
                </div>
              `).join('')}
            </div>

            <div class="form-grid">
              <div class="field"><label>Website Tagline</label><input name="tagline" value="${esc(shop.tagline || '')}" placeholder="e.g. Fresh groceries delivered in 30 mins"></div>
              <div class="field"><label>Opening Hours</label><input name="opening_hours" value="${esc(shop.opening_hours || '')}" placeholder="7:00 AM – 9:00 PM Daily"></div>
              <div class="field ${errs.accent_color ? 'has-error' : ''}"><label>Brand Accent Color</label><input name="accent_color" type="color" value="${esc(shop.accent_color || '#0F5C4C')}" style="height:42px;padding:4px;"></div>
              <div class="field">
                <label>Home Delivery</label>
                <select name="delivery_enabled">
                  <option value="1" ${shop.delivery_enabled ? 'selected' : ''}>Enabled (Pickup + Home Delivery)</option>
                  <option value="0" ${!shop.delivery_enabled ? 'selected' : ''}>Self-Pickup Only</option>
                </select>
              </div>
              <div class="field"><label>Delivery Fee (${esc(shop.currency_symbol)})</label><input name="delivery_fee" type="number" step="1" min="0" value="${esc(shop.delivery_fee || 0)}"></div>
              <div class="field"><label>Minimum Order (${esc(shop.currency_symbol)})</label><input name="min_order_amount" type="number" step="1" min="0" value="${esc(shop.min_order_amount || 0)}"></div>
              <div class="field"><label>Upload Shop Logo (PNG/JPG)</label><input name="logo" type="file" accept="image/*"></div>
              <div class="field"><label>Upload Hero Banner Image (Optional)</label><input name="banner" type="file" accept="image/*"></div>
            </div>
            <button type="submit" class="btn btn-accent" ${state.submitting ? 'disabled' : ''}>${state.submitting ? 'Saving website…' : 'Save & Publish Website Design'}</button>
          </form>
        </div>
      ` : `
        <div class="card">
          <div class="card-head">
            <h3>Online Orders From ${esc(shop.store_url)}</h3>
            <button class="btn btn-sm btn-outline" data-action="refresh-data">Refresh</button>
          </div>
          ${orders.length ? orders.map((o) => `
            <div style="border:1px solid var(--border);border-radius:12px;padding:15px;margin-bottom:12px;">
              <div style="display:flex;justify-content:space-between;align-items:start;gap:10px;margin-bottom:8px;">
                <div>
                  <strong>${esc(o.order_number)} · ${esc(o.customer_name)}</strong>
                  <div style="font-size:12.5px;color:var(--muted);">${esc(o.phone)} · ${o.mode === 'delivery' ? `Delivery (${esc(o.address || '')})` : 'Self-Pickup'} · ${fmtDate(o.created_at)}</div>
                </div>
                <span class="badge ${o.status === 'delivered' ? 'green' : o.status === 'cancelled' ? 'red' : 'amber'}">${esc(o.status.toUpperCase())}</span>
              </div>
              <div style="background:var(--surface-subtle);border-radius:8px;padding:9px 11px;font-size:13px;margin-bottom:10px;">
                ${(o.items || []).map((i) => `<div>• ${esc(i.name)} × ${qty(i.qty)} ${esc(i.unit)} = <strong>${money(shop, i.line_total)}</strong></div>`).join('')}
                ${o.note ? `<div style="margin-top:4px;color:var(--muted);">Note: ${esc(o.note)}</div>` : ''}
              </div>
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
                <strong style="font-size:15.5px;color:var(--brand);">Total: ${money(shop, o.total)}</strong>
                <div style="display:flex;gap:6px;flex-wrap:wrap;">
                  ${o.status === 'new' ? `<button class="btn btn-sm btn-outline" data-order-status="${o.id}:accepted">Accept</button>` : ''}
                  ${['new', 'accepted'].includes(o.status) ? `<button class="btn btn-sm btn-outline" data-order-status="${o.id}:ready">Mark Ready</button>` : ''}
                  ${!['delivered', 'cancelled'].includes(o.status) ? `
                    <button class="btn btn-sm btn-accent" data-fulfill-order="${o.id}:cash">Fulfill (Cash Bill)</button>
                    <button class="btn btn-sm" data-fulfill-order="${o.id}:online">Fulfill (Online Bill)</button>
                    <button class="btn btn-sm btn-danger" data-order-status="${o.id}:cancelled">Cancel</button>
                  ` : ''}
                </div>
              </div>
            </div>
          `).join('') : `<div class="empty"><strong>No online orders yet</strong>Open your live website link above and place a test order — it arrives right here!</div>`}
        </div>
      `}
    `;
  }

  // ==================== 5. UDHAAR & FINANCE ====================
  function renderFinance(state) {
    const shop = state.activeShop;
    const sub = state.subTab || 'udhaar';
    const customers = state.customers || [];
    const totalToCollect = customers.reduce((s, c) => s + Math.max(0, Number(c.balance || 0)), 0);
    const activeCust = state.selectedCustomerDetail;

    return `
      <div class="subtabs">
        <button class="subtab ${sub === 'udhaar' ? 'active' : ''}" data-subtab="udhaar">Udhaar / Khata</button>
        <button class="subtab ${sub === 'expenses' ? 'active' : ''}" data-subtab="expenses">Expenses</button>
        <button class="subtab ${sub === 'dues' ? 'active' : ''}" data-subtab="dues">Supplier Dues</button>
        <button class="subtab ${sub === 'reports' ? 'active' : ''}" data-subtab="reports">Top Selling</button>
      </div>

      ${sub === 'udhaar' ? `
        <div class="two-col">
          <div class="card">
            <div class="card-head">
              <div>
                <h3>Customers (${customers.length})</h3>
                <span style="font-size:12.5px;color:var(--accent-hover);font-weight:700;">Total to collect: ${money(shop, totalToCollect)}</span>
              </div>
              <button class="btn btn-sm btn-accent" data-action="modal-customer">${I.plus} Add Customer</button>
            </div>
            ${customers.length ? `
            <div class="desktop-only table-wrap"><table class="hd-table">
              <thead><tr><th>Customer</th><th>Balance</th><th>Actions</th></tr></thead>
              <tbody>
                ${customers.map((c) => `<tr>
                  <td>
                    <a href="#" data-select-customer="${c.id}" style="font-weight:700;color:var(--ink);">${esc(c.name)}</a>
                    <div style="font-size:12px;color:var(--muted);">${esc(c.phone || 'No phone')}</div>
                  </td>
                  <td><strong style="color:${Number(c.balance) > 0 ? 'var(--accent-hover)' : 'var(--success)'};">${money(shop, c.balance)}</strong></td>
                  <td>
                    <div style="display:flex;gap:6px;">
                      <button class="btn btn-sm btn-outline" data-pay-customer="${c.id}">Receive</button>
                      ${Number(c.balance) > 0 ? `<button class="btn btn-sm btn-wa" data-remind-customer="${c.id}">Remind</button>` : ''}
                    </div>
                  </td>
                </tr>`).join('')}
              </tbody>
            </table></div>
            <div class="mobile-only m-list">
              ${customers.map((c) => `
                <div class="m-item">
                  <div class="m-item-top">
                    <div>
                      <div class="m-item-title">${esc(c.name)}</div>
                      <div class="m-item-sub">${esc(c.phone || 'No phone')}</div>
                    </div>
                    <strong style="font-size:15.5px;color:${Number(c.balance) > 0 ? 'var(--accent-hover)' : 'var(--success)'};">${money(shop, c.balance)}</strong>
                  </div>
                  <div class="m-item-actions">
                    <button class="btn btn-sm btn-outline" data-select-customer="${c.id}">Ledger</button>
                    <button class="btn btn-sm btn-outline" data-pay-customer="${c.id}">Receive</button>
                    ${Number(c.balance) > 0 ? `<button class="btn btn-sm btn-wa" data-remind-customer="${c.id}">Remind</button>` : ''}
                  </div>
                </div>
              `).join('')}
            </div>
            ` : `<div class="empty"><strong>No Udhaar customers yet</strong>Add customers here or directly during Udhaar billing.</div>`}
          </div>

          <div class="card desktop-only">
            <div class="card-head"><h3>${activeCust ? `${esc(activeCust.name)} — Ledger` : 'Customer Ledger'}</h3></div>
            ${activeCust ? `
              <div style="padding:12px;background:var(--surface-subtle);border-radius:10px;display:flex;justify-content:space-between;margin-bottom:12px;">
                <span>Outstanding Balance</span>
                <strong style="font-size:18px;color:var(--accent-hover);">${money(shop, activeCust.balance)}</strong>
              </div>
              ${(activeCust.ledger_entries || []).length ? `<div class="table-wrap"><table class="hd-table">
                <thead><tr><th>Date</th><th>Type</th><th>Amount</th><th>Note</th></tr></thead>
                <tbody>
                  ${activeCust.ledger_entries.map((l) => `<tr>
                    <td style="font-size:12px;color:var(--muted);">${fmtDate(l.entry_date)}</td>
                    <td><span class="badge ${l.type === 'credit' ? 'amber' : 'green'}">${esc(l.type.toUpperCase())}</span></td>
                    <td><strong>${money(shop, l.amount)}</strong></td>
                    <td style="font-size:12px;">${esc(l.note || '')}</td>
                  </tr>`).join('')}
                </tbody>
              </table></div>` : `<div class="empty">No ledger transactions yet.</div>`}
            ` : `<div class="empty">Click a customer name on the left to inspect their ledger.</div>`}
          </div>
        </div>
      ` : sub === 'expenses' ? `
        <div class="card">
          <div class="card-head">
            <h3>Shop Expenses</h3>
            <button class="btn btn-sm btn-accent" data-action="modal-expense">${I.plus} Add Expense</button>
          </div>
          ${(state.expenses || []).length ? `
          <div class="desktop-only table-wrap"><table class="hd-table">
            <thead><tr><th>Category &amp; Date</th><th>Amount</th><th>Note</th><th></th></tr></thead>
            <tbody>
              ${state.expenses.map((e) => `<tr>
                <td><span class="badge">${esc(e.category)}</span> <span style="font-size:12px;color:var(--muted);margin-left:6px;">${fmtDate(e.expense_date)}</span></td>
                <td><strong>${money(shop, e.amount)}</strong></td>
                <td style="font-size:12.5px;">${esc(e.note || '—')}</td>
                <td><button class="btn btn-sm btn-danger" data-del-expense="${e.id}">Delete</button></td>
              </tr>`).join('')}
            </tbody>
          </table></div>
          <div class="mobile-only m-list">
            ${state.expenses.map((e) => `
              <div class="m-item">
                <div class="m-item-top">
                  <div><span class="badge">${esc(e.category)}</span><div class="m-item-sub">${fmtDate(e.expense_date)}${e.note ? ` · ${esc(e.note)}` : ''}</div></div>
                  <strong>${money(shop, e.amount)}</strong>
                </div>
                <button class="btn btn-sm btn-danger" style="width:100%;" data-del-expense="${e.id}">Delete</button>
              </div>
            `).join('')}
          </div>
          ` : `<div class="empty"><strong>No expenses logged</strong>Log rent, electricity, salary, or transport to track true net profit.</div>`}
        </div>
      ` : sub === 'dues' ? `
        <div class="card">
          <div class="card-head">
            <h3>Supplier Dues (Money to Pay)</h3>
            <button class="btn btn-sm btn-accent" data-action="modal-due">${I.plus} Add Due</button>
          </div>
          ${(state.dues || []).filter((d) => Number(d.amount_owed) > 0).length ? `
          <div class="desktop-only table-wrap"><table class="hd-table">
            <thead><tr><th>Supplier</th><th>Amount Owed</th><th>Note</th><th></th></tr></thead>
            <tbody>
              ${state.dues.filter((d) => Number(d.amount_owed) > 0).map((d) => `<tr>
                <td><strong>${esc(d.supplier)}</strong></td>
                <td><strong style="color:var(--danger);">${money(shop, d.amount_owed)}</strong></td>
                <td style="font-size:12.5px;color:var(--muted);">${esc(d.note || '—')}</td>
                <td><button class="btn btn-sm btn-outline" data-pay-due="${d.id}">Record Payment</button></td>
              </tr>`).join('')}
            </tbody>
          </table></div>
          <div class="mobile-only m-list">
            ${state.dues.filter((d) => Number(d.amount_owed) > 0).map((d) => `
              <div class="m-item">
                <div class="m-item-top">
                  <div><div class="m-item-title">${esc(d.supplier)}</div><div class="m-item-sub">${esc(d.note || 'Supplier due')}</div></div>
                  <strong style="color:var(--danger);">${money(shop, d.amount_owed)}</strong>
                </div>
                <button class="btn btn-sm btn-outline" style="width:100%;" data-pay-due="${d.id}">Record Payment</button>
              </div>
            `).join('')}
          </div>
          ` : `<div class="empty"><strong>No pending supplier dues!</strong></div>`}
        </div>
      ` : `
        <div class="card">
          <div class="card-head"><h3>Top-Selling Products (${esc(state.dashFilter)})</h3></div>
          ${(state.dashboard?.top_selling || []).length ? `<div class="table-wrap"><table class="hd-table">
            <thead><tr><th>Product</th><th>Qty Sold</th><th>Sales</th><th>Profit</th></tr></thead>
            <tbody>
              ${state.dashboard.top_selling.map((t) => `<tr>
                <td><strong>${esc(t.product_name)}</strong></td>
                <td>${qty(t.total_qty)} ${esc(t.unit)}</td>
                <td>${money(shop, t.total_sales)}</td>
                <td style="color:var(--success);font-weight:600;">${money(shop, t.total_profit)}</td>
              </tr>`).join('')}
            </tbody>
          </table></div>` : `<div class="empty">Complete sales to see top-selling item analytics.</div>`}
        </div>
      `}
    `;
  }

  // ==================== 6. SETTINGS ====================
  function renderSettings(state) {
    const shop = state.activeShop;
    const sub = state.subTab || 'profile';
    const errs = state.formErrors || {};

    return `
      <div class="subtabs">
        <button class="subtab ${sub === 'profile' ? 'active' : ''}" data-subtab="profile">Shop Profile</button>
        <button class="subtab ${sub === 'billing' ? 'active' : ''}" data-subtab="billing">Nepal Bill &amp; PAN/VAT</button>
        <button class="subtab ${sub === 'account' ? 'active' : ''}" data-subtab="account">Account &amp; Security</button>
        <button class="subtab ${sub === 'plan' ? 'active' : ''}" data-subtab="plan">Subscription Plan</button>
      </div>

      ${sub === 'profile' ? `
        <div class="card" style="max-width:720px;">
          <div class="card-head"><h3>Shop Profile</h3></div>
          <form id="form-settings-profile">
            <div class="form-grid">
              <div class="field ${errs.name ? 'has-error' : ''}"><label>Shop Name *</label><input name="name" required value="${esc(shop.name)}">${fieldErr(errs, 'name')}</div>
              <div class="field"><label>Owner Name</label><input name="owner_name" value="${esc(shop.owner_name || '')}"></div>
              <div class="field"><label>WhatsApp / Phone</label><input name="phone" value="${esc(shop.phone || '')}"></div>
              <div class="field"><label>Address</label><input name="address" value="${esc(shop.address || '')}"></div>
              <div class="field">
                <label>Preferred Language</label>
                <select name="language_code">
                  <option value="en" ${shop.language_code === 'en' ? 'selected' : ''}>English</option>
                  <option value="ne" ${shop.language_code === 'ne' ? 'selected' : ''}>नेपाली (Nepali)</option>
                  <option value="hi" ${shop.language_code === 'hi' ? 'selected' : ''}>हिन्दी (Hindi)</option>
                </select>
              </div>
              <div class="field">
                <label>Currency Symbol</label>
                <select name="currency_symbol">
                  <option value="Rs." ${shop.currency_symbol === 'Rs.' ? 'selected' : ''}>Rs. (NPR)</option>
                  <option value="NPR" ${shop.currency_symbol === 'NPR' ? 'selected' : ''}>NPR</option>
                  <option value="₹" ${shop.currency_symbol === '₹' ? 'selected' : ''}>₹ (INR)</option>
                </select>
              </div>
            </div>
            <button type="submit" class="btn">Save Profile</button>
          </form>
        </div>
      ` : sub === 'billing' ? `
        <div class="card" style="max-width:720px;">
          <div class="card-head"><h3>Nepal PAN / VAT &amp; Invoice Numbering</h3></div>
          <form id="form-settings-billing">
            <div class="form-grid">
              <div class="field ${errs.pan_number ? 'has-error' : ''}">
                <label>Seller PAN Number (9 digits)</label>
                <input name="pan_number" maxlength="9" value="${esc(shop.pan_number || '')}" placeholder="e.g. 601234567">
                ${fieldErr(errs, 'pan_number')}
              </div>
              <div class="field"><label>VAT Registration No. (if VAT registered)</label><input name="vat_number" value="${esc(shop.vat_number || '')}"></div>
              <div class="field"><label>VAT Rate % (13 for Nepal VAT, 0 for non-VAT)</label><input name="vat_percent" type="number" step="0.1" min="0" max="100" value="${esc(shop.vat_percent || 0)}"></div>
              <div class="field">
                <label>VAT Calculation Mode</label>
                <select name="vat_mode">
                  <option value="inclusive" ${(shop.vat_mode || 'inclusive') === 'inclusive' ? 'selected' : ''}>VAT Inclusive (MRP includes VAT — Retail standard)</option>
                  <option value="exclusive" ${shop.vat_mode === 'exclusive' ? 'selected' : ''}>VAT Exclusive (Add 13% VAT on top — B2B standard)</option>
                </select>
              </div>
              <div class="field"><label>Bill Prefix</label><input name="bill_prefix" value="${esc(shop.bill_prefix || 'INV')}"></div>
              <div class="field"><label>Next Bill Number</label><input name="next_bill_number" type="number" min="1" value="${esc(shop.next_bill_number || 1)}"></div>
            </div>
            <button type="submit" class="btn">Save Nepal Billing Settings</button>
          </form>
        </div>
      ` : sub === 'account' ? `
        <div class="card" style="max-width:600px;">
          <div class="card-head"><h3>Account &amp; Password</h3></div>
          <p style="font-size:13px;color:var(--muted);margin-bottom:16px;">Signed in as <strong>${esc(state.user?.email)}</strong> (${esc(state.user?.auth_provider || 'email')})</p>
          <form id="form-change-password" style="margin-bottom:20px;">
            <div class="field ${errs.current_password ? 'has-error' : ''}"><label>Current Password</label><input name="current_password" type="password" required>${fieldErr(errs, 'current_password')}</div>
            <div class="field ${errs.password ? 'has-error' : ''}"><label>New Password (min 6 chars)</label><input name="password" type="password" required minlength="6">${fieldErr(errs, 'password')}</div>
            <div class="field"><label>Confirm New Password</label><input name="password_confirmation" type="password" required minlength="6"></div>
            <button type="submit" class="btn">Update Password</button>
          </form>
          <div style="padding-top:16px;border-top:1px solid var(--border);display:flex;justify-content:space-between;align-items:center;gap:10px;">
            <span style="font-size:12.5px;color:var(--muted);">Delete account and all associated shop records permanently.</span>
            <button type="button" class="btn btn-sm btn-danger" data-action="delete-account">Delete Account</button>
          </div>
        </div>
      ` : `
        <div class="card" style="max-width:740px;">
          <div class="card-head">
            <h3>Your Subscription Plan</h3>
            <span class="badge ${shop.plan === 'pro' ? 'green' : 'brand'}">${shop.plan === 'pro' ? 'PRO ACTIVE' : 'FREE PLAN'}</span>
          </div>
          <div class="plan-grid">
            <div style="border:1.5px solid ${shop.plan === 'free' ? 'var(--brand)' : 'var(--border)'};border-radius:14px;padding:18px;">
              <strong style="font-size:16px;">Starter (Free)</strong>
              <div style="font-size:24px;font-weight:800;margin:6px 0;">Rs. 0 <span style="font-size:13px;font-weight:500;color:var(--muted);">/ month</span></div>
              <ul style="font-size:13px;color:var(--muted);padding-left:18px;display:grid;gap:6px;margin-top:10px;">
                <li>Up to ${window.HD_BOOT?.freeProductLimit || 50} active products</li>
                <li>Live shop website at hamrodukan.com/store/…</li>
                <li>Nepal PAN/VAT billing &amp; thermal print</li>
                <li>Udhaar ledger &amp; WhatsApp reminders</li>
              </ul>
            </div>
            <div style="border:1.5px solid ${shop.plan === 'pro' ? 'var(--brand)' : 'var(--accent)'};border-radius:14px;padding:18px;background:var(--surface-subtle);">
              <strong style="font-size:16px;">HamroDukan Pro</strong>
              <div style="font-size:24px;font-weight:800;margin:6px 0;color:var(--brand);">Rs. 499 <span style="font-size:13px;font-weight:500;color:var(--muted);">/ month</span></div>
              <ul style="font-size:13px;color:#374151;padding-left:18px;display:grid;gap:6px;margin:10px 0 16px;">
                <li>Unlimited products &amp; categories</li>
                <li>All 3 customizable storefront templates</li>
                <li>Multi-device Mobile ↔ Web cloud sync</li>
                <li>Priority WhatsApp support &amp; daily cloud backup</li>
              </ul>
              ${shop.plan === 'pro'
                ? `<span class="badge green">Active on this Pasal</span>`
                : `<a class="btn btn-accent" style="width:100%;" target="_blank" href="https://wa.me/9779800000000?text=${encodeURIComponent(`Hello HamroDukan Team, I want to upgrade my shop "${shop.name}" (${shop.store_url}) to HamroDukan Pro via eSewa / Khalti / Fonepay.`)}">Upgrade via eSewa / Khalti / Fonepay</a>`}
            </div>
          </div>
        </div>
      `}
    `;
  }

  // ==================== APP SHELL ====================
  function renderShell(state) {
    const shop = state.activeShop;
    const navItems = [
      ['overview', 'Overview', I.home, 0],
      ['billing', 'Billing & Bills', I.receipt, 0],
      ['inventory', 'Inventory & Stock', I.box, state.dashboard?.low_stock_count || 0],
      ['storefront', 'My Website & Orders', I.store, state.dashboard?.pending_orders_count || 0],
      ['finance', 'Udhaar & Finance', I.wallet, 0],
      ['settings', 'Settings', I.settings, 0],
    ];
    const titles = {
      overview: 'Overview',
      billing: 'Billing & Nepal Invoices',
      inventory: 'Inventory, Purchases & Stock',
      storefront: 'My Website & Online Orders',
      finance: 'Udhaar, Expenses & Insights',
      settings: 'Settings',
    };

    let bodyHtml = '';
    if (state.section === 'overview') bodyHtml = renderOverview(state);
    else if (state.section === 'billing') bodyHtml = renderBilling(state);
    else if (state.section === 'inventory') bodyHtml = renderInventory(state);
    else if (state.section === 'storefront') bodyHtml = renderStorefront(state);
    else if (state.section === 'finance') bodyHtml = renderFinance(state);
    else bodyHtml = renderSettings(state);

    return `
      <div class="shell">
        <aside class="sidebar ${state.sidebarOpen ? 'open' : ''}" id="hd-sidebar">
          <div class="sb-head">
            <a href="${esc(window.HD_BOOT?.appOrigin || '/')}" class="sb-brand">
              <img src="${esc(window.HD_BOOT?.logoUrl)}" alt="HamroDukan">
              <span>HamroDukan</span>
            </a>
          </div>

          <div class="sb-shop">
            <select id="hd-shop-select" aria-label="Active Pasal">
              ${(state.shops || []).map((s) => `<option value="${s.id}" ${String(s.id) === String(shop.id) ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}
            </select>
            <div class="sb-store-url">
              <a href="${esc(shop.store_url)}" target="_blank">Open Live Store ${I.external}</a>
              <button type="button" class="btn btn-sm btn-ghost" style="padding:2px 6px;" data-action="open-wizard">+ Pasal</button>
            </div>
          </div>

          <nav class="sb-nav">
            ${navItems.map(([id, label, icon, count]) => `
              <button type="button" class="nav-link ${state.section === id ? 'active' : ''}" data-section="${id}">
                <span class="nav-link-left">${icon}<span>${label}</span></span>
                ${count > 0 ? `<span class="nav-count">${count}</span>` : ''}
              </button>
            `).join('')}
          </nav>

          <div class="sb-footer">
            <div class="avatar">${state.user?.avatar_url ? `<img src="${esc(state.user.avatar_url)}" alt="">` : esc((state.user?.name || 'O').slice(0, 2).toUpperCase())}</div>
            <div style="min-width:0;flex:1;">
              <strong style="display:block;font-size:12.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(state.user?.name)}</strong>
              <span style="display:block;font-size:11px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(state.user?.email)}</span>
            </div>
            <button type="button" class="hd-icon-btn" id="btn-logout" title="Sign out">${I.logout}</button>
          </div>
        </aside>

        <div class="main-wrap">
          <header class="topbar">
            <div class="topbar-title-wrap">
              <div class="topbar-title">${titles[state.section] || 'Overview'}</div>
              <div class="topbar-sub">${esc(shop.name)}</div>
            </div>
            <div class="topbar-actions">
              <a href="${esc(shop.store_url)}" target="_blank" class="btn btn-sm btn-outline topbar-hide-mobile">My Website ${I.external}</a>
              <button type="button" class="btn btn-sm btn-accent" data-go="billing">${I.plus} Bill</button>
            </div>
          </header>
          <main class="content">${bodyHtml}</main>
        </div>

        <!-- Always-visible Native-Style Mobile Bottom Navigation (no hidden 3-dot/hamburger) -->
        <nav class="mobile-bottom-nav" aria-label="Mobile Navigation">
          <button type="button" class="mb-nav-btn ${state.section === 'overview' && !state.moreOpen ? 'active' : ''}" data-section="overview">
            ${I.home}<span>Home</span>
          </button>
          <button type="button" class="mb-nav-btn ${state.section === 'billing' && !state.moreOpen ? 'active' : ''}" data-section="billing">
            ${I.receipt}<span>Bill</span>
          </button>
          <button type="button" class="mb-nav-btn ${state.section === 'inventory' && !state.moreOpen ? 'active' : ''}" data-section="inventory">
            ${I.box}<span>Products</span>
            ${(state.dashboard?.low_stock_count || 0) > 0 ? `<span class="mb-dot">${state.dashboard.low_stock_count}</span>` : ''}
          </button>
          <button type="button" class="mb-nav-btn ${state.section === 'storefront' && !state.moreOpen ? 'active' : ''}" data-section="storefront">
            ${I.store}<span>Website</span>
            ${(state.dashboard?.pending_orders_count || 0) > 0 ? `<span class="mb-dot">${state.dashboard.pending_orders_count}</span>` : ''}
          </button>
          <button type="button" class="mb-nav-btn ${state.moreOpen || ['finance', 'settings'].includes(state.section) ? 'active' : ''}" data-action="toggle-more">
            ${I.wallet}<span>More</span>
          </button>
        </nav>

        <!-- Clean Mobile "More" Bottom Sheet -->
        <div class="sidebar-backdrop ${state.moreOpen ? 'open' : ''}" data-action="close-more" aria-hidden="true"></div>
        <div class="mobile-more-sheet ${state.moreOpen ? 'open' : ''}" id="hd-more-sheet" aria-label="More Options">
          <div class="sheet-handle" data-action="close-more" title="Close"></div>
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
            <div>
              <strong style="font-size:15px;">${esc(shop.name)}</strong>
              <div style="font-size:12px;color:var(--muted);">${esc(state.user?.email)}</div>
            </div>
            <button type="button" class="hd-icon-btn" data-action="close-more" aria-label="Close menu">×</button>
          </div>
          ${(state.shops || []).length > 1 ? `
            <div class="field" style="margin-bottom:12px;">
              <label>Switch Pasal</label>
              <select id="hd-shop-select-mobile">
                ${state.shops.map((s) => `<option value="${s.id}" ${String(s.id) === String(shop.id) ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}
              </select>
            </div>
          ` : ''}
          <div style="display:grid;gap:8px;">
            <button type="button" class="nav-link ${state.section === 'finance' ? 'active' : ''}" data-section="finance" style="border:1px solid var(--border);padding:12px 14px;">
              <span class="nav-link-left">${I.wallet}<span>Udhaar, Expenses &amp; Reports</span></span>
            </button>
            <button type="button" class="nav-link ${state.section === 'settings' ? 'active' : ''}" data-section="settings" style="border:1px solid var(--border);padding:12px 14px;">
              <span class="nav-link-left">${I.settings}<span>Shop Profile, PAN/VAT &amp; Plan</span></span>
            </button>
            <a href="${esc(shop.store_url)}" target="_blank" class="nav-link" data-close-sheet style="border:1px solid var(--border);padding:12px 14px;">
              <span class="nav-link-left">${I.store}<span>Open Live Website</span></span>${I.external}
            </a>
            <button type="button" class="nav-link" data-pwa-install data-close-sheet style="border:1px solid var(--border);padding:12px 14px;background:var(--brand-soft);color:var(--brand);">
              <span class="nav-link-left">${I.plus}<span>Install HamroDukan App</span></span>
            </button>
            <button type="button" class="nav-link" data-action="open-wizard" style="border:1px solid var(--border);padding:12px 14px;">
              <span class="nav-link-left">${I.plus}<span>Create Another Pasal</span></span>
            </button>
            <button type="button" class="btn btn-danger" id="btn-logout" style="width:100%;margin-top:4px;">${I.logout} Sign Out</button>
          </div>
        </div>
      </div>
    `;
  }

  window.HdViews = {
    esc,
    money,
    qty,
    fmtDate,
    buildThermalText,
    renderNepalA4Invoice,
    renderBarcodeSvg,
    renderAuth,
    renderWizard,
    renderShell,
  };
})();
