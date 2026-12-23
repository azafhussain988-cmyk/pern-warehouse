-- Warehouse Inventory & Supplier Management System
-- Seed data (PostgreSQL)
-- Run:  psql -U warehouse -d warehouse_db -f seed.sql
-- Demo accounts (all password: Admin@123)
--   admin@warehouse.local   (Aashir Abbasi — admin)
--   manager@warehouse.local (Iqra — manager)
--   staff@warehouse.local   (Soma Asad — staff)
--   azaf@warehouse.local    (Azaf Hussain — admin, group leader)
--   malik@warehouse.local   (Malik Hanzala — staff)

BEGIN;

-- Users (bcrypt hashes of "Admin@123")
INSERT INTO users (id, name, email, password_hash, role) VALUES
(1, 'Aashir Abbasi',  'admin@warehouse.local',   '$2b$10$pt6TBCQ3MFF3jqyV7KP7Le0usAt/KPLBRlN8ydv6sMZP8p44FTOG6', 'admin'),
(2, 'Iqra',           'manager@warehouse.local', '$2b$10$xC.mBpTsN8Yw50o6SAB7buqrlFkII2AW4hTMKE8YCiaDuy3cDHCB6', 'manager'),
(3, 'Soma Asad',      'staff@warehouse.local',   '$2b$10$8nc6wdtz4X2L45Z0TFpjwOqVeACOFoSY0986/YrEWMkBnmaAobQw.', 'staff'),
(4, 'Azaf Hussain',   'azaf@warehouse.local',    '$2b$10$urB9zSQQV1VgqARZF99RYedUkkHeIDbnG6nozbX.UQpaKvPBsJUdy', 'admin'),
(5, 'Malik Hanzala',  'malik@warehouse.local',   '$2b$10$ne/fHWe.JXfYwJnvXiFZyO04bXob8CjCLVwKmBeam7DUhZVZ4luzy', 'staff');
SELECT setval('users_id_seq', 5);

INSERT INTO categories (id, name, description) VALUES
(1, 'Electronics',        'Computer accessories, monitors and electronic devices'),
(2, 'Hardware & Tools',   'Power tools, hand tools and workshop equipment'),
(3, 'Office Supplies',    'Stationery, paper and office furniture'),
(4, 'Packaging Materials','Boxes, tapes and protective packaging'),
(5, 'Cleaning & Safety',  'Cleaning chemicals and personal protective equipment');
SELECT setval('categories_id_seq', 5);

INSERT INTO suppliers (id, name, contact_person, email, phone, address) VALUES
(1, 'TechZone Supplies',   'Bilal Ahmed',  'sales@techzone.pk',   '0301-2345678', 'Hall Road, Lahore'),
(2, 'Prime Hardware Co.',  'Usman Tariq',  'info@primehardware.pk','0321-9876543', 'Brandreth Road, Lahore'),
(3, 'OfficeHub Traders',   'Sara Khan',    'orders@officehub.pk', '0333-4567890', 'Blue Area, Islamabad'),
(4, 'PakPack Industries',  'Hassan Raza',  'sales@pakpack.pk',    '0345-1122334', 'S.I.T.E. Area, Karachi');
SELECT setval('suppliers_id_seq', 4);

