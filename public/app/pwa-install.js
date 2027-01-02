/**
 * HamroDukan — Root-Scoped PWA Installer (Android Chrome/Edge + iOS Safari)
 * Registers /sw.js at root scope, powers all [data-pwa-install] buttons,
 * and shows a clean mobile install bar + guided modal when not yet installed.
 */
(() => {
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {});
    });
  }

  const isStandalone = window.matchMedia('(display-mode: standalone)').matches
    || window.navigator.standalone === true
    || Boolean(window.Capacitor?.isNativePlatform?.());

  if (isStandalone) {
    document.querySelectorAll('[data-pwa-install]').forEach((el) => { el.style.display = 'none'; });
    return;
  }

  const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent);
  const isMobile = /android|iphone|ipad|ipod|mobile/i.test(navigator.userAgent) || window.innerWidth <= 860;
  const dismissedKey = 'hd_pwa_banner_dismissed_v1';
  let deferredPrompt = null;

  // Inject minimal self-contained styles for install bar & guide sheet
  const style = document.createElement('style');
  style.textContent = `
    .hd-pwa-bar {
      position: fixed; left: 12px; right: 12px; bottom: 14px; z-index: 80;
      background: #0F5C4C; color: #fff; border-radius: 15px;
      padding: 11px 12px; display: flex; align-items: center; gap: 10px;
      box-shadow: 0 14px 36px rgba(10, 45, 37, 0.34);
      border: 1px solid rgba(255, 255, 255, 0.16);
      font-family: inherit;
    }
    .hd-pwa-bar.above-nav { bottom: calc(70px + env(safe-area-inset-bottom)); }
    .hd-pwa-bar img { width: 38px; height: 38px; border-radius: 9px; flex-shrink: 0; background: #fff; }
    .hd-pwa-bar-info { flex: 1; min-width: 0; }
    .hd-pwa-bar-info strong { display: block; font-size: 13.5px; line-height: 1.2; }
    .hd-pwa-bar-info span { display: block; font-size: 11.5px; opacity: 0.86; }
    .hd-pwa-bar-btn {
      background: #E07A2F; color: #fff; border: none; border-radius: 9px;
      padding: 8px 13px; font-size: 12.5px; font-weight: 700; cursor: pointer; flex-shrink: 0;
    }
    .hd-pwa-bar-close {
      background: rgba(255, 255, 255, 0.14); color: #fff; border: none;
      width: 26px; height: 26px; border-radius: 50%; font-size: 15px;
      cursor: pointer; flex-shrink: 0; display: grid; place-items: center;
    }
    .hd-pwa-modal {
      position: fixed; inset: 0; z-index: 130; background: rgba(17, 24, 39, 0.55);
      display: flex; align-items: flex-end; justify-content: center; padding: 0;
    }
    .hd-pwa-sheet {
      background: #fff; color: #111827; width: 100%; max-width: 480px;
      border-radius: 20px 20px 0 0; padding: 20px 20px calc(24px + env(safe-area-inset-bottom));
      box-shadow: 0 -16px 40px rgba(0, 0, 0, 0.25);
    }
    .hd-pwa-sheet h3 { font-size: 18px; font-weight: 800; margin-bottom: 6px; }
    .hd-pwa-sheet p { font-size: 13.5px; color: #4B5563; margin-bottom: 14px; }
    .hd-pwa-steps { list-style: none; display: grid; gap: 10px; margin-bottom: 18px; padding: 0; }
    .hd-pwa-steps li { display: flex; align-items: center; gap: 10px; font-size: 13.5px; }
    .hd-pwa-steps b {
      width: 24px; height: 24px; border-radius: 50%; background: #E6F2EF; color: #0F5C4C;
      display: grid; place-items: center; font-size: 12px; flex-shrink: 0;
    }
  `;
  document.head.appendChild(style);

  function showGuideModal() {
    if (document.getElementById('hd-pwa-guide')) return;
    const modal = document.createElement('div');
    modal.id = 'hd-pwa-guide';
    modal.className = 'hd-pwa-modal';
    const stepsHtml = isIos
      ? `<li><b>1</b><span>Tap the <strong>Share</strong> icon (□↑) at the bottom of Safari.</span></li>
         <li><b>2</b><span>Scroll down and tap <strong>Add to Home Screen</strong>.</span></li>
         <li><b>3</b><span>Tap <strong>Add</strong> — HamroDukan opens full-screen like a native app.</span></li>`
      : `<li><b>1</b><span>Tap your browser menu (<strong>⋮</strong>) in the top-right corner of Chrome.</span></li>
         <li><b>2</b><span>Tap <strong>Install app</strong> or <strong>Add to Home screen</strong>.</span></li>
         <li><b>3</b><span>Tap <strong>Install</strong> — HamroDukan will appear on your home screen.</span></li>`;

    modal.innerHTML = `
      <div class="hd-pwa-sheet">
        <h3>Install HamroDukan App</h3>
        <p>Run HamroDukan full-screen on your phone with instant counter access — no Play Store wait.</p>
        <ul class="hd-pwa-steps">${stepsHtml}</ul>
        <button type="button" id="hd-pwa-guide-close" style="width:100%;padding:12px;border:none;border-radius:11px;background:#0F5C4C;color:#fff;font-size:14px;font-weight:700;cursor:pointer;">Got it</button>
      </div>
    `;
    document.body.appendChild(modal);
    modal.addEventListener('click', (e) => { if (e.target === modal) modal.remove(); });
    modal.querySelector('#hd-pwa-guide-close').addEventListener('click', () => modal.remove());
  }

  async function triggerInstall() {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      deferredPrompt = null;
      if (choice?.outcome === 'accepted') {
        document.getElementById('hd-pwa-bar')?.remove();
      }
      return;
    }
    showGuideModal();
  }

  function showInstallBanner() {
    // Only show floating banner on the public homepage (inside /app, Install sits cleanly in More sheet so it never overlaps Bottom Nav or POS Cart bar)
    if (!isMobile || window.location.pathname !== '/' || sessionStorage.getItem(dismissedKey) === '1' || document.getElementById('hd-pwa-bar')) return;
    const bar = document.createElement('div');
    bar.id = 'hd-pwa-bar';
    const hasBottomNav = Boolean(document.querySelector('.mobile-bottom-nav'));
    bar.className = `hd-pwa-bar${hasBottomNav ? ' above-nav' : ''}`;
    bar.innerHTML = `
      <img src="/portal/assets/icons/icon-192.png" alt="HamroDukan">
      <div class="hd-pwa-bar-info">
        <strong>Install HamroDukan App</strong>
        <span>${isIos ? 'Add to iPhone Home Screen' : 'Fast full-screen shop app'}</span>
      </div>
      <button type="button" class="hd-pwa-bar-btn" id="hd-pwa-bar-install">Install</button>
      <button type="button" class="hd-pwa-bar-close" id="hd-pwa-bar-close" aria-label="Dismiss">×</button>
    `;
    document.body.appendChild(bar);
    bar.querySelector('#hd-pwa-bar-install').addEventListener('click', triggerInstall);
    bar.querySelector('#hd-pwa-bar-close').addEventListener('click', () => {
      sessionStorage.setItem(dismissedKey, '1');
      bar.remove();
    });
  }

  // Delegated click handler so dynamically rendered buttons inside SPA also work!
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-pwa-install]');
    if (!btn) return;
    e.preventDefault();
    triggerInstall();
  });

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    showInstallBanner();
  });

  window.addEventListener('appinstalled', () => {
    document.getElementById('hd-pwa-bar')?.remove();
    document.querySelectorAll('[data-pwa-install]').forEach((el) => { el.style.display = 'none'; });
  });

  // Show the mobile install bar on homepage after a short beat even before beforeinstallprompt (for iOS & Android browsers)
  if (isMobile && window.location.pathname === '/') {
    window.addEventListener('load', () => setTimeout(showInstallBanner, 900));
  }
})();
