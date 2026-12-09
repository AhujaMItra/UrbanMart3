/* Home page: product grid, search, category filter, add/remove cart */
const params = new URLSearchParams(location.search);
let state = { category: params.get('cat') || 'All', search: params.get('q') || '', sort: 'featured' };
let cartMap = {}; // productId -> quantity

renderHeader(state.search);

const grid = document.getElementById('grid');
const info = document.getElementById('resultInfo');
const searchInput = document.getElementById('searchInput');

function syncCartState(cart) {
  cartMap = {};
  cart.items.forEach((i) => (cartMap[i.product.id] = i.quantity));
  updateBadge(cart.count);
}

function sortProducts(list) {
  const copy = [...list];
  if (state.sort === 'low') copy.sort((a, b) => a.price - b.price);
  if (state.sort === 'high') copy.sort((a, b) => b.price - a.price);
  if (state.sort === 'rating') copy.sort((a, b) => b.rating - a.rating);
  return copy;
}

function cardHtml(p) {
  const inCart = !!cartMap[p.id];
  return `
    <article class="card">
      <div class="card-img">${imgTag(p)}</div>
      <div class="card-body">
        <span class="card-cat">${p.category}</span>
        <h3 class="card-name">${escapeHtml(p.name)}</h3>
        <span class="rating">${p.rating} ★</span>
        <div class="price-row">
          <span class="price">${money(p.price)}</span>
          <span class="mrp">${money(p.mrp)}</span>
          <span class="off">${discount(p)}% off</span>
        </div>
        ${inCart
          ? `<button class="btn btn-remove" data-action="remove" data-id="${p.id}">Remove from Cart (${cartMap[p.id]})</button>`
          : `<button class="btn btn-add" data-action="add" data-id="${p.id}">Add to Cart</button>`}
      </div>
    </article>`;
}

let currentProducts = [];
function render() {
  const list = sortProducts(currentProducts);
  info.textContent = list.length
    ? `Showing ${list.length} product${list.length > 1 ? 's' : ''}` +
      (state.category !== 'All' ? ` in ${state.category}` : '') +
      (state.search ? ` for “${state.search}”` : '')
    : '';
  grid.innerHTML = list.length
    ? list.map(cardHtml).join('')
    : `<div class="empty"><div class="big">🔎</div><h2>No products found</h2>
       <p>Try a different keyword or pick another category.</p>
       <button class="btn btn-blue" id="resetBtn">Show all products</button></div>`;
}

async function loadProducts() {
  grid.innerHTML = Array.from({ length: 8 }, () => '<div class="skeleton"></div>').join('');
  const qs = new URLSearchParams({ category: state.category, search: state.search });
  try {
    currentProducts = await api('/products?' + qs);
    render();
  } catch (e) {
    grid.innerHTML = `<div class="empty"><div class="big">⚠️</div><h2>Couldn’t load products</h2><p>${escapeHtml(e.message)}</p></div>`;
  }
}

/* ---- Events ---- */
document.getElementById('chips').addEventListener('click', (e) => {
  const chip = e.target.closest('.chip');
  if (!chip) return;
  state.category = chip.dataset.cat;
  document.querySelectorAll('.chip').forEach((c) => c.classList.toggle('active', c === chip));
  loadProducts();
});

document.getElementById('sort').addEventListener('change', (e) => { state.sort = e.target.value; render(); });

let debounce;
searchInput.addEventListener('input', () => {
  clearTimeout(debounce);
  debounce = setTimeout(() => { state.search = searchInput.value.trim(); loadProducts(); }, 250);
});
document.getElementById('searchForm').addEventListener('submit', (e) => {
  e.preventDefault();
  state.search = searchInput.value.trim();
  loadProducts();
  document.getElementById('products').scrollIntoView();
});

grid.addEventListener('click', async (e) => {
  if (e.target.id === 'resetBtn') {
    state = { ...state, category: 'All', search: '' };
    searchInput.value = '';
    document.querySelectorAll('.chip').forEach((c) => c.classList.toggle('active', c.dataset.cat === 'All'));
    return loadProducts();
  }
  const btn = e.target.closest('button[data-action]');
  if (!btn) return;
  const id = Number(btn.dataset.id);
  btn.disabled = true;
  try {
    const cart = btn.dataset.action === 'add'
      ? await api('/cart', { method: 'POST', body: JSON.stringify({ productId: id }) })
      : await api('/cart/' + id, { method: 'DELETE' });
    const added = btn.dataset.action === 'add';
    syncCartState(cart);
    updateBadge(cart.count, true);
    toast(added ? 'Added to cart' : 'Removed from cart');
    render();
  } catch (err) {
    toast(err.message);
    btn.disabled = false;
  }
});

/* ---- Init ---- */
(async function init() {
  document.querySelectorAll('.chip').forEach((c) => c.classList.toggle('active', c.dataset.cat === state.category));
  try { syncCartState(await api('/cart')); } catch (e) { /* cart optional on first paint */ }
  loadProducts();
})();
