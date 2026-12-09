/* Checkout page: order summary, validation, place order */
renderHeader();

document.getElementById('searchForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const q = document.getElementById('searchInput').value.trim();
  location.href = q ? '/?q=' + encodeURIComponent(q) : '/';
});

const form = document.getElementById('checkoutForm');
const errorBox = document.getElementById('formError');
const placeBtn = document.getElementById('placeBtn');
const summaryBody = document.getElementById('summaryBody');

function showError(msg) { errorBox.textContent = msg; errorBox.classList.toggle('show', !!msg); }

function renderSummary(cart) {
  updateBadge(cart.count);
  if (!cart.items.length) {
    document.getElementById('checkoutRoot').innerHTML = `
      <div class="panel" style="margin-top:24px"><div class="empty"><div class="big">🛒</div>
      <h2>Nothing to check out</h2><p>Your cart is empty. Add something first.</p>
      <a class="btn btn-blue" href="/">Browse products</a></div></div>`;
    return false;
  }
  summaryBody.innerHTML = `
    ${cart.items.map((i) => `<div class="mini-item"><span>${escapeHtml(i.product.name)} × ${i.quantity}</span><span>${money(i.lineTotal)}</span></div>`).join('')}
    <div class="row" style="border-top:1px solid var(--line);margin-top:6px"><span>Subtotal</span><span>${money(cart.subtotal)}</span></div>
    <div class="row"><span>Delivery</span><span class="${cart.delivery ? '' : 'green'}">${cart.delivery ? money(cart.delivery) : 'Free'}</span></div>
    <div class="row total"><span>Total payable</span><span>${money(cart.total)}</span></div>`;
  return true;
}

function validate(d) {
  if (d.name.trim().length < 2) return 'Enter your full name';
  if (!/^\d{10}$/.test(d.phone)) return 'Enter a 10-digit phone number';
  if (!/^\S+@\S+\.\S+$/.test(d.email)) return 'Enter a valid email address';
  if (d.address.trim().length < 5) return 'Enter your full address';
  if (d.city.trim().length < 2) return 'Enter your city';
  if (!/^\d{6}$/.test(d.pincode)) return 'Enter a 6-digit pincode';
  return '';
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(form).entries());
  const problem = validate(data);
  if (problem) return showError(problem);
  showError('');
  placeBtn.disabled = true;
  placeBtn.textContent = 'Placing order…';
  try {
    const order = await api('/checkout', { method: 'POST', body: JSON.stringify(data) });
    updateBadge(0);
    document.getElementById('checkoutRoot').innerHTML = `
      <div class="success">
        <div class="tick">✓</div>
        <h1>Order placed, ${escapeHtml(data.name.split(' ')[0])}!</h1>
        <p>Your order number is</p>
        <div class="oid">${order.orderId}</div>
        <p>${order.payment === 'COD' ? `Pay ${money(order.total)} in cash when it arrives.` : `We received your ${order.payment} payment of ${money(order.total)}.`}</p>
        <p>A confirmation will be sent to ${escapeHtml(data.email)}.</p>
        <a class="btn btn-blue" href="/" style="display:inline-block;margin-top:14px">Continue shopping</a>
      </div>`;
    window.scrollTo({ top: 0 });
  } catch (err) {
    showError(err.message);
    placeBtn.disabled = false;
    placeBtn.textContent = 'Place order';
  }
});

api('/cart').then(renderSummary).catch((e) => { summaryBody.textContent = e.message; });
