// Dashboard summary + reports.
const express = require('express');
const pool = require('../db');

const router = express.Router();

// GET /api/dashboard
router.get('/dashboard', async (req, res, next) => {
  try {
    const [products, suppliers, lowStock, pending, value, recent, lowList] = await Promise.all([
      pool.query('SELECT COUNT(*)::int AS c FROM products'),
      pool.query('SELECT COUNT(*)::int AS c FROM suppliers'),
      pool.query('SELECT COUNT(*)::int AS c FROM products WHERE stock_quantity <= reorder_level'),
      pool.query("SELECT COUNT(*)::int AS c FROM purchase_requests WHERE status = 'pending'"),
      pool.query('SELECT COALESCE(SUM(unit_price * stock_quantity), 0)::float AS v FROM products'),
      pool.query(`
        SELECT m.*, p.name AS product_name
          FROM stock_movements m JOIN products p ON p.id = m.product_id
         ORDER BY m.created_at DESC LIMIT 5`),
      pool.query(`
        SELECT id, sku, name, stock_quantity, reorder_level
          FROM products WHERE stock_quantity <= reorder_level ORDER BY stock_quantity ASC`),
    ]);
    res.json({
      total_products: products.rows[0].c,
      total_suppliers: suppliers.rows[0].c,
      low_stock_count: lowStock.rows[0].c,
      pending_requests: pending.rows[0].c,
      total_stock_value: value.rows[0].v,
      recent_movements: recent.rows,
      low_stock_products: lowList.rows,
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/reports/inventory — stock value by category
router.get('/reports/inventory', async (req, res, next) => {
  try {
    const { rows } = await pool.query(`
      SELECT c.name AS category,
             COUNT(p.id)::int AS product_count,
             COALESCE(SUM(p.stock_quantity), 0)::int AS total_units,
             COALESCE(SUM(p.unit_price * p.stock_quantity), 0)::float AS stock_value
        FROM categories c
        LEFT JOIN products p ON p.category_id = c.id
       GROUP BY c.id, c.name
       ORDER BY stock_value DESC`);
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

// GET /api/reports/movements — counts and quantities by movement type
router.get('/reports/movements', async (req, res, next) => {
  try {
    const [byType, byDay] = await Promise.all([
      pool.query(`
        SELECT movement_type,
               COUNT(*)::int AS movement_count,
               COALESCE(SUM(quantity), 0)::int AS total_quantity
          FROM stock_movements GROUP BY movement_type ORDER BY movement_type`),
      pool.query(`
        SELECT DATE(created_at) AS day, movement_type, COUNT(*)::int AS movement_count
          FROM stock_movements
         WHERE created_at >= NOW() - INTERVAL '14 days'
         GROUP BY day, movement_type ORDER BY day DESC, movement_type`),
    ]);
    res.json({ by_type: byType.rows, by_day: byDay.rows });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
