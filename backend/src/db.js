// PostgreSQL connection pool (all queries are parameterized —
// no string-concatenated SQL anywhere in this project).
const { Pool } = require('pg');

const pool = new Pool({
  host: process.env.PGHOST || 'localhost',
  port: Number(process.env.PGPORT || 5432),
  database: process.env.PGDATABASE || 'warehouse_db',
  user: process.env.PGUSER || 'warehouse',
  password: process.env.PGPASSWORD || 'warehouse123',
});

pool.on('error', (err) => console.error('Unexpected pool error:', err.message));

module.exports = pool;
