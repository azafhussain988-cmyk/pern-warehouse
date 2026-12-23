-- Warehouse Inventory & Supplier Management System
-- Database schema (PostgreSQL)
-- Run:  psql -U warehouse -d warehouse_db -f schema.sql

DROP TABLE IF EXISTS purchase_requests CASCADE;
DROP TABLE IF EXISTS stock_movements CASCADE;
DROP TABLE IF EXISTS products CASCADE;
DROP TABLE IF EXISTS suppliers CASCADE;
DROP TABLE IF EXISTS categories CASCADE;
DROP TABLE IF EXISTS users CASCADE;

CREATE TABLE users (
    id            SERIAL PRIMARY KEY,
    name          VARCHAR(100) NOT NULL,
    email         VARCHAR(150) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role          VARCHAR(20)  NOT NULL CHECK (role IN ('admin', 'manager', 'staff')),
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE categories (
    id          SERIAL PRIMARY KEY,
    name        VARCHAR(100) NOT NULL UNIQUE,
    description TEXT
);

CREATE TABLE suppliers (
    id             SERIAL PRIMARY KEY,
    name           VARCHAR(150) NOT NULL,
    contact_person VARCHAR(100),
    email          VARCHAR(150),
    phone          VARCHAR(30),
    address        TEXT
);

CREATE TABLE products (
    id             SERIAL PRIMARY KEY,
    sku            VARCHAR(50)    NOT NULL UNIQUE,
    name           VARCHAR(150)   NOT NULL,
    category_id    INT REFERENCES categories(id) ON DELETE SET NULL,
    supplier_id    INT REFERENCES suppliers(id)  ON DELETE SET NULL,
    unit_price     NUMERIC(10,2)  NOT NULL CHECK (unit_price >= 0),
    stock_quantity INT            NOT NULL DEFAULT 0 CHECK (stock_quantity >= 0),
    reorder_level  INT            NOT NULL DEFAULT 5 CHECK (reorder_level >= 0),
    created_at     TIMESTAMPTZ    NOT NULL DEFAULT NOW(),
    updated_at     TIMESTAMPTZ    NOT NULL DEFAULT NOW()
);

CREATE TABLE stock_movements (
    id           SERIAL PRIMARY KEY,
    product_id   INT         NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    movement_type VARCHAR(3) NOT NULL CHECK (movement_type IN ('IN', 'OUT')),
    quantity     INT         NOT NULL CHECK (quantity > 0),
    reference    VARCHAR(100),
    notes        TEXT,
    created_by   INT REFERENCES users(id) ON DELETE SET NULL,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE purchase_requests (
    id           SERIAL PRIMARY KEY,
    product_id   INT         NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    supplier_id  INT         NOT NULL REFERENCES suppliers(id) ON DELETE CASCADE,
    quantity     INT         NOT NULL CHECK (quantity > 0),
    status       VARCHAR(20) NOT NULL DEFAULT 'pending'
                 CHECK (status IN ('pending', 'approved', 'rejected')),
    requested_by INT REFERENCES users(id) ON DELETE SET NULL,
    reviewed_by  INT REFERENCES users(id) ON DELETE SET NULL,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    reviewed_at  TIMESTAMPTZ
);

-- Helpful indexes
CREATE INDEX idx_products_category ON products(category_id);
CREATE INDEX idx_products_supplier ON products(supplier_id);
CREATE INDEX idx_movements_product ON stock_movements(product_id);
CREATE INDEX idx_movements_created ON stock_movements(created_at DESC);
CREATE INDEX idx_requests_status ON purchase_requests(status);
