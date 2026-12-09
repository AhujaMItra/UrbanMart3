/* Cart page: list items, change quantity, remove, show total */
renderHeader();

document.getElementById('searchForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const q = document.getElementById('searchInput').value.trim();
  location.href = q ? '/?q=' + encodeURIComponent(q) : '/';
});

const root = document.getElementById('cartRoot');

function itemHtml({ product: p, quantity, lineTotal }) {
  return `
    <div class="cart-item">
      <a href="/">${imgTag(p)}</a>
      <div>
        <div class="ci-name">${escapeHtml(p.name)}</div>
        <div class="ci-cat">${p.category}</div>
        <div class="price-row"><span class="price">${money(p.price)}</span><span class="mrp">${money(p.mrp)}</span><span class="off">${discount(p)}% off</span></div>
        <div class="ci-actions">
          <div class="qty" role="group" aria-label="Quantity">
            <button data-act="dec" data-id="${p.id}" data-qty="${quantity}" aria-label="Decrease quantity" ${quantity <= 1 ? 'disabled' : ''}>−</button>
            <span>${quantity}</span>
            <button data-act="inc" data-id="${p.id}" data-qty="${quantity}" aria-label="Increase quantity" ${quantity >= 20 ? 'disabled' : ''}>+</button>
          </div>
          <button class="link-remove" data-act="remove" data-id="${p.id}">Remove from Cart</button>
        </div>
      </div>
      <div class="ci-total">${money(lineTotal)}</div>
    </div>`;
}

function render(cart) {
  updateBadge(cart.count);
  if (!cart.items.length) {
    root.innerHTML = `<div class="panel"><div class="empty"><div class="big">🛒</div>
      <h2>Your cart is empty</h2><p>Add a few things you like and they’ll show up here.</p>
      <a class="btn btn-blue" href="/">Start shopping</a></div></div>`;
    return;
  }
  const saved = cart.items.reduce((s, i) => s + (i.product.mrp - i.product.price) * i.quantity, 0);
  root.innerHTML = `
    <div class="layout">
      <div class="panel">
        <div class="panel-head">Items in your cart (${cart.count})</div>
        ${cart.items.map(itemHtml).join('')}
        <div class="cart-foot"><a class="btn btn-primary" href="/checkout.html">Place order</a></div>
      </div>
      <aside class="panel summary">
        <div class="panel-head">Price details</div>
        <div class="summary-body">
          <div class="row"><span>Price (${cart.count} item${cart.count > 1 ? 's' : ''})</span><span>${money(cart.subtotal)}</span></div>
          <div class="row"><span>Delivery charges</span><span class="${cart.delivery ? '' : 'green'}">${cart.delivery ? money(cart.delivery) : 'Free'}</span></div>
          <div class="row total"><span>Total amount</span><span id="cartTotal">${money(cart.total)}</span></div>
        </div>
        <a class="btn btn-primary" href="/checkout.html">Proceed to checkout</a>
        <div class="note">You’re saving ${money(saved)} on this order</div>
      </aside>
    </div>`;
}

root.addEventListener('click', async (e) => {
  const btn = e.target.closest('button[data-act]');
  if (!btn) return;
  const id = Number(btn.dataset.id);
  const qty = Number(btn.dataset.qty);
  btn.disabled = true;
  try {
    let cart;
    if (btn.dataset.act === 'remove') {
      cart = await api('/cart/' + id, { method: 'DELETE' });
      toast('Removed from cart');
    } else {
      const next = btn.dataset.act === 'inc' ? qty + 1 : qty - 1;
      cart = await api('/cart/' + id, { method: 'PUT', body: JSON.stringify({ quantity: next }) });
    }
    render(cart);
  } catch (err) { toast(err.message); btn.disabled = false; }
});

api('/cart').then(render).catch((e) => {
  root.innerHTML = `<div class="panel"><div class="empty"><div class="big">⚠️</div><h2>Couldn’t load your cart</h2><p>${escapeHtml(e.message)}</p></div></div>`;
});
