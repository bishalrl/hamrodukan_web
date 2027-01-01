/**
 * Hamro Pasal / Hamro Dukan — Owner Web Portal Local-First Store & Cloud API Bridge
 *
 * Maintains multi-user, multi-shop offline state in localStorage with 1:1 schema parity
 * to the Flutter Drift database and Laravel 12 API, and syncs live inventory & orders
 * with both `store.html` (local browser storefront) and Laravel `/api/v1/*` when configured.
 */
(() => {
  const DB_KEY = 'hamropasal_owner_db_v1';
  const SESSION_KEY = 'hamropasal_owner_session_v1';

  function uid(prefix = 'id') {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  }

  function slugify(str) {
    return String(str || '')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'my-pasal';
  }

  function round2(n) {
    return Math.round((Number(n) || 0) * 100) / 100;
  }

  function round3(n) {
    return Math.round((Number(n) || 0) * 1000) / 1000;
  }

  function loadDB() {
    try {
      const raw = localStorage.getItem(DB_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.users) && Array.isArray(parsed.shops)) {
          return parsed;
        }
      }
    } catch (_) {}
    return { users: [], shops: [] };
  }

  function saveDB(db) {
    localStorage.setItem(DB_KEY, JSON.stringify(db));
  }

  function loadSession() {
    try {
      return JSON.parse(localStorage.getItem(SESSION_KEY) || 'null');
    } catch (_) {
      return null;
    }
  }

  function saveSession(session) {
    if (!session) localStorage.removeItem(SESSION_KEY);
    else localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  }

  function ensureShopShape(shop) {
    return {
      products: [],
      customers: [],
      ledgerEntries: [],
      sales: [],
      purchases: [],
      supplierDues: [],
      expenses: [],
      stockMovements: [],
      onlineOrders: [],
      syncQueue: [],
      storePaused: false,
      plan: 'free',
      languageCode: 'en',
      currencySymbol: '₹',
      panNumber: '',
      vatNumber: '',
      vatPercent: 0,
      billPrefix: 'INV',
      nextBillNumber: 1,
      ...shop,
    };
  }

  function syncLegacyStoreBridge(shop) {
    if (!shop) return;
    const onlineItems = (shop.products || [])
      .filter((p) => p.isActive && p.isVisibleOnline)
      .map((p, idx) => ({
        id: idx + 1,
        productId: p.id,
        slug: p.slug || slugify(p.name),
        name: p.name,
        nameNe: p.nameNe || '',
        categorySlug: slugify(p.category || 'general'),
        category: p.category || 'General',
        unit: p.unit || 'pcs',
        price: Number(p.sellPrice || 0),
        stock: Number(p.stockQty || 0),
        isLoose: Boolean(p.isLoose),
        image: p.imagePath || 'assets/app_icon.png',
        keywords: p.keywords || '',
      }));

    localStorage.setItem('hamropasal_demo_shop', JSON.stringify({
      shopId: shop.id,
      slug: shop.slug,
      name: shop.name,
      phone: shop.phone,
      address: shop.address,
      currency: shop.currencySymbol || '₹',
      storePaused: Boolean(shop.storePaused),
      items: onlineItems,
    }));
  }

  function enqueueSync(shop, type, clientId, payload) {
    shop.syncQueue = shop.syncQueue || [];
    shop.syncQueue.push({
      type,
      client_id: clientId,
      payload,
      created_at: new Date().toISOString(),
    });
    if (shop.syncQueue.length > 500) {
      shop.syncQueue = shop.syncQueue.slice(-500);
    }
  }

  // ==================== CLOUD API BRIDGE ====================
  async function apiRequest(path, { method = 'GET', body = null, token = null, shopId = null } = {}) {
    const cfg = window.HamroConfig.get();
    if (!cfg.API_BASE_URL) {
      throw new Error('API_NOT_CONFIGURED');
    }
    const headers = { Accept: 'application/json' };
    if (body !== null) headers['Content-Type'] = 'application/json';
    if (token) headers.Authorization = `Bearer ${token}`;
    if (shopId) headers['X-Shop-Id'] = String(shopId);

    const res = await fetch(`${cfg.API_BASE_URL}${path}`, {
      method,
      headers,
      body: body !== null ? JSON.stringify(body) : undefined,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.message || `Request failed (${res.status})`);
    }
    return data;
  }

  const OwnerStore = {
    uid,
    slugify,
    round2,
    round3,

    // ---------- Session & Auth ----------
    getSession() {
      const session = loadSession();
      if (!session?.userId) return null;
      const db = loadDB();
      const user = db.users.find((u) => u.id === session.userId);
      if (!user) return null;
      const shops = db.shops.filter((s) => s.userId === user.id).map(ensureShopShape);
      const activeShop = shops.find((s) => s.id === session.activeShopId) || shops[0] || null;
      return { ...session, user, shops, activeShop };
    },

    setActiveShop(shopId) {
      const s = loadSession();
      if (!s) return;
      s.activeShopId = shopId;
      saveSession(s);
      const db = loadDB();
      const shop = db.shops.find((x) => x.id === shopId);
      if (shop) syncLegacyStoreBridge(shop);
    },

    logout() {
      saveSession(null);
    },

    async continueWithGoogle({ idToken = null, demo = false, email, name, avatarUrl = null, googleId = null }) {
      const cleanEmail = String(email || '').trim().toLowerCase();
      let remoteAuth = null;

      // Try Laravel backend auth if API_BASE_URL is configured
      const cfg = window.HamroConfig.get();
      if (cfg.API_BASE_URL) {
        try {
          remoteAuth = await apiRequest('/auth/google', {
            method: 'POST',
            body: idToken
              ? { id_token: idToken, device_name: 'hamropasal-web' }
              : { demo: true, email: cleanEmail, name, avatar_url: avatarUrl, device_name: 'hamropasal-web' },
          });
        } catch (err) {
          console.warn('Cloud Google auth unavailable, continuing locally:', err.message);
        }
      }

      const resolvedEmail = (remoteAuth?.user?.email || cleanEmail || '').toLowerCase();
      const resolvedName = remoteAuth?.user?.name || name || resolvedEmail.split('@')[0] || 'Pasal Owner';
      const resolvedAvatar = remoteAuth?.user?.avatar_url || avatarUrl || null;
      const resolvedGoogleId = googleId || `google_${resolvedEmail}`;

      const db = loadDB();
      let user = db.users.find((u) => u.googleId === resolvedGoogleId || u.email === resolvedEmail);
      let isNew = false;

      if (!user) {
        isNew = true;
        user = {
          id: uid('usr'),
          name: resolvedName,
          email: resolvedEmail,
          phone: remoteAuth?.user?.phone || '',
          googleId: resolvedGoogleId,
          avatarUrl: resolvedAvatar,
          authProvider: 'google',
          createdAt: new Date().toISOString(),
        };
        db.users.push(user);
      } else {
        user.name = resolvedName || user.name;
        user.googleId = user.googleId || resolvedGoogleId;
        user.avatarUrl = resolvedAvatar || user.avatarUrl;
        user.authProvider = 'google';
      }

      // If remote returned a shop and user has no local shops yet, hydrate it
      if (remoteAuth?.shop && !db.shops.some((s) => s.userId === user.id)) {
        const rs = remoteAuth.shop;
        db.shops.push(ensureShopShape({
          id: uid('shop'),
          remoteId: rs.id,
          userId: user.id,
          name: rs.name,
          slug: rs.slug || slugify(rs.name),
          ownerName: rs.owner_name || user.name,
          phone: rs.phone || '',
          address: rs.address || '',
          languageCode: rs.language_code || 'en',
          currencySymbol: rs.currency_symbol || '₹',
          panNumber: rs.pan_number || '',
          vatNumber: rs.vat_number || '',
          vatPercent: Number(rs.vat_percent || 0),
          billPrefix: rs.bill_prefix || 'INV',
          nextBillNumber: Number(rs.next_bill_number || 1),
          plan: rs.plan || 'free',
          storePaused: Boolean(rs.store_paused),
        }));
      }

      saveDB(db);
      const userShops = db.shops.filter((s) => s.userId === user.id);
      const session = {
        userId: user.id,
        activeShopId: userShops[0]?.id || null,
        apiToken: remoteAuth?.token || null,
        cloudLinked: Boolean(remoteAuth?.token),
      };
      saveSession(session);
      if (userShops[0]) syncLegacyStoreBridge(userShops[0]);
      return { user, isNew, needsShopSetup: userShops.length === 0, cloudLinked: session.cloudLinked };
    },

    async registerEmail({ name, email, phone, password }) {
      const cleanEmail = String(email || '').trim().toLowerCase();
      if (!cleanEmail || !password || password.length < 6) {
        throw new Error('Enter a valid email and password (minimum 6 characters).');
      }
      const db = loadDB();
      if (db.users.some((u) => u.email === cleanEmail)) {
        throw new Error('An account with this email already exists. Please Sign In.');
      }
      const user = {
        id: uid('usr'),
        name: String(name || cleanEmail.split('@')[0]).trim(),
        email: cleanEmail,
        phone: String(phone || '').trim(),
        passwordHash: btoa(unescape(encodeURIComponent(password))),
        authProvider: 'email',
        avatarUrl: null,
        createdAt: new Date().toISOString(),
      };
      db.users.push(user);
      saveDB(db);
      saveSession({ userId: user.id, activeShopId: null, apiToken: null, cloudLinked: false });
      return { user, needsShopSetup: true };
    },

    async loginEmail({ email, password }) {
      const cleanEmail = String(email || '').trim().toLowerCase();
      const db = loadDB();
      const encoded = btoa(unescape(encodeURIComponent(password || '')));
      const user = db.users.find((u) => (u.email === cleanEmail || u.phone === cleanEmail) && u.passwordHash === encoded);
      if (!user) {
        throw new Error('Invalid email/phone or password.');
      }
      const userShops = db.shops.filter((s) => s.userId === user.id);
      saveSession({ userId: user.id, activeShopId: userShops[0]?.id || null, apiToken: null, cloudLinked: false });
      if (userShops[0]) syncLegacyStoreBridge(userShops[0]);
      return { user, needsShopSetup: userShops.length === 0 };
    },

    // ---------- Shop CRUD ----------
    async createShop(userId, input, starterSlugs = []) {
      const db = loadDB();
      const baseSlug = slugify(input.name);
      let uniqueSlug = baseSlug;
      let counter = 2;
      while (db.shops.some((s) => s.slug === uniqueSlug)) {
        uniqueSlug = `${baseSlug}-${counter++}`;
      }

      const catalog = window.HAMROPASAL_ITEMS || [];
      const starterProducts = catalog
        .filter((item) => starterSlugs.includes(item.slug))
        .map((item) => {
          const sellPrice = round2(item.price);
          const buyPrice = round2(sellPrice * 0.82);
          return {
            id: uid('prd'),
            slug: item.slug,
            name: item.name,
            nameNe: item.nameNe || '',
            barcode: '',
            unit: item.unit || 'kg',
            buyPrice,
            sellPrice,
            stockQty: Number(item.stock || 20),
            lowStockLevel: 5,
            category: item.category || 'General',
            imagePath: item.image || '',
            keywords: item.keywords || '',
            isLoose: true,
            isVisibleOnline: true,
            isActive: true,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          };
        });

      const shop = ensureShopShape({
        id: uid('shop'),
        remoteId: null,
        userId,
        name: String(input.name || '').trim(),
        slug: uniqueSlug,
        ownerName: String(input.ownerName || '').trim(),
        phone: String(input.phone || '').trim(),
        address: String(input.address || '').trim(),
        languageCode: input.languageCode || 'en',
        currencySymbol: input.currencySymbol || '₹',
        panNumber: String(input.panNumber || '').trim(),
        vatNumber: String(input.vatNumber || '').trim(),
        vatPercent: Number(input.vatPercent || 0),
        billPrefix: String(input.billPrefix || 'INV').trim() || 'INV',
        nextBillNumber: Math.max(1, parseInt(input.nextBillNumber || 1, 10) || 1),
        products: starterProducts,
        createdAt: new Date().toISOString(),
      });

      // Optionally register shop on Laravel backend if session has token
      const session = loadSession();
      if (session?.apiToken && window.HamroConfig.get().API_BASE_URL) {
        try {
          const res = await apiRequest('/shops', {
            method: 'POST',
            token: session.apiToken,
            body: {
              name: shop.name,
              owner_name: shop.ownerName,
              phone: shop.phone,
              address: shop.address,
              language_code: shop.languageCode,
              currency_symbol: shop.currencySymbol,
              pan_number: shop.panNumber,
              vat_number: shop.vatNumber,
              vat_percent: shop.vatPercent,
              bill_prefix: shop.billPrefix,
              next_bill_number: shop.nextBillNumber,
            },
          });
          if (res?.data?.id) {
            shop.remoteId = res.data.id;
            shop.slug = res.data.slug || shop.slug;
          }
        } catch (err) {
          console.warn('Cloud shop creation skipped (will sync later):', err.message);
        }
      }

      db.shops.push(shop);
      saveDB(db);
      if (session) {
        session.activeShopId = shop.id;
        saveSession(session);
      }
      syncLegacyStoreBridge(shop);
      return shop;
    },

    mutateShop(shopId, mutator) {
      const db = loadDB();
      const idx = db.shops.findIndex((s) => s.id === shopId);
      if (idx === -1) throw new Error('Shop not found.');
      const shop = ensureShopShape(db.shops[idx]);
      const result = mutator(shop);
      db.shops[idx] = shop;
      saveDB(db);
      syncLegacyStoreBridge(shop);
      return { shop, result };
    },

    updateShopProfile(shopId, patch) {
      return this.mutateShop(shopId, (shop) => {
        Object.assign(shop, {
          name: patch.name !== undefined ? String(patch.name).trim() : shop.name,
          ownerName: patch.ownerName !== undefined ? String(patch.ownerName).trim() : shop.ownerName,
          phone: patch.phone !== undefined ? String(patch.phone).trim() : shop.phone,
          address: patch.address !== undefined ? String(patch.address).trim() : shop.address,
          languageCode: patch.languageCode ?? shop.languageCode,
          currencySymbol: patch.currencySymbol ?? shop.currencySymbol,
          panNumber: patch.panNumber !== undefined ? String(patch.panNumber).trim() : shop.panNumber,
          vatNumber: patch.vatNumber !== undefined ? String(patch.vatNumber).trim() : shop.vatNumber,
          vatPercent: patch.vatPercent !== undefined ? Math.max(0, Number(patch.vatPercent) || 0) : shop.vatPercent,
          billPrefix: patch.billPrefix !== undefined ? (String(patch.billPrefix).trim() || 'INV') : shop.billPrefix,
          nextBillNumber: patch.nextBillNumber !== undefined ? Math.max(1, parseInt(patch.nextBillNumber, 10) || 1) : shop.nextBillNumber,
          storePaused: patch.storePaused !== undefined ? Boolean(patch.storePaused) : shop.storePaused,
          plan: patch.plan ?? shop.plan,
        });
      }).shop;
    },

    deleteShop(shopId) {
      const db = loadDB();
      db.shops = db.shops.filter((s) => s.id !== shopId);
      saveDB(db);
      const session = loadSession();
      if (session && session.activeShopId === shopId) {
        const next = db.shops.find((s) => s.userId === session.userId);
        session.activeShopId = next?.id || null;
        saveSession(session);
      }
    },

    // ---------- Products & Online Listings ----------
    upsertProduct(shopId, data) {
      return this.mutateShop(shopId, (shop) => {
        const now = new Date().toISOString();
        const existingIdx = data.id ? shop.products.findIndex((p) => p.id === data.id) : -1;

        if (existingIdx === -1) {
          const limit = window.HamroConfig.get().FREE_PRODUCT_LIMIT || 50;
          const activeCount = shop.products.filter((p) => p.isActive).length;
          if (shop.plan === 'free' && activeCount >= limit) {
            throw new Error(`Free plan limit reached (${limit} active products). Switch to Pro in Settings for unlimited items.`);
          }
        }

        const record = {
          id: existingIdx >= 0 ? shop.products[existingIdx].id : uid('prd'),
          slug: data.slug || slugify(data.name),
          name: String(data.name || '').trim(),
          nameNe: String(data.nameNe || '').trim(),
          barcode: String(data.barcode || '').trim(),
          unit: String(data.unit || 'pcs').trim(),
          buyPrice: round2(data.buyPrice),
          sellPrice: round2(data.sellPrice),
          stockQty: round3(Math.max(0, Number(data.stockQty) || 0)),
          lowStockLevel: data.lowStockLevel !== '' && data.lowStockLevel !== null && data.lowStockLevel !== undefined
            ? round3(Math.max(0, Number(data.lowStockLevel) || 0))
            : null,
          category: String(data.category || 'General').trim() || 'General',
          imagePath: data.imagePath || '',
          keywords: String(data.keywords || '').trim(),
          isLoose: Boolean(data.isLoose),
          isVisibleOnline: data.isVisibleOnline !== false,
          isActive: data.isActive !== false,
          createdAt: existingIdx >= 0 ? shop.products[existingIdx].createdAt : now,
          updatedAt: now,
        };

        if (existingIdx >= 0) {
          shop.products[existingIdx] = record;
        } else {
          shop.products.unshift(record);
          if (record.stockQty > 0) {
            shop.stockMovements.unshift({
              id: uid('mv'),
              productId: record.id,
              productName: record.name,
              delta: record.stockQty,
              resultingQty: record.stockQty,
              reason: 'initial',
              note: 'Opening stock',
              createdAt: now,
            });
          }
        }

        enqueueSync(shop, 'product.upsert', record.id, {
          name: record.name,
          barcode: record.barcode || null,
          unit: record.unit,
          buy_price: record.buyPrice,
          sell_price: record.sellPrice,
          stock_qty: record.stockQty,
          low_stock_level: record.lowStockLevel,
          category: record.category,
          image_path: record.imagePath || null,
          is_loose: record.isLoose,
          is_visible_online: record.isVisibleOnline,
          is_active: record.isActive,
        });

        return record;
      }).result;
    },

    importLooseItems(shopId, itemsToAdd) {
      return this.mutateShop(shopId, (shop) => {
        let added = 0;
        const now = new Date().toISOString();
        const limit = window.HamroConfig.get().FREE_PRODUCT_LIMIT || 50;

        for (const item of itemsToAdd) {
          const activeCount = shop.products.filter((p) => p.isActive).length;
          if (shop.plan === 'free' && activeCount >= limit) break;
          if (shop.products.some((p) => p.slug === item.slug && p.isActive)) continue;

          const rec = {
            id: uid('prd'),
            slug: item.slug,
            name: item.name,
            nameNe: item.nameNe || '',
            barcode: '',
            unit: item.unit || 'kg',
            buyPrice: round2(item.buyPrice ?? item.price * 0.82),
            sellPrice: round2(item.sellPrice ?? item.price),
            stockQty: round3(item.stockQty ?? 20),
            lowStockLevel: 5,
            category: item.category || 'General',
            imagePath: item.image || '',
            keywords: item.keywords || '',
            isLoose: true,
            isVisibleOnline: true,
            isActive: true,
            createdAt: now,
            updatedAt: now,
          };
          shop.products.unshift(rec);
          added++;
        }
        return added;
      }).result;
    },

    toggleProductField(shopId, productId, field) {
      return this.mutateShop(shopId, (shop) => {
        const p = shop.products.find((x) => x.id === productId);
        if (!p) return null;
        p[field] = !p[field];
        p.updatedAt = new Date().toISOString();
        return p;
      }).result;
    },

    // ---------- Sales & Billing ----------
    recordSale(shopId, { items, discount = 0, paymentType = 'cash', customerId = null, note = '' }) {
      return this.mutateShop(shopId, (shop) => {
        if (!items || !items.length) throw new Error('Add at least one item to complete the bill.');

        let customer = null;
        if (paymentType === 'udhaar') {
          customer = shop.customers.find((c) => c.id === customerId);
          if (!customer) throw new Error('Please select or add a customer for an Udhaar sale.');
        }

        const now = new Date().toISOString();
        const billNumber = `${shop.billPrefix || 'INV'}-${String(shop.nextBillNumber || 1).padStart(4, '0')}`;
        shop.nextBillNumber = (shop.nextBillNumber || 1) + 1;

        let subtotal = 0;
        let grossProfit = 0;
        const stockLowProducts = [];
        const saleItems = [];

        for (const line of items) {
          const product = shop.products.find((p) => p.id === line.productId);
          if (!product) throw new Error(`Product not found: ${line.name}`);
          const qty = round3(Number(line.qty));
          if (qty <= 0) continue;

          const sellPrice = round2(line.sellPrice ?? product.sellPrice);
          const buyPrice = round2(product.buyPrice);
          const lineTotal = round2(sellPrice * qty);
          const lineProfit = round2((sellPrice - buyPrice) * qty);

          subtotal += lineTotal;
          grossProfit += lineProfit;

          const prevQty = Number(product.stockQty || 0);
          const resultingQty = round3(Math.max(0, prevQty - qty));
          if (prevQty < qty) stockLowProducts.push(product.name);
          product.stockQty = resultingQty;
          product.updatedAt = now;

          saleItems.push({
            productId: product.id,
            productName: product.name,
            qty,
            unit: product.unit,
            sellPrice,
            buyPrice,
            lineTotal,
          });

          shop.stockMovements.unshift({
            id: uid('mv'),
            productId: product.id,
            productName: product.name,
            delta: -qty,
            resultingQty,
            reason: 'sale',
            note: `Bill ${billNumber}`,
            createdAt: now,
          });
        }

        const cleanDiscount = round2(Math.max(0, Number(discount) || 0));
        const taxableAmount = round2(Math.max(0, subtotal - cleanDiscount));
        const vatPct = Number(shop.vatPercent || 0);
        const vatAmount = vatPct > 0 ? round2((taxableAmount * vatPct) / 100) : 0;
        const total = round2(taxableAmount + vatAmount);
        const profit = round2(grossProfit - cleanDiscount);

        const sale = {
          id: uid('sale'),
          billNumber,
          soldAt: now,
          subtotal: round2(subtotal),
          discount: cleanDiscount,
          taxableAmount,
          vatAmount,
          total,
          profit,
          paymentType,
          customerId: customer?.id || null,
          customerName: customer?.name || null,
          status: 'done',
          note: String(note || '').trim(),
          items: saleItems,
          // Frozen shop & tax header snapshots (matches Drift v4 + Laravel)
          shopNameSnapshot: shop.name,
          shopAddressSnapshot: shop.address,
          shopPhoneSnapshot: shop.phone,
          panNumberSnapshot: shop.panNumber,
          vatNumberSnapshot: shop.vatNumber,
          vatPercentSnapshot: vatPct,
          currencySnapshot: shop.currencySymbol || '₹',
        };

        shop.sales.unshift(sale);

        if (customer) {
          customer.balance = round2((customer.balance || 0) + total);
          shop.ledgerEntries.unshift({
            id: uid('led'),
            customerId: customer.id,
            saleId: sale.id,
            type: 'credit',
            amount: total,
            entryDate: now,
            note: `Bill ${billNumber}`,
          });
        }

        enqueueSync(shop, 'sale.create', sale.id, {
          payment_type: paymentType,
          discount: cleanDiscount,
          sold_at: now,
          note: sale.note,
          items: saleItems.map((i) => ({
            product_id: i.productId,
            qty: i.qty,
            sell_price: i.sellPrice,
            buy_price: i.buyPrice,
          })),
        });

        return { sale, stockLowProducts };
      }).result;
    },

    cancelSale(shopId, saleId) {
      return this.mutateShop(shopId, (shop) => {
        const sale = shop.sales.find((s) => s.id === saleId);
        if (!sale || sale.status === 'cancelled') return sale;
        const now = new Date().toISOString();

        for (const item of sale.items || []) {
          const product = shop.products.find((p) => p.id === item.productId);
          if (!product) continue;
          const resultingQty = round3((product.stockQty || 0) + item.qty);
          product.stockQty = resultingQty;
          product.updatedAt = now;
          shop.stockMovements.unshift({
            id: uid('mv'),
            productId: product.id,
            productName: product.name,
            delta: item.qty,
            resultingQty,
            reason: 'cancelled_sale',
            note: `Cancelled ${sale.billNumber}`,
            createdAt: now,
          });
        }

        if (sale.paymentType === 'udhaar' && sale.customerId) {
          const customer = shop.customers.find((c) => c.id === sale.customerId);
          if (customer) {
            customer.balance = round2(Math.max(0, (customer.balance || 0) - sale.total));
            shop.ledgerEntries.unshift({
              id: uid('led'),
              customerId: customer.id,
              saleId: sale.id,
              type: 'reversal',
              amount: sale.total,
              entryDate: now,
              note: `Cancelled bill ${sale.billNumber}`,
            });
          }
        }

        sale.status = 'cancelled';
        return sale;
      }).result;
    },

    // ---------- Stock & Purchases ----------
    recordPurchase(shopId, { supplier, items, amountPaid = 0, updateBuyPrice = true, note = '' }) {
      return this.mutateShop(shopId, (shop) => {
        if (!items?.length) throw new Error('Add at least one item to record a purchase.');
        const now = new Date().toISOString();
        let total = 0;
        const lines = [];

        for (const line of items) {
          const product = shop.products.find((p) => p.id === line.productId);
          if (!product) continue;
          const qty = round3(Number(line.qty));
          const buyPrice = round2(Number(line.buyPrice));
          if (qty <= 0) continue;

          total += round2(qty * buyPrice);
          const resultingQty = round3((product.stockQty || 0) + qty);
          product.stockQty = resultingQty;
          if (updateBuyPrice && buyPrice > 0) product.buyPrice = buyPrice;
          product.updatedAt = now;

          lines.push({ productId: product.id, productName: product.name, qty, buyPrice, unit: product.unit });
          shop.stockMovements.unshift({
            id: uid('mv'),
            productId: product.id,
            productName: product.name,
            delta: qty,
            resultingQty,
            reason: 'purchase',
            note: supplier ? `Purchase from ${supplier}` : 'Wholesaler purchase',
            createdAt: now,
          });
        }

        total = round2(total);
        const paid = round2(Math.max(0, Number(amountPaid) || 0));
        const unpaid = round2(Math.max(0, total - paid));

        const purchase = {
          id: uid('pur'),
          supplier: String(supplier || 'Wholesaler').trim(),
          purchasedAt: now,
          total,
          amountPaid: paid,
          note: String(note || '').trim(),
          items: lines,
        };
        shop.purchases.unshift(purchase);

        if (unpaid > 0) {
          const existingDue = shop.supplierDues.find(
            (d) => d.supplier.toLowerCase() === purchase.supplier.toLowerCase()
          );
          if (existingDue) {
            existingDue.amountOwed = round2(existingDue.amountOwed + unpaid);
            existingDue.updatedAt = now;
          } else {
            shop.supplierDues.unshift({
              id: uid('due'),
              supplier: purchase.supplier,
              amountOwed: unpaid,
              note: `From purchase (${lines.length} items)`,
              updatedAt: now,
            });
          }
        }
        return purchase;
      }).result;
    },

    adjustStock(shopId, { productId, delta, reason = 'count_mismatch', note = '' }) {
      return this.mutateShop(shopId, (shop) => {
        const product = shop.products.find((p) => p.id === productId);
        if (!product) throw new Error('Product not found.');
        const numDelta = round3(Number(delta));
        if (!numDelta) throw new Error('Enter a non-zero adjustment quantity.');
        const now = new Date().toISOString();
        const resultingQty = round3(Math.max(0, (product.stockQty || 0) + numDelta));
        product.stockQty = resultingQty;
        product.updatedAt = now;
        const mv = {
          id: uid('mv'),
          productId: product.id,
          productName: product.name,
          delta: numDelta,
          resultingQty,
          reason,
          note: String(note || '').trim(),
          createdAt: now,
        };
        shop.stockMovements.unshift(mv);
        return mv;
      }).result;
    },

    // ---------- Udhaar / Khata ----------
    upsertCustomer(shopId, data) {
      return this.mutateShop(shopId, (shop) => {
        const name = String(data.name || '').trim();
        const phone = String(data.phone || '').trim();
        if (!name) throw new Error('Customer name is required.');

        const idx = data.id ? shop.customers.findIndex((c) => c.id === data.id) : -1;
        if (idx === -1 && phone && shop.customers.some((c) => c.phone === phone)) {
          throw new Error(`A customer with phone ${phone} already exists.`);
        }

        const record = {
          id: idx >= 0 ? shop.customers[idx].id : uid('cus'),
          name,
          phone,
          balance: idx >= 0 ? shop.customers[idx].balance : round2(Number(data.openingBalance || 0)),
          creditLimit: data.creditLimit !== '' && data.creditLimit !== null && data.creditLimit !== undefined
            ? round2(Number(data.creditLimit))
            : null,
          createdAt: idx >= 0 ? shop.customers[idx].createdAt : new Date().toISOString(),
        };

        if (idx >= 0) shop.customers[idx] = record;
        else {
          shop.customers.push(record);
          if (record.balance > 0) {
            shop.ledgerEntries.unshift({
              id: uid('led'),
              customerId: record.id,
              saleId: null,
              type: 'credit',
              amount: record.balance,
              entryDate: record.createdAt,
              note: 'Opening udhaar balance',
            });
          }
        }
        return record;
      }).result;
    },

    recordUdhaarPayment(shopId, customerId, amount, note = '') {
      return this.mutateShop(shopId, (shop) => {
        const customer = shop.customers.find((c) => c.id === customerId);
        if (!customer) throw new Error('Customer not found.');
        const cleanAmt = round2(Number(amount));
        if (cleanAmt <= 0) throw new Error('Payment amount must be greater than 0.');
        const now = new Date().toISOString();
        customer.balance = round2(Math.max(0, (customer.balance || 0) - cleanAmt));
        const entry = {
          id: uid('led'),
          customerId: customer.id,
          saleId: null,
          type: 'payment',
          amount: cleanAmt,
          entryDate: now,
          note: String(note || 'Payment received').trim(),
        };
        shop.ledgerEntries.unshift(entry);
        return { customer, entry };
      }).result;
    },

    // ---------- Expenses & Supplier Dues ----------
    addExpense(shopId, { category, amount, expenseDate, note = '' }) {
      return this.mutateShop(shopId, (shop) => {
        const cleanAmt = round2(Number(amount));
        if (cleanAmt <= 0) throw new Error('Expense amount must be greater than 0.');
        const exp = {
          id: uid('exp'),
          category: category || 'other',
          amount: cleanAmt,
          expenseDate: expenseDate ? new Date(expenseDate).toISOString() : new Date().toISOString(),
          note: String(note || '').trim(),
          createdAt: new Date().toISOString(),
        };
        shop.expenses.unshift(exp);
        enqueueSync(shop, 'expense.create', exp.id, {
          category: exp.category,
          amount: exp.amount,
          expense_date: exp.expenseDate,
          note: exp.note,
        });
        return exp;
      }).result;
    },

    deleteExpense(shopId, expenseId) {
      return this.mutateShop(shopId, (shop) => {
        shop.expenses = shop.expenses.filter((e) => e.id !== expenseId);
      });
    },

    addSupplierDue(shopId, { supplier, amountOwed, note = '' }) {
      return this.mutateShop(shopId, (shop) => {
        const amt = round2(Number(amountOwed));
        if (!supplier || amt <= 0) throw new Error('Enter supplier name and positive amount.');
        const due = {
          id: uid('due'),
          supplier: String(supplier).trim(),
          amountOwed: amt,
          note: String(note || '').trim(),
          updatedAt: new Date().toISOString(),
        };
        shop.supplierDues.unshift(due);
        return due;
      }).result;
    },

    paySupplierDue(shopId, dueId, amount) {
      return this.mutateShop(shopId, (shop) => {
        const due = shop.supplierDues.find((d) => d.id === dueId);
        if (!due) throw new Error('Supplier due not found.');
        const paid = round2(Number(amount));
        if (paid <= 0) throw new Error('Enter payment amount > 0.');
        due.amountOwed = round2(Math.max(0, due.amountOwed - paid));
        due.updatedAt = new Date().toISOString();
        due.lastPaidAmount = paid;
        // Track payment in expenses/cash book as supplier payment log
        shop.supplierPayments = shop.supplierPayments || [];
        shop.supplierPayments.unshift({
          id: uid('spay'),
          supplier: due.supplier,
          amount: paid,
          paidAt: new Date().toISOString(),
        });
        return due;
      }).result;
    },

    // ---------- Online Orders & Public Storefront Bridge ----------
    getPublicShopBySlug(slug) {
      const db = loadDB();
      if (slug) {
        const match = db.shops.find((s) => s.slug === slug);
        if (match) return ensureShopShape(match);
      }
      const session = loadSession();
      if (session?.activeShopId) {
        const active = db.shops.find((s) => s.id === session.activeShopId);
        if (active) return ensureShopShape(active);
      }
      return db.shops[0] ? ensureShopShape(db.shops[0]) : null;
    },

    createPublicOnlineOrder(slug, payload) {
      const db = loadDB();
      const idx = db.shops.findIndex((s) => s.slug === slug);
      if (idx === -1) return null;
      const shop = ensureShopShape(db.shops[idx]);
      if (shop.storePaused) throw new Error('This shop is currently paused and not accepting orders.');

      const orderNum = `ORD-${String((shop.onlineOrders?.length || 0) + 1).padStart(4, '0')}`;
      const order = {
        id: uid('ord'),
        orderNumber: orderNum,
        customerName: String(payload.customerName || '').trim(),
        phone: String(payload.phone || '').trim(),
        address: String(payload.address || '').trim(),
        mode: payload.mode || 'pickup',
        note: String(payload.note || '').trim(),
        total: round2(payload.total),
        status: 'new',
        saleId: null,
        items: payload.items || [],
        createdAt: new Date().toISOString(),
      };
      shop.onlineOrders.unshift(order);
      db.shops[idx] = shop;
      saveDB(db);
      return order;
    },

    updateOrderStatus(shopId, orderId, status) {
      return this.mutateShop(shopId, (shop) => {
        const order = shop.onlineOrders.find((o) => o.id === orderId);
        if (!order) return null;
        order.status = status;
        return order;
      }).result;
    },

    fulfillOnlineOrder(shopId, orderId, paymentType = 'cash') {
      const db = loadDB();
      const shop = ensureShopShape(db.shops.find((s) => s.id === shopId));
      const order = shop.onlineOrders.find((o) => o.id === orderId);
      if (!order) throw new Error('Order not found.');
      if (order.status === 'delivered' && order.saleId) {
        return { order, alreadyFulfilled: true };
      }

      const saleItems = (order.items || [])
        .map((it) => {
          const prod = shop.products.find((p) => p.id === it.productId || p.name === it.name);
          if (!prod) return null;
          return { productId: prod.id, name: prod.name, qty: it.qty, sellPrice: it.price ?? it.sellPrice ?? prod.sellPrice };
        })
        .filter(Boolean);

      if (!saleItems.length) throw new Error('None of the ordered products match current shop inventory.');

      const { sale, stockLowProducts } = this.recordSale(shopId, {
        items: saleItems,
        discount: 0,
        paymentType: paymentType === 'online' ? 'online' : 'cash',
        note: `Online Order ${order.orderNumber} (${order.customerName})`,
      });

      this.mutateShop(shopId, (s) => {
        const o = s.onlineOrders.find((x) => x.id === orderId);
        if (o) {
          o.status = 'delivered';
          o.saleId = sale.id;
          o.billNumber = sale.billNumber;
        }
      });

      return { sale, stockLowProducts };
    },

    // ---------- Analytics & Calculations ----------
    computeStats(shop, filter = 'today', customFrom = null, customTo = null) {
      const now = new Date();
      const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0);
      const endOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999);

      let from = startOfDay(now);
      let to = endOfDay(now);

      if (filter === 'yesterday') {
        const y = new Date(now);
        y.setDate(y.getDate() - 1);
        from = startOfDay(y);
        to = endOfDay(y);
      } else if (filter === 'week') {
        const w = new Date(now);
        w.setDate(w.getDate() - 6);
        from = startOfDay(w);
      } else if (filter === 'month') {
        from = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
      } else if (filter === 'all') {
        from = new Date(2000, 0, 1);
      } else if (filter === 'custom' && customFrom) {
        from = startOfDay(new Date(customFrom));
        to = customTo ? endOfDay(new Date(customTo)) : endOfDay(now);
      }

      const inRange = (iso) => {
        const t = new Date(iso).getTime();
        return t >= from.getTime() && t <= to.getTime();
      };

      const doneSales = (shop.sales || []).filter((s) => s.status === 'done' && inRange(s.soldAt));
      const periodExpenses = (shop.expenses || []).filter((e) => inRange(e.expenseDate));
      const periodUdhaarPayments = (shop.ledgerEntries || []).filter((l) => l.type === 'payment' && inRange(l.entryDate));
      const periodSupplierPayments = (shop.supplierPayments || []).filter((p) => inRange(p.paidAt));

      let salesTotal = 0, grossProfit = 0, cashTotal = 0, onlineTotal = 0, udhaarTotal = 0;
      const itemSalesMap = new Map();

      for (const s of doneSales) {
        salesTotal += Number(s.total || 0);
        grossProfit += Number(s.profit || 0);
        if (s.paymentType === 'cash') cashTotal += Number(s.total || 0);
        else if (s.paymentType === 'online') onlineTotal += Number(s.total || 0);
        else if (s.paymentType === 'udhaar') udhaarTotal += Number(s.total || 0);

        for (const it of s.items || []) {
          const cur = itemSalesMap.get(it.productName) || { name: it.productName, qty: 0, revenue: 0, profit: 0, unit: it.unit };
          cur.qty = round3(cur.qty + Number(it.qty || 0));
          cur.revenue = round2(cur.revenue + Number(it.lineTotal || 0));
          cur.profit = round2(cur.profit + (Number(it.sellPrice) - Number(it.buyPrice)) * Number(it.qty));
          itemSalesMap.set(it.productName, cur);
        }
      }

      const expensesTotal = round2(periodExpenses.reduce((sum, e) => sum + Number(e.amount || 0), 0));
      const udhaarCollected = round2(periodUdhaarPayments.reduce((sum, l) => sum + Number(l.amount || 0), 0));
      const supplierPaid = round2(periodSupplierPayments.reduce((sum, p) => sum + Number(p.amount || 0), 0));

      const toCollect = round2((shop.customers || []).reduce((sum, c) => sum + Math.max(0, Number(c.balance || 0)), 0));
      const toPay = round2((shop.supplierDues || []).reduce((sum, d) => sum + Math.max(0, Number(d.amountOwed || 0)), 0));

      const activeProducts = (shop.products || []).filter((p) => p.isActive);
      const lowStockItems = activeProducts
        .filter((p) => {
          const threshold = p.lowStockLevel !== null && p.lowStockLevel !== undefined ? Number(p.lowStockLevel) : 0;
          return Number(p.stockQty || 0) <= threshold;
        })
        .sort((a, b) => Number(a.stockQty || 0) - Number(b.stockQty || 0));

      const topSelling = Array.from(itemSalesMap.values()).sort((a, b) => b.revenue - a.revenue).slice(0, 6);
      const lowMargin = activeProducts
        .map((p) => ({
          ...p,
          marginPct: p.sellPrice > 0 ? round2(((p.sellPrice - p.buyPrice) / p.sellPrice) * 100) : 0,
        }))
        .sort((a, b) => a.marginPct - b.marginPct)
        .slice(0, 6);

      return {
        salesCount: doneSales.length,
        salesTotal: round2(salesTotal),
        grossProfit: round2(grossProfit),
        expensesTotal,
        netProfit: round2(grossProfit - expensesTotal),
        cashTotal: round2(cashTotal),
        onlineTotal: round2(onlineTotal),
        udhaarTotal: round2(udhaarTotal),
        toCollect,
        toPay,
        cashIn: round2(cashTotal + udhaarCollected),
        cashOut: round2(expensesTotal + supplierPaid),
        lowStockItems,
        topSelling,
        lowMargin,
        pendingOrdersCount: (shop.onlineOrders || []).filter((o) => ['new', 'accepted', 'ready'].includes(o.status)).length,
      };
    },

    // ---------- Cloud Sync & Backup ----------
    async syncStoreToLaravel(shopId) {
      const session = this.getSession();
      if (!session?.apiToken) throw new Error('Sign in with a connected Laravel API URL to sync to cloud.');
      const shop = session.shops.find((s) => s.id === shopId);
      if (!shop) throw new Error('Shop not found.');

      const syncRes = await apiRequest('/store-sync/products', {
        method: 'POST',
        token: session.apiToken,
        shopId: shop.remoteId || undefined,
        body: {
          products: shop.products.map((p) => ({
            client_id: p.id,
            name: p.name,
            barcode: p.barcode || null,
            unit: p.unit,
            buy_price: p.buyPrice,
            sell_price: p.sellPrice,
            stock_qty: p.stockQty,
            low_stock_level: p.lowStockLevel,
            category: p.category,
            image_path: p.imagePath && !p.imagePath.startsWith('data:') ? p.imagePath : null,
            is_loose: p.isLoose,
            is_visible_online: p.isVisibleOnline,
            is_active: p.isActive,
          })),
        },
      });

      let pushedCount = 0;
      if (shop.syncQueue?.length) {
        const pushRes = await apiRequest('/sync/push', {
          method: 'POST',
          token: session.apiToken,
          shopId: shop.remoteId || undefined,
          body: { operations: shop.syncQueue },
        });
        pushedCount = (pushRes?.results || []).filter((r) => r.status === 'applied' || r.status === 'duplicate').length;
        this.mutateShop(shopId, (s) => { s.syncQueue = []; });
      }

      return { ...syncRes, pushedCount };
    },

    exportBackup(shopId) {
      const db = loadDB();
      const shop = db.shops.find((s) => s.id === shopId);
      if (!shop) throw new Error('Shop not found.');
      return JSON.stringify({ exportedAt: new Date().toISOString(), app: 'Hamro Pasal Web', shop }, null, 2);
    },

    importBackup(userId, rawJson) {
      const parsed = JSON.parse(rawJson);
      const incoming = parsed?.shop || parsed;
      if (!incoming?.name || !Array.isArray(incoming.products)) {
        throw new Error('Invalid Hamro Pasal backup JSON file.');
      }
      const db = loadDB();
      const restored = ensureShopShape({
        ...incoming,
        id: uid('shop'),
        userId,
        slug: `${slugify(incoming.name)}-${Math.random().toString(36).slice(2, 5)}`,
      });
      db.shops.push(restored);
      saveDB(db);
      const session = loadSession();
      if (session) {
        session.activeShopId = restored.id;
        saveSession(session);
      }
      syncLegacyStoreBridge(restored);
      return restored;
    },
  };

  window.OwnerStore = OwnerStore;
})();
