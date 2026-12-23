// Suppliers CRUD.
const express = require('express');
const pool = require('../db');

const router = express.Router();

router.get('/', async (req, res, next) => {
  try {
    const { rows } = await pool.query('SELECT * FROM suppliers ORDER BY name');
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const { name, contact_person, email, phone, address } = req.body || {};
    if (!name || !name.trim()) {
      return res.status(400).json({ error: 'Supplier name is required.' });
    }
    const { rows } = await pool.query(
      `INSERT INTO suppliers (name, contact_person, email, phone, address)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [name.trim(), contact_person || null, email || null, phone || null, address || null]
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    next(err);
  }
});

router.put('/:id', async (req, res, next) => {
  try {
    const { name, contact_person, email, phone, address } = req.body || {};
    if (!name || !name.trim()) {
      return res.status(400).json({ error: 'Supplier name is required.' });
    }
    const { rows } = await pool.query(
      `UPDATE suppliers SET name = $1, contact_person = $2, email = $3, phone = $4, address = $5
       WHERE id = $6 RETURNING *`,
      [name.trim(), contact_person || null, email || null, phone || null, address || null, req.params.id]
    );
    if (!rows.length) return res.status(404).json({ error: 'Supplier not found.' });
    res.json(rows[0]);
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const { rows } = await pool.query('DELETE FROM suppliers WHERE id = $1 RETURNING id', [req.params.id]);
    if (!rows.length) return res.status(404).json({ error: 'Supplier not found.' });
    res.json({ message: 'Supplier deleted.' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
