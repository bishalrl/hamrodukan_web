/**
 * Hamro Pasal / Hamro Dukan — Web Owner Portal & Capacitor Configuration
 *
 * Auto-detects environment:
 *  - Served inside Laravel (/portal/*): uses same-origin `${origin}/api/v1` (zero CORS).
 *  - Running inside Capacitor native wrapper: connects to `https://hamrodukan.com/api/v1`.
 *  - Standalone local preview (http://127.0.0.1:8000): runs 100% offline-first locally.
 *
 * You can override GOOGLE_CLIENT_ID and API_BASE_URL live anytime inside Settings → Cloud Sync.
 */
(() => {
  const isCapacitor = Boolean(
    window.Capacitor?.isNativePlatform?.()
    || window.location.protocol === 'capacitor:'
    || (window.location.hostname === 'localhost' && window.location.protocol === 'https:' && !window.location.port)
  );
  const isHostedInLaravelPortal = window.location.pathname.startsWith('/portal');
  const defaultApiBase = isHostedInLaravelPortal
    ? `${window.location.origin}/api/v1`
    : (isCapacitor ? 'https://hamrodukan.com/api/v1' : '');

  window.HAMROPASAL_CONFIG = {
    // Auto-fetched from `${API_BASE_URL}/auth/google/config` when connected to Laravel.
    GOOGLE_CLIENT_ID: '',
    API_BASE_URL: defaultApiBase,
    ALLOW_DEMO_GOOGLE: true,
    FREE_PRODUCT_LIMIT: 50,
    IS_CAPACITOR: isCapacitor,
  };

  window.HamroConfig = {
    STORAGE_KEY: 'hamropasal_web_runtime_config_v1',
    get() {
      let overrides = {};
      try {
        overrides = JSON.parse(localStorage.getItem(this.STORAGE_KEY) || '{}') || {};
      } catch (_) {}
      const merged = {
        ...window.HAMROPASAL_CONFIG,
        ...overrides,
      };
      // If an empty override was saved while running on /portal or Capacitor, fall back cleanly
      if (!merged.API_BASE_URL && defaultApiBase) {
        merged.API_BASE_URL = defaultApiBase;
      }
      return merged;
    },
    save(partial) {
      const next = { ...this.get(), ...partial };
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify({
        GOOGLE_CLIENT_ID: (next.GOOGLE_CLIENT_ID || '').trim(),
        API_BASE_URL: (next.API_BASE_URL || '').trim().replace(/\/$/, ''),
        ALLOW_DEMO_GOOGLE: Boolean(next.ALLOW_DEMO_GOOGLE),
      }));
      return this.get();
    },
  };
})();
