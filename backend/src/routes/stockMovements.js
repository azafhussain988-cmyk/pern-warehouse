// Stock movements.
// The POST endpoint is the heart of the assignment: it must NEVER let stock
// go negative, even when two requests hit the same product at the same time.
// It does this with a real database transaction:
//   1. BEGIN
//   2. SELECT ... FOR UPDATE — locks the product row so no other transaction
//      can read or change its stock until we commit or roll back.
//   3. Validate: for an OUT movement, quantity must be <= current stock.
//      If not, ROLLBACK and answer HTTP 400 "Insufficient stock".
//   4. Update the product stock AND insert the movement row.
//   5. COMMIT — both changes land together, or neither does.
const express = require('express');
const pool = require('../db');

const router = express.Router();

// GET /api/stock-movements?product=&type=&from=&to=
router.get('/', async (req, res, next) => {
  try {
    const { product, type, from, to } = req.query;
    const where = [];
    const params = [];
    if (product) {
      params.push(product);
      where.push(`m.product_id = $${params.length}`);
    }
    if (type === 'IN' || type === 'OUT') {
      params.push(type);
      where.push(`m.movement_type = $${params.length}`);
    }
    if (from) {
      params.push(from);
      where.push(`m.created_at >= $${params.length}`);
    }
    if (to) {
      params.push(to);
      where.push(`m.created_at <= $${params.length}`);
    }
    const sql = `
      SELECT m.*, p.name AS product_name, p.sku AS product_sku,
             u.name AS created_by_name
        FROM stock_movements m
        JOIN products p ON p.id = m.product_id
        LEFT JOIN users u ON u.id = m.created_by
      ` + (where.length ? ' WHERE ' + where.join(' AND ') : '') +
      ' ORDER BY m.created_at DESC LIMIT 200';
    const { rows } = await pool.query(sql, params);
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

// POST /api/stock-movements
router.post('/', async (req, res, next) => {
  const { product_id, movement_type, quantity, reference, notes } = req.body || {};
  if (!product_id || !['IN', 'OUT'].includes(movement_type) || !Number.isInteger(quantity) || quantity <= 0) {
    return res.status(400).json({ error: 'Valid product, movement type (IN/OUT) and quantity > 0 are required.' });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Lock the product row — concurrent requests for the same product wait here.
    const { rows } = await client.query(
      'SELECT id, name, stock_quantity FROM products WHERE id = $1 FOR UPDATE',
      [product_id]
    );
    if (!rows.length) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Product not found.' });
    }
    const product = rows[0];

    // Server-side validation: OUT can never exceed current stock.
    if (movement_type === 'OUT' && quantity > product.stock_quantity) {
      await client.query('ROLLBACK');
      return res.status(400).json({
        error: `Insufficient stock for ${product.name}. Available: ${product.stock_quantity}, requested: ${quantity}.`,
      });
    }

    const newStock = movement_type === 'IN'
      ? product.stock_quantity + quantity
      : product.stock_quantity - quantity;

    await client.query(
      'UPDATE products SET stock_quantity = $1, updated_at = NOW() WHERE id = $2',
      [newStock, product_id]
    );
    const { rows: mv } = await client.query(
      `INSERT INTO stock_movements (product_id, movement_type, quantity, reference, notes, created_by)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [product_id, movement_type, quantity, reference || null, notes || null, req.user.id]
    );

    await client.query('COMMIT');
    res.status(201).json({ ...mv[0], new_stock: newStock });
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    next(err);
  } finally {
    client.release();
  }
});

module.exports = router;
