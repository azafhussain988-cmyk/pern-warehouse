// Warehouse Inventory & Supplier Management System — API server.
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const pool = require('./db');
const { authRequired } = require('./middleware/auth');

const app = express();
app.use(cors());
app.use(express.json());

// Public health check
app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

// Public auth (login); register is protected inside its router.
app.use('/api/auth', require('./routes/auth'));

// All other API routes require a valid JWT.
app.use(authRequired);
app.use('/api/categories', require('./routes/categories'));
app.use('/api/suppliers', require('./routes/suppliers'));
app.use('/api/products', require('./routes/products'));
app.use('/api/stock-movements', require('./routes/stockMovements'));
app.use('/api/purchase-requests', require('./routes/purchaseRequests'));
app.use('/api', require('./routes/dashboard'));

// 404 for unknown API routes
app.use('/api', (req, res) => res.status(404).json({ error: 'API route not found.' }));

// Central error handler — never leak stack traces to the client.
app.use((err, req, res, _next) => {
  console.error(err);
  res.status(err.status || 500).json({ error: err.message || 'Internal server error.' });
});

const PORT = Number(process.env.PORT || 5000);
const server = app.listen(PORT, () => {
  console.log(`Warehouse API listening on http://localhost:${PORT}`);
});

// Graceful shutdown closes the DB pool.
process.on('SIGTERM', async () => {
  server.close(async () => {
    await pool.end();
    process.exit(0);
  });
});
