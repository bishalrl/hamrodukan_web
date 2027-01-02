/**
 * HamroDukan — Real PostgreSQL / Laravel Sanctum REST API Client
 * Zero localStorage-only data: every entity persists directly to Laravel `/api/v1/*`.
 */
(() => {
  const TOKEN_KEY = 'hd_auth_token_v2';
  const SHOP_ID_KEY = 'hd_active_shop_id_v2';

  class ApiError extends Error {
    constructor(message, status = 500, errors = null, code = null) {
      super(message);
      this.status = status;
      this.errors = errors || {};
      this.code = code;
    }
  }

  function getToken() {
    return localStorage.getItem(TOKEN_KEY) || '';
  }

  function setToken(token) {
    if (!token) localStorage.removeItem(TOKEN_KEY);
    else localStorage.setItem(TOKEN_KEY, token);
  }

  function getActiveShopId() {
    return localStorage.getItem(SHOP_ID_KEY) || '';
  }

  function setActiveShopId(id) {
    if (!id) localStorage.removeItem(SHOP_ID_KEY);
    else localStorage.setItem(SHOP_ID_KEY, String(id));
  }

  async function request(path, { method = 'GET', body = null, isFormData = false, auth = true, shopScoped = true } = {}) {
    const base = (window.HD_BOOT?.apiBase || '/api/v1').replace(/\/$/, '');
    const headers = { Accept: 'application/json' };
    if (body && !isFormData) headers['Content-Type'] = 'application/json';
    if (auth) {
      const token = getToken();
      if (token) headers.Authorization = `Bearer ${token}`;
    }
    if (shopScoped) {
      const sid = getActiveShopId();
      if (sid) headers['X-Shop-Id'] = sid;
    }

    const res = await fetch(`${base}${path}`, {
      method,
      headers,
      body: body ? (isFormData ? body : JSON.stringify(body)) : undefined,
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      if (res.status === 401 && auth) {
        setToken(null);
      }
      throw new ApiError(
        data.message || `Request failed (${res.status})`,
        res.status,
        data.errors || null,
        data.code || null
      );
    }
    return data;
  }

  window.HdApi = {
    ApiError,
    getToken,
    setToken,
    getActiveShopId,
    setActiveShopId,

    // Auth
    googleConfig: () => request('/auth/google/config', { auth: false, shopScoped: false }),
    googleLogin: (payload) => request('/auth/google', { method: 'POST', body: payload, auth: false, shopScoped: false }),
    register: (payload) => request('/auth/register', { method: 'POST', body: payload, auth: false, shopScoped: false }),
    login: (payload) => request('/auth/login', { method: 'POST', body: payload, auth: false, shopScoped: false }),
    me: () => request('/auth/me', { shopScoped: false }),
    logout: () => request('/auth/logout', { method: 'POST', shopScoped: false }),
    forgotPassword: (email) => request('/auth/forgot-password', { method: 'POST', body: { email }, auth: false, shopScoped: false }),
    resetPassword: (payload) => request('/auth/reset-password', { method: 'POST', body: payload, auth: false, shopScoped: false }),
    changePassword: (payload) => request('/auth/change-password', { method: 'POST', body: payload, shopScoped: false }),
    deleteAccount: () => request('/account', { method: 'DELETE', shopScoped: false }),

    // Shops
    createShop: (payload) => request('/shops', { method: 'POST', body: payload, shopScoped: false }),
    getShop: () => request('/shop'),
    updateShop: (payload, isFormData = false) => request('/shop', { method: 'POST', body: payload, isFormData }),
    toggleStorePause: () => request('/shop/toggle-pause', { method: 'POST' }),
    getStoreLink: () => request('/store-link'),

    // Dashboard
    dashboard: (filter = 'today', from = '', to = '') => {
      const q = new URLSearchParams({ filter });
      if (from) q.set('from', from);
      if (to) q.set('to', to);
      return request(`/dashboard?${q.toString()}`);
    },

    // Master Loose Catalog
    looseItems: (q = '') => request(`/loose-items${q ? `?q=${encodeURIComponent(q)}` : ''}`, { auth: false, shopScoped: false }),

    // Products
    products: (params = {}) => {
      const q = new URLSearchParams(params).toString();
      return request(`/products${q ? `?${q}` : ''}`);
    },
    lowStock: () => request('/products/low-stock'),
    createProduct: (payload, isFormData = false) => request('/products', { method: 'POST', body: payload, isFormData }),
    updateProduct: (id, payload, isFormData = false) => request(`/products/${id}`, { method: 'POST', body: payload, isFormData }),
    deactivateProduct: (id) => request(`/products/${id}`, { method: 'DELETE' }),
    importLooseItem: (payload) => request('/products/import-loose', { method: 'POST', body: payload }),

    // Sales & Bills
    sales: (params = {}) => {
      const q = new URLSearchParams(params).toString();
      return request(`/sales${q ? `?${q}` : ''}`);
    },
    createSale: (payload) => request('/sales', { method: 'POST', body: payload }),
    cancelSale: (id) => request(`/sales/${id}/cancel`, { method: 'POST' }),

    // Stock & Purchases
    stockMovements: () => request('/stock-movements'),
    adjustStock: (payload) => request('/stock-movements/adjust', { method: 'POST', body: payload }),
    purchases: () => request('/purchases'),
    createPurchase: (payload) => request('/purchases', { method: 'POST', body: payload }),

    // Udhaar / Customers
    customers: (q = '') => request(`/customers${q ? `?q=${encodeURIComponent(q)}` : ''}`),
    customerDetail: (id) => request(`/customers/${id}`),
    createCustomer: (payload) => request('/customers', { method: 'POST', body: payload }),
    recordPayment: (id, payload) => request(`/customers/${id}/payments`, { method: 'POST', body: payload }),
    whatsappReminder: (id, lang = 'ne') => request(`/customers/${id}/whatsapp-reminder?lang=${encodeURIComponent(lang)}`),

    // Expenses & Supplier Dues
    expenses: () => request('/expenses'),
    createExpense: (payload) => request('/expenses', { method: 'POST', body: payload }),
    deleteExpense: (id) => request(`/expenses/${id}`, { method: 'DELETE' }),
    supplierDues: () => request('/supplier-dues'),
    createSupplierDue: (payload) => request('/supplier-dues', { method: 'POST', body: payload }),
    paySupplierDue: (id, amount) => request(`/supplier-dues/${id}/pay`, { method: 'POST', body: { amount } }),

    // Online Orders
    orders: (status = '') => request(`/orders${status ? `?status=${encodeURIComponent(status)}` : ''}`),
    updateOrderStatus: (id, status) => request(`/orders/${id}/status`, { method: 'PATCH', body: { status } }),
    fulfillOrder: (id, payment_type = 'cash') => request(`/orders/${id}/fulfill`, { method: 'POST', body: { payment_type } }),
  };
})();