INSERT INTO products (id, sku, name, category_id, supplier_id, unit_price, stock_quantity, reorder_level) VALUES
(1,  'EL-1001', 'Wireless Mouse',              1, 1, 1450.00,  42, 10),
(2,  'EL-1002', 'USB-C Hub 7-in-1',            1, 1, 6850.00,   8, 10),
(3,  'EL-1003', '24-inch LED Monitor',         1, 1, 32500.00, 15,  5),
(4,  'HW-2001', 'Cordless Drill 20V',          2, 2, 18900.00,  3,  5),
(5,  'HW-2002', 'Hammer Drill Bit Set',        2, 2, 2450.00,  60, 15),
(6,  'HW-2003', 'Safety Helmet',               2, 2, 1250.00,   4, 10),
(7,  'OF-3001', 'A4 Copy Paper (500 sheets)',  3, 3, 950.00,  120, 20),
(8,  'OF-3002', 'Ballpoint Pen (Box of 50)',   3, 3, 780.00,    2, 10),
(9,  'OF-3003', 'Ergonomic Office Chair',     3, 3, 24500.00,  9,  5),
(10, 'PK-4001', 'Corrugated Box 12x12x12',    4, 4, 85.00,   350, 100),
(11, 'PK-4002', 'Packing Tape Roll',           4, 4, 320.00,   75, 50),
(12, 'CL-5001', 'Industrial Floor Cleaner 5L', 5, 2, 1650.00,   6, 10);
SELECT setval('products_id_seq', 12);

-- Stock movement history (IN = received, OUT = issued)
INSERT INTO stock_movements (product_id, movement_type, quantity, reference, notes, created_by, created_at) VALUES
(1,  'IN',  50, 'PO-2026-011', 'Initial stock received',            1, NOW() - INTERVAL '14 days'),
(1,  'OUT',  8, 'ISSUE-IT-02', 'Issued to IT department',           3, NOW() - INTERVAL '12 days'),
(2,  'IN',  20, 'PO-2026-014', 'Received from TechZone',            2, NOW() - INTERVAL '11 days'),
(2,  'OUT', 12, 'ISSUE-SALES-01', 'Issued to sales team',           3, NOW() - INTERVAL '9 days'),
(3,  'IN',  15, 'PO-2026-015', 'Monitors received',                 1, NOW() - INTERVAL '10 days'),
(4,  'IN',  10, 'PR-2-APPROVED', 'Purchase request approved',       2, NOW() - INTERVAL '8 days'),
(4,  'OUT',  7, 'ISSUE-WORKSHOP-03', 'Issued to workshop',          3, NOW() - INTERVAL '7 days'),
(5,  'IN',  60, 'PO-2026-018', 'Drill bits received',               1, NOW() - INTERVAL '6 days'),
(6,  'IN',  25, 'PO-2026-019', 'Safety helmets received',           2, NOW() - INTERVAL '6 days'),
(6,  'OUT', 21, 'ISSUE-SITE-05', 'Issued to site team',             3, NOW() - INTERVAL '5 days'),
(7,  'IN',  200,'PO-2026-020', 'Paper stock received',              1, NOW() - INTERVAL '5 days'),
(7,  'OUT', 80, 'ISSUE-ADMIN-01', 'Monthly office issue',           3, NOW() - INTERVAL '4 days'),
(8,  'IN',  40, 'PO-2026-021', 'Pens received',                     2, NOW() - INTERVAL '3 days'),
(8,  'OUT', 38, 'ISSUE-ADMIN-02', 'Pens issued to departments',     3, NOW() - INTERVAL '2 days'),
(10, 'IN',  500,'PO-2026-022', 'Boxes received from PakPack',       1, NOW() - INTERVAL '2 days'),
(10, 'OUT', 150,'ISSUE-DISPATCH-01', 'Boxes used for dispatch',     3, NOW() - INTERVAL '1 day'),
(11, 'IN',  100,'PO-2026-023', 'Tape rolls received',               2, NOW() - INTERVAL '1 day');

-- Purchase requests in mixed statuses
INSERT INTO purchase_requests (id, product_id, supplier_id, quantity, status, requested_by, reviewed_by, reviewed_at) VALUES
(1, 2, 1, 20, 'pending',  3, NULL, NULL),
(2, 4, 2, 10, 'approved', 3, 2, NOW() - INTERVAL '8 days'),
(3, 8, 3, 50, 'rejected', 3, 1, NOW() - INTERVAL '3 days'),
(4, 6, 2, 25, 'pending',  2, NULL, NULL);
SELECT setval('purchase_requests_id_seq', 4);

COMMIT;
