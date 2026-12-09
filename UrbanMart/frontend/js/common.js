/* Shared helpers: API client, header/footer, toast, cart badge */

// A unique id per browser so each visitor gets their own in-memory cart on the server.
const CART_ID = (() => {
  try {
    let id = localStorage.getItem('urbanmart_cart_id');
    if (!id) {
      id = 'c_' + Math.random().toString(36).slice(2) + Date.now().toString(36);
      localStorage.setItem('urbanmart_cart_id', id);
    }
    return id;
  } catch (e) { return 'guest'; }
})();

async function api(path, options = {}) {
  const res = await fetch('/api' + path, {
    ...options,
    headers: { 'Content-Type': 'application/json', 'X-Cart-Id': CART_ID, ...(options.headers || {}) },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Something went wrong. Please try again.');
  return data;
}

const money = (n) => '₹' + Number(n).toLocaleString('en-IN');
const discount = (p) => Math.round(((p.mrp - p.price) / p.mrp) * 100);

const EMOJI = { Clothes: '👕', Shoes: '👟', Electronics: '🎧' };
const TINT = { Clothes: ['#dbe7ff', '#a9c6ff'], Shoes: ['#ffe9d6', '#ffc79b'], Electronics: ['#e0f5e8', '#a8e0bd'] };

// Used when a product photo fails to load (offline, blocked, etc.)
function fallbackImg(category) {
  const [a, b] = TINT[category] || ['#eee', '#ccc'];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="600" height="600" fill="url(#g)"/><text x="300" y="350" font-size="190" text-anchor="middle">${EMOJI[category] || '🛍️'}</text></svg>`;
  return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
}
function imgTag(p, cls = '') {
  return `<img class="${cls}" src="${p.image}" alt="${escapeHtml(p.name)}" loading="lazy" onerror="this.onerror=null;this.src=fallbackImg('${p.category}')">`;
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

/* ---------- Layout ---------- */
function renderHeader(initialQuery = '') {
  document.body.insertAdjacentHTML('afterbegin', `
    <header class="header">
      <div class="container header-inner">
        <a href="/" class="logo" aria-label="UrbanMart home">UrbanMart<small>Shop smart. <b>Live urban.</b></small></a>
        <form class="search" id="searchForm" role="search">
          <input id="searchInput" type="search" placeholder="Search for clothes, shoes, electronics" aria-label="Search products" value="${escapeHtml(initialQuery)}" autocomplete="off">
          <button type="submit" aria-label="Search">🔍</button>
        </form>
        <nav class="nav-links">
          <a href="/" class="nav-home">Home</a>
          <a href="/cart.html" class="cart-link" aria-label="Cart">🛒 Cart <span class="cart-badge" id="cartBadge">0</span></a>
        </nav>
      </div>
    </header>`);
  document.body.insertAdjacentHTML('beforeend', `
    <div class="toast" id="toast" role="status" aria-live="polite"></div>
    <footer class="footer"><div class="container">
      <div><b>UrbanMart</b> — a demo store built with Node.js and Express.</div>
      <div>Free delivery on orders of ₹499 and above.</div>
    </div></footer>`);
}

function updateBadge(count, animate = false) {
  const el = document.getElementById('cartBadge');
  if (!el) return;
  el.textContent = count;
  if (animate) { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }
}

let toastTimer;
function toast(msg) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
}

async function refreshBadge() {
  try { updateBadge((await api('/cart')).count); } catch (e) { /* ignore */ }
}
