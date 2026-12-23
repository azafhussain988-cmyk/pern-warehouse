# Setup Guide — Warehouse Inventory & Supplier Management System

Group 4: Azaf Hussain (Group Leader), Aashir Abbasi, Iqra, Soma Asad, Malik Hanzala.

## Prerequisites

- **Node.js 20+** and **npm** (`node -v`, `npm -v` to check)
- **PostgreSQL 16** (install steps below if not present)
- Git is not required — the project folder is self-contained.

## 1. Install PostgreSQL (Ubuntu/Debian)

```bash
sudo apt-get update
sudo DEBIAN_FRONTEND=noninteractive apt-get install -y postgresql
sudo service postgresql start        # or: sudo pg_ctlcluster 16 main start
```

## 2. Create the database and user

```bash
sudo -u postgres psql -c "CREATE USER warehouse WITH PASSWORD 'warehouse123';"
sudo -u postgres psql -c "CREATE DATABASE warehouse_db OWNER warehouse;"
```

## 3. Load the schema and seed data

From the project root (`pern-warehouse/`):

```bash
psql -U warehouse -d warehouse_db -f database/schema.sql
psql -U warehouse -d warehouse_db -f database/seed.sql
```

You will be asked for the password: `warehouse123`.

What the seed creates:

- **5 users** (all password `Admin@123`): Aashir Abbasi (admin), Iqra (manager), Soma Asad (staff), Azaf Hussain (admin, group leader), Malik Hanzala (staff)
- **5 categories**, **4 suppliers**, **12 products** (several below their reorder level, so low-stock alerts appear)
- **17 stock movements** and **4 purchase requests** (pending / approved / rejected)

Verify the load worked:

```bash
psql -U warehouse -d warehouse_db -c "SELECT count(*) FROM products;"
-- should print 12
psql -U warehouse -d warehouse_db -c "SELECT email, role FROM users;"
-- should list the 5 demo accounts
```

## 4. Backend setup

```bash
cd backend
cp .env.example .env        # edit .env if your DB credentials differ
npm install
npm start
```

The API starts on **http://localhost:5000**. Check it:

```bash
curl http://localhost:5000/api/health
# {"status":"ok"}
```

The `.env` file holds the database credentials and the JWT secret. Never commit a real `.env` — only `.env.example` is part of the project.

## 5. Frontend setup

Open a **second terminal**:

```bash
cd frontend
npm install
npm run dev
```

The app runs on **http://localhost:5173**. The Vite dev server proxies `/api` to the backend on port 5000, so no extra configuration is needed.

For a production-style build instead:

```bash
npm run build
npm run preview
```

## 6. Sign in

Open http://localhost:5173 and use any demo account (password for all: `Admin@123`):

| Email | Name | Role |
|---|---|---|
| admin@warehouse.local | Aashir Abbasi | admin |
| manager@warehouse.local | Iqra | manager |
| staff@warehouse.local | Soma Asad | staff |
| azaf@warehouse.local | Azaf Hussain (Group Leader) | admin |
| malik@warehouse.local | Malik Hanzala | staff |

Roles matter: only **manager** and **admin** see the Approve/Reject buttons on purchase requests, and only **admin** can register new users.

## 7. Try the key flows

1. **Dashboard** — stat cards, low-stock alerts (USB-C Hub, Cordless Drill, Safety Helmet, Ballpoint Pens, Floor Cleaner), recent movements.
2. **Products** — search "mouse", filter by category, tick "Low stock only", add/edit a product (try saving with a negative price — validation blocks it).
3. **Stock Movements** — pick a product, choose OUT with a quantity larger than stock: the form shows the server's "Insufficient stock" error and the stock does not change. Then record a valid OUT and watch the stock drop.
4. **Purchase Requests** — create a request, then sign in as manager/admin and approve it: the product stock increases and an IN movement appears in the history.
5. **Reports** — inventory value by category and the movement summary.

## 8. Verify the negative-stock rule from the terminal

```bash
# Log in and save the token
TOKEN=$(curl -s -X POST http://localhost:5000/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"admin@warehouse.local","password":"Admin@123"}' \
  | python3 -c "import sys,json; print(json.load(sys.stdin)['token'])")

# Check current stock of product 2 (USB-C Hub, stock 8)
curl -s http://localhost:5000/api/products/2 -H "Authorization: Bearer $TOKEN" \
  | python3 -m json.tool | grep stock_quantity

# Try to issue 999 units — must fail with HTTP 400
curl -s -w "\nHTTP %{http_code}\n" -X POST http://localhost:5000/api/stock-movements \
  -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"product_id":2,"movement_type":"OUT","quantity":999,"reference":"TEST"}'

# Confirm the stock is still 8 afterwards
curl -s http://localhost:5000/api/products/2 -H "Authorization: Bearer $TOKEN" \
  | python3 -m json.tool | grep stock_quantity
```

## Troubleshooting

| Problem | Fix |
|---|---|
| `password authentication failed for user "warehouse"` | Check `.env` matches the user/password created in step 2; re-run the `CREATE USER` command. |
| `relation "products" does not exist` | The schema was not loaded — re-run step 3 (`schema.sql` first, then `seed.sql`). |
| Backend port 5000 already in use | Change `PORT` in `backend/.env` (and the proxy target in `frontend/vite.config.js` to match). |
| Frontend shows "Failed to fetch" / network error | The backend is not running — start it first (`cd backend && npm start`) and reload. |
| `npm install` runs out of memory | Run with `NODE_OPTIONS=--max-old-space-size=512 npm install`. |
| Login says "Invalid email or password" | Use exactly `Admin@123` and one of the five demo emails above; make sure `seed.sql` was loaded. |
