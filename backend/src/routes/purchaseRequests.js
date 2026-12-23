// Purchase requests.
// Approve is also transactional: in ONE transaction it (1) marks the request
// approved, (2) creates an IN stock movement, and (3) increases product
// stock. If any step fails, everything rolls back.
const express = require('express');
const pool = require('../db');
const { requireRole } = require('../middleware/auth');

const router = express.Router();

const SELECT = `
  SELECT pr.*, p.name AS product_name, p.sku AS product_sku,
         s.name AS supplier_name,
         u1.name AS requested_by_name, u2.name AS reviewed_by_name
    FROM purchase_requests pr
    JOIN products  p  ON p.id  = pr.product_id
    JOIN suppliers s  ON s.id  = pr.supplier_id
    LEFT JOIN users u1 ON u1.id = pr.requested_by
    LEFT JOIN users u2 ON u2.id = pr.reviewed_by
`;

router.get('/', async (req, res, next) => {
  try {
    const { status } = req.query;
    const sql = SELECT +
      (status ? ' WHERE pr.status = $1 ' : '') +
      ' ORDER BY pr.created_at DESC';
    const { rows } = await pool.query(sql, status ? [status] : []);
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const { product_id, supplier_id, quantity } = req.body || {};
    if (!product_id || !supplier_id || !Number.isInteger(quantity) || quantity <= 0) {
      return res.status(400).json({ error: 'Valid product, supplier and quantity > 0 are required.' });
    }
    const { rows } = await pool.query(
      `INSERT INTO purchase_requests (product_id, supplier_id, quantity, requested_by)
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [product_id, supplier_id, quantity, req.user.id]
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    next(err);
  }
});

// PUT /api/purchase-requests/:id/approve — manager or admin only
router.put('/:id/approve', requireRole('admin', 'manager'), async (req, res, next) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Lock the request row so it cannot be approved twice concurrently.
    const { rows } = await client.query(
      'SELECT * FROM purchase_requests WHERE id = $1 FOR UPDATE',
      [req.params.id]
    );
    if (!rows.length) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Purchase request not found.' });
    }
    const pr = rows[0];
    if (pr.status !== 'pending') {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: `Request is already ${pr.status}.` });
    }

    // Lock the product row, then increase stock.
    const { rows: prod } = await client.query(
      'SELECT stock_quantity FROM products WHERE id = $1 FOR UPDATE',
      [pr.product_id]
    );
    const newStock = prod[0].stock_quantity + pr.quantity;
    await client.query(
      'UPDATE products SET stock_quantity = $1, updated_at = NOW() WHERE id = $2',
      [newStock, pr.product_id]
    );

    // Record the incoming stock movement.
    await client.query(
      `INSERT INTO stock_movements (product_id, movement_type, quantity, reference, notes, created_by)
       VALUES ($1, 'IN', $2, $3, $4, $5)`,
      [pr.product_id, pr.quantity, `PR-${pr.id}-APPROVED`,
       'Stock received from approved purchase request', req.user.id]
    );

    const { rows: updated } = await client.query(
      `UPDATE purchase_requests
          SET status = 'approved', reviewed_by = $1, reviewed_at = NOW()
        WHERE id = $2 RETURNING *`,
      [req.user.id, pr.id]
    );

    await client.query('COMMIT');
    res.json({ ...updated[0], new_stock: newStock });
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    next(err);
  } finally {
    client.release();
  }
});

// PUT /api/purchase-requests/:id/reject — manager or admin only
router.put('/:id/reject', requireRole('admin', 'manager'), async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      `UPDATE purchase_requests
          SET status = 'rejected', reviewed_by = $1, reviewed_at = NOW()
        WHERE id = $2 AND status = 'pending' RETURNING *`,
      [req.user.id, req.params.id]
    );
    if (!rows.length) {
      return res.status(400).json({ error: 'Request not found or already reviewed.' });
    }
    res.json(rows[0]);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
