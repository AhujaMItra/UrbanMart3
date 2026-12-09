# UrbanMart

E-commerce demo. Frontend: HTML, CSS, JavaScript. Backend: Node.js + Express. Data lives in memory (no database), so carts and orders reset when the server restarts.

## Run

```bash
cd backend
npm install
npm start
```

Open http://localhost:3000

## Structure

```
UrbanMart/
├── backend/
│   ├── server.js        Express server, products array, cart and checkout API
│   └── package.json
└── frontend/
    ├── index.html       Home: 12 products, search, category filter
    ├── cart.html        Cart with quantity controls and total
    ├── checkout.html    Checkout form and order summary
    ├── css/style.css
    └── js/              common.js, home.js, cart.js, checkout.js
```

## API

| Method | Route | Purpose |
|---|---|---|
| GET | /api/products?search=&category= | List / search / filter |
| GET | /api/cart | Current cart with totals |
| POST | /api/cart | Add one unit `{ productId }` |
| PUT | /api/cart/:id | Set quantity `{ quantity }` |
| DELETE | /api/cart/:id | Remove from cart |
| POST | /api/checkout | Place order |
