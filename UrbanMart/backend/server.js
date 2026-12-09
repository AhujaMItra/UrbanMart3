// UrbanMart backend: Node.js + Express, all data kept in memory (no database).
const express = require('express');
const path = require('path');

const app = express();
const PORT = 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'frontend')));

/* ---------------- In-memory data ---------------- */
const img = (id) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=600&q=80`;

const products = [
  // Clothes
  { id: 1, name: 'Classic White Cotton T-Shirt', category: 'Clothes', price: 599, mrp: 999, rating: 4.4, image: img('1521572163474-6864f9cf17ab') },
  { id: 2, name: 'Slim Fit Blue Denim Jeans', category: 'Clothes', price: 1499, mrp: 2499, rating: 4.2, image: img('1542272604-787c3835535d') },
  { id: 3, name: 'Urban Bomber Jacket', category: 'Clothes', price: 2799, mrp: 4599, rating: 4.5, image: img('1551028719-00167b16eac5') },
  { id: 4, name: 'Essential Black Crew Tee', category: 'Clothes', price: 499, mrp: 899, rating: 4.1, image: img('1583743814966-8936f5b7be1a') },
  // Shoes
  { id: 5, name: 'Velocity Red Running Shoes', category: 'Shoes', price: 3299, mrp: 5499, rating: 4.6, image: img('1542291026-7eec264c27ff') },
  { id: 6, name: 'Street White Sneakers', category: 'Shoes', price: 2199, mrp: 3599, rating: 4.3, image: img('1549298916-b41d501d3772') },
  { id: 7, name: 'Trail Pro Sports Shoes', category: 'Shoes', price: 2899, mrp: 4299, rating: 4.4, image: img('1460353581641-37baddab0fa2') },
  { id: 8, name: 'Everyday Casual Lace-Ups', category: 'Shoes', price: 1799, mrp: 2999, rating: 4.0, image: img('1595950653106-6c9ebd614d3a') },
  // Electronics
  { id: 9, name: 'Wireless Over-Ear Headphones', category: 'Electronics', price: 3499, mrp: 5999, rating: 4.5, image: img('1505740420928-5e560c06d30e') },
  { id: 10, name: 'Classic Analog Wrist Watch', category: 'Electronics', price: 4999, mrp: 7999, rating: 4.3, image: img('1523275335684-37898b6baf30') },
  { id: 11, name: 'Smartphone 128GB, Dual Camera', category: 'Electronics', price: 17999, mrp: 22999, rating: 4.4, image: img('1511707171634-5f897ff02aa9') },
  { id: 12, name: 'UltraSlim 14" Laptop', category: 'Electronics', price: 46999, mrp: 59999, rating: 4.6, image: img('1496181133206-80ce9b88a853') },
];

const carts = {};   // cartId -> { [productId]: quantity }
const orders = [];  // placed orders

const FREE_DELIVERY_ABOVE = 499;
const DELIVERY_FEE = 40;

/* ---------------- Helpers ---------------- */
function getCartId(req) {
  return String(req.header('x-cart-id') || 'guest').slice(0, 64);
}

function buildCart(cartId) {
  const cart = carts[cartId] || {};
  const items = Object.entries(cart)
    .map(([pid, quantity]) => {
      const product = products.find((p) => p.id === Number(pid));
      return product ? { product, quantity, lineTotal: product.price * quantity } : null;
    })
    .filter(Boolean);
  const subtotal = items.reduce((sum, i) => sum + i.lineTotal, 0);
  const count = items.reduce((sum, i) => sum + i.quantity, 0);
  const delivery = subtotal === 0 || subtotal >= FREE_DELIVERY_ABOVE ? 0 : DELIVERY_FEE;
  return { items, count, subtotal, delivery, total: subtotal + delivery };
}

/* ---------------- Product routes ---------------- */
app.get('/api/products', (req, res) => {
  const q = String(req.query.search || '').trim().toLowerCase();
  const category = String(req.query.category || '').trim().toLowerCase();

  let result = products;
  if (category && category !== 'all') {
    result = result.filter((p) => p.category.toLowerCase() === category);
  }
  if (q) {
    result = result.filter(
      (p) => p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q)
    );
  }
  res.json(result);
});

app.get('/api/products/:id', (req, res) => {
  const product = products.find((p) => p.id === Number(req.params.id));
  if (!product) return res.status(404).json({ error: 'Product not found' });
  res.json(product);
});

/* ---------------- Cart routes ---------------- */
app.get('/api/cart', (req, res) => {
  res.json(buildCart(getCartId(req)));
});

// Add one unit of a product
app.post('/api/cart', (req, res) => {
  const id = getCartId(req);
  const productId = Number(req.body.productId);
  if (!products.some((p) => p.id === productId)) {
    return res.status(404).json({ error: 'Product not found' });
  }
  carts[id] = carts[id] || {};
  carts[id][productId] = (carts[id][productId] || 0) + 1;
  res.json(buildCart(id));
});

// Set exact quantity (0 removes the item)
app.put('/api/cart/:productId', (req, res) => {
  const id = getCartId(req);
  const productId = Number(req.params.productId);
  const quantity = Math.floor(Number(req.body.quantity));
  if (!Number.isFinite(quantity) || quantity < 0 || quantity > 20) {
    return res.status(400).json({ error: 'Quantity must be between 0 and 20' });
  }
  carts[id] = carts[id] || {};
  if (quantity === 0) delete carts[id][productId];
  else carts[id][productId] = quantity;
  res.json(buildCart(id));
});

// Remove a product from the cart
app.delete('/api/cart/:productId', (req, res) => {
  const id = getCartId(req);
  if (carts[id]) delete carts[id][Number(req.params.productId)];
  res.json(buildCart(id));
});

/* ---------------- Checkout ---------------- */
app.post('/api/checkout', (req, res) => {
  const id = getCartId(req);
  const cart = buildCart(id);
  if (cart.items.length === 0) {
    return res.status(400).json({ error: 'Your cart is empty' });
  }

  const { name, email, phone, address, city, pincode, payment } = req.body || {};
  const errors = [];
  if (!name || String(name).trim().length < 2) errors.push('Enter your full name');
  if (!/^\S+@\S+\.\S+$/.test(email || '')) errors.push('Enter a valid email address');
  if (!/^\d{10}$/.test(String(phone || ''))) errors.push('Enter a 10-digit phone number');
  if (!address || String(address).trim().length < 5) errors.push('Enter your full address');
  if (!city || String(city).trim().length < 2) errors.push('Enter your city');
  if (!/^\d{6}$/.test(String(pincode || ''))) errors.push('Enter a 6-digit pincode');
  if (!['COD', 'UPI', 'Card'].includes(payment)) errors.push('Choose a payment method');
  if (errors.length) return res.status(400).json({ error: errors[0], errors });

  const order = {
    orderId: 'UM' + Date.now().toString().slice(-8),
    customer: { name, email, phone, address, city, pincode },
    payment,
    items: cart.items.map((i) => ({ id: i.product.id, name: i.product.name, price: i.product.price, quantity: i.quantity })),
    subtotal: cart.subtotal,
    delivery: cart.delivery,
    total: cart.total,
    placedAt: new Date().toISOString(),
  };
  orders.push(order);
  carts[id] = {}; // clear cart after order
  res.status(201).json({ orderId: order.orderId, total: order.total, payment: order.payment });
});

app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }));

app.listen(PORT, () => {
  console.log(`UrbanMart is running at http://localhost:${PORT}`);
});
