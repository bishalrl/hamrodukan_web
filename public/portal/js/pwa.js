(() => {
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }

  const isStandalone = window.matchMedia('(display-mode: standalone)').matches
    || window.navigator.standalone === true;
  if (isStandalone) return;

  const isIos = /iphone|ipad|ipod/i.test(window.navigator.userAgent);
  const dismissedKey = 'hamro_dukan_pwa_dismissed';
  let deferredPrompt = null;

  const triggerButtons = document.querySelectorAll('[data-pwa-install]');
  triggerButtons.forEach((btn) => btn.addEventListener('click', handleInstallClick));

  function showBanner() {
    if (localStorage.getItem(dismissedKey) === '1' || document.getElementById('pwa-banner')) return;
    const banner = document.createElement('div');
    banner.id = 'pwa-banner';
    banner.className = 'pwa-banner';
    banner.innerHTML = `
      <img src="assets/icons/icon-192.png" alt="Hamro Dukan">
      <div class="pwa-banner-text">
        <strong>Install Hamro Dukan</strong>
        <span>${isIos ? 'Add to iPhone Home Screen' : 'Fast full-screen app — no download'}</span>
      </div>
      <button type="button" class="btn btn-sm btn-saffron" id="pwa-install-btn">Install</button>
      <button type="button" class="pwa-close" id="pwa-dismiss-btn" aria-label="Dismiss">×</button>
    `;
    document.body.appendChild(banner);
    banner.querySelector('#pwa-install-btn').addEventListener('click', handleInstallClick);
    banner.querySelector('#pwa-dismiss-btn').addEventListener('click', () => {
      localStorage.setItem(dismissedKey, '1');
      banner.remove();
    });
  }

  function showIosGuide() {
    if (document.getElementById('ios-pwa-modal')) return;
    const modal = document.createElement('div');
    modal.id = 'ios-pwa-modal';
    modal.className = 'ios-modal';
    modal.innerHTML = `
      <div class="ios-sheet">
        <h3>Install Hamro Dukan on iOS</h3>
        <p>Use it full-screen like a native app right from your Home Screen — no App Store wait.</p>
        <ul class="ios-steps">
          <li><b>1</b><span>Tap the <strong>Share</strong> button (□↑) in Safari.</span></li>
          <li><b>2</b><span>Scroll and tap <strong>Add to Home Screen</strong>.</span></li>
          <li><b>3</b><span>Tap <strong>Add</strong> — Hamro Dukan appears on your phone.</span></li>
        </ul>
        <button type="button" class="btn" style="width:100%;" id="ios-close-btn">Got it</button>
      </div>
    `;
    document.body.appendChild(modal);
    modal.addEventListener('click', (e) => { if (e.target === modal) modal.remove(); });
    modal.querySelector('#ios-close-btn').addEventListener('click', () => modal.remove());
  }

  async function handleInstallClick() {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      await deferredPrompt.userChoice;
      deferredPrompt = null;
      document.getElementById('pwa-banner')?.remove();
      return;
    }
    if (isIos) {
      showIosGuide();
      return;
    }
    alert('Open your browser menu (⋮) and tap "Install app" or "Add to Home screen".');
  }

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    triggerButtons.forEach((b) => b.classList.remove('hidden'));
    showBanner();
  });

  window.addEventListener('appinstalled', () => {
    document.getElementById('pwa-banner')?.remove();
    triggerButtons.forEach((b) => b.classList.add('hidden'));
  });

  if (isIos) {
    window.addEventListener('load', () => setTimeout(showBanner, 1200));
  }
})();
