# Warehouse Inventory & Supplier Management System

A complete, database-driven PERN-stack web application (PostgreSQL + Express.js + React.js + Node.js) built for the Web Engineering PERN Stack Project Assignment (BSCS Bridging, Evening).

**Group 4 members**

| Member | Role in project |
|---|---|
| **Azaf Hussain** | **Group Leader** |
| Aashir Abbasi | Member |
| Iqra | Member |
| Soma Asad | Member |
| Malik Hanzala | Member |

## Features

- **Categories** — full CRUD for product categories.
- **Suppliers** — full CRUD for suppliers (contact, email, phone, address).
- **Products** — full CRUD with SKU, price, stock and reorder level; search by name/SKU, filter by category, low-stock filter.
- **Stock movements** — record incoming (IN) and outgoing (OUT) stock with reference, notes and full history; filter by product, type and date.
- **Negative-stock prevention** — an OUT movement can never take stock below zero. The endpoint runs inside a database transaction, locks the product row with `SELECT ... FOR UPDATE`, validates quantity against current stock, and rolls back on failure (HTTP 400 "Insufficient stock"). The stock value is unchanged after a failed attempt.
- **Purchase requests** — any signed-in user can create one; managers and admins approve or reject. Approving runs in **one transaction**: status → approved, an IN stock movement is recorded, and the product stock increases.
- **Low-stock alerts** — products at or below their reorder level are flagged on the dashboard and in the product list.
- **Reports** — inventory value by category, movement summary by type, daily movements (last 14 days).
- **Dashboard** — total products, suppliers, low-stock count, pending requests, total stock value, recent movements.
- **Auth** — registration/login with bcrypt-hashed passwords, JWT authentication, and role-based authorization (admin / manager / staff).

## Tech stack

| Layer | Technology |
|---|---|
| Database | PostgreSQL 16 (primary/foreign keys, CHECK constraints, parameterized queries only) |
| Backend | Node.js + Express.js (REST API, JWT, bcryptjs) |
| Frontend | React 18 + Vite + react-router-dom v6, plain CSS |
| Auth | bcrypt password hashing, JSON Web Tokens, role middleware |

## Project structure

```
pern-warehouse/
├── backend/                 Express API
│   ├── .env.example         Environment template (copy to .env)
│   ├── package.json
│   └── src/
│       ├── server.js        App entry point
│       ├── db.js            PostgreSQL connection pool
│       ├── middleware/auth.js   JWT + role middleware
│       └── routes/          auth, categories, suppliers, products,
│                            stockMovements, purchaseRequests, dashboard
├── frontend/                Vite + React app
│   ├── src/
│   │   ├── api.js           Fetch wrapper (adds JWT, surfaces server errors)
│   │   ├── context/AuthContext.jsx
│   │   ├── components/      Layout, Modal, ProtectedRoute
│   │   └── pages/           Login, Dashboard, Products, Categories,
│   │                        Suppliers, StockMovements, PurchaseRequests, Reports
├── database/
│   ├── schema.sql           Tables, keys, CHECK constraints, indexes
│   └── seed.sql             5 categories, 4 suppliers, 12 products,
│                            17 stock movements, 4 purchase requests, 5 users
├── screenshots/             Screenshots of the running application
├── README.md
└── SETUP_GUIDE.md           Step-by-step setup instructions
```

## Demo accounts (password for all: `Admin@123`)

| Email | Name | Role |
|---|---|---|
| admin@warehouse.local | Aashir Abbasi | admin |
| manager@warehouse.local | Iqra | manager |
| staff@warehouse.local | Soma Asad | staff |
| azaf@warehouse.local | Azaf Hussain (Group Leader) | admin |
| malik@warehouse.local | Malik Hanzala | staff |

## Quick start

See **[SETUP_GUIDE.md](SETUP_GUIDE.md)** for full steps. In short:

```bash
# 1. Database
sudo -u postgres psql -c "CREATE USER warehouse WITH PASSWORD 'warehouse123';"
sudo -u postgres psql -c "CREATE DATABASE warehouse_db OWNER warehouse;"
psql -U warehouse -d warehouse_db -f database/schema.sql
psql -U warehouse -d warehouse_db -f database/seed.sql

# 2. Backend
cd backend && cp .env.example .env && npm install && npm start   # port 5000

# 3. Frontend (new terminal)
cd frontend && npm install && npm run dev                        # port 5173
```

Open http://localhost:5173 and sign in with any demo account above.

## API summary

| Method & path | Auth | Description |
|---|---|---|
| POST /api/auth/login | — | Log in, returns JWT + user |
| POST /api/auth/register | admin | Create a user |
| GET/POST/PUT/DELETE /api/categories | JWT | Category CRUD |
| GET/POST/PUT/DELETE /api/suppliers | JWT | Supplier CRUD |
| GET/POST/PUT/DELETE /api/products | JWT | Product CRUD; `?q=`, `?category=`, `?low_stock=true` |
| GET/POST /api/stock-movements | JWT | List (filter by product/type/date) / record movement |
| GET/POST /api/purchase-requests | JWT | List / create request |
| PUT /api/purchase-requests/:id/approve | manager/admin | Approve + receive stock (one transaction) |
| PUT /api/purchase-requests/:id/reject | manager/admin | Reject |
| GET /api/dashboard | JWT | Stats, low-stock list, recent movements |
| GET /api/reports/inventory | JWT | Stock value by category |
| GET /api/reports/movements | JWT | Movement counts by type and by day |

## How the negative-stock rule works

`POST /api/stock-movements` (see `backend/src/routes/stockMovements.js`):

1. `BEGIN` a transaction and `SELECT ... FOR UPDATE` the product row — this locks the row so two simultaneous OUT requests cannot both read the same stock value.
2. If the movement is OUT and `quantity > stock_quantity`, the transaction is rolled back and the API returns **HTTP 400** with `Insufficient stock for <name>. Available: X, requested: Y.`
3. Otherwise the product stock is updated **and** the movement row is inserted, then `COMMIT` — both changes land together or neither does.

The same pattern protects purchase-request approval (`backend/src/routes/purchaseRequests.js`): status change, IN movement and stock increase happen in a single transaction.
