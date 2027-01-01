(() => {
  const allItems = window.HAMROPASAL_ITEMS || [];
  const gridEl = document.getElementById('pick-grid');
  const defaultSelected = new Set([
    'egg-white', 'toor-dal', 'masoor-dal', 'basmati-rice',
    'wheat-flour-atta', 'sugar', 'mustard-oil', 'onion', 'potato',
  ]);

  gridEl.innerHTML = allItems.map((item) => `
    <div class="pick-item">
      <img src="${item.image}" alt="${item.name}" loading="lazy">
      <label style="display:flex;gap:6px;align-items:center;font-weight:700;font-size:13px;cursor:pointer;">
        <input type="checkbox" data-slug="${item.slug}" ${defaultSelected.has(item.slug) ? 'checked' : ''}>
        ${item.name}
      </label>
      <div style="font-size:11.5px;color:var(--muted);">Sell price / ${item.unit}</div>
      <input type="number" step="0.01" min="0" data-price="${item.slug}" value="${item.price}">
    </div>
  `).join('');

  document.getElementById('builder-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('b-name').value.trim();
    const phone = document.getElementById('b-phone').value.trim();
    const address = document.getElementById('b-address').value.trim();
    const currency = document.getElementById('b-currency').value;

    const chosen = allItems
      .filter((item) => document.querySelector(`[data-slug="${item.slug}"]`)?.checked)
      .map((item) => {
        const val = parseFloat(document.querySelector(`[data-price="${item.slug}"]`)?.value);
        return { ...item, price: Number.isFinite(val) && val >= 0 ? val : item.price };
      });

    if (!chosen.length) {
      alert('Please select at least one product for your store.');
      return;
    }

    localStorage.setItem('hamropasal_demo_shop', JSON.stringify({ name, phone, address, currency, items: chosen }));
    const query = new URLSearchParams({ shop: name, phone, address, currency }).toString();
    const storeUrl = new URL(`store.html?${query}`, window.location.href).href;
    const waMsg = `🛒 *${name}*\n📍 ${address}\nBrowse ${chosen.length} items & reserve for shop pickup:\n${storeUrl}`;

    document.getElementById('generated-url').textContent = storeUrl;
    document.getElementById('open-my-store').href = storeUrl;
    document.getElementById('share-wa-btn').href = `https://wa.me/?text=${encodeURIComponent(waMsg)}`;
    document.getElementById('result-box').classList.remove('hidden');
  });

  document.getElementById('copy-url-btn').addEventListener('click', async () => {
    const text = document.getElementById('generated-url').textContent;
    await navigator.clipboard.writeText(text);
    const btn = document.getElementById('copy-url-btn');
    btn.textContent = 'Copied!';
    setTimeout(() => { btn.textContent = 'Copy Link'; }, 1800);
  });
})();
