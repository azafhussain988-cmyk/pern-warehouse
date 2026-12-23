// Products CRUD + search / category / low-stock filters.
const express = require('express');
const pool = require('../db');

const router = express.Router();

const SELECT = `
  SELECT p.*, c.name AS category_name, s.name AS supplier_name
  FROM products p
  LEFT JOIN categories c ON c.id = p.category_id
  LEFT JOIN suppliers  s ON s.id = p.supplier_id
`;

// GET /api/products?q=&category=&low_stock=true
router.get('/', async (req, res, next) => {
  try {
    const { q, category, low_stock } = req.query;
    const where = [];
    const params = [];
    if (q) {
      params.push(`%${q}%`);
      where.push(`(p.name ILIKE $${params.length} OR p.sku ILIKE $${params.length})`);
    }
    if (category) {
      params.push(category);
      where.push(`p.category_id = $${params.length}`);
    }
    if (low_stock === 'true') {
      where.push('p.stock_quantity <= p.reorder_level');
    }
    const sql = SELECT + (where.length ? ' WHERE ' + where.join(' AND ') : '') + ' ORDER BY p.name';
    const { rows } = await pool.query(sql, params);
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const { rows } = await pool.query(SELECT + ' WHERE p.id = $1', [req.params.id]);
    if (!rows.length) return res.status(404).json({ error: 'Product not found.' });
    res.json(rows[0]);
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const { sku, name, category_id, supplier_id, unit_price, stock_quantity, reorder_level } = req.body || {};
    if (!sku || !name || unit_price === undefined || unit_price === null) {
      return res.status(400).json({ error: 'SKU, name and unit price are required.' });
    }
    if (Number(unit_price) < 0 || Number(stock_quantity || 0) < 0 || Number(reorder_level || 0) < 0) {
      return res.status(400).json({ error: 'Price, stock and reorder level cannot be negative.' });
    }
    const { rows } = await pool.query(
      `INSERT INTO products (sku, name, category_id, supplier_id, unit_price, stock_quantity, reorder_level)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
      [sku.trim(), name.trim(), category_id || null, supplier_id || null,
       unit_price, stock_quantity || 0, reorder_level ?? 5]
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    if (err.code === '23505') {
      return res.status(400).json({ error: 'A product with this SKU already exists.' });
    }
    next(err);
  }
});

router.put('/:id', async (req, res, next) => {
  try {
    const { sku, name, category_id, supplier_id, unit_price, stock_quantity, reorder_level } = req.body || {};
    if (!sku || !name || unit_price === undefined || unit_price === null) {
      return res.status(400).json({ error: 'SKU, name and unit price are required.' });
    }
    if (Number(unit_price) < 0 || Number(stock_quantity || 0) < 0 || Number(reorder_level || 0) < 0) {
      return res.status(400).json({ error: 'Price, stock and reorder level cannot be negative.' });
    }
    const { rows } = await pool.query(
      `UPDATE products
          SET sku = $1, name = $2, category_id = $3, supplier_id = $4,
              unit_price = $5, stock_quantity = $6, reorder_level = $7,
              updated_at = NOW()
        WHERE id = $8 RETURNING *`,
      [sku.trim(), name.trim(), category_id || null, supplier_id || null,
       unit_price, stock_quantity || 0, reorder_level ?? 5, req.params.id]
    );
    if (!rows.length) return res.status(404).json({ error: 'Product not found.' });
    res.json(rows[0]);
  } catch (err) {
    if (err.code === '23505') {
      return res.status(400).json({ error: 'A product with this SKU already exists.' });
    }
    next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const { rows } = await pool.query('DELETE FROM products WHERE id = $1 RETURNING id', [req.params.id]);
    if (!rows.length) return res.status(404).json({ error: 'Product not found.' });
    res.json({ message: 'Product deleted.' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
