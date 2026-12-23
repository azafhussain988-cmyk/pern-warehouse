import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, fmtMoney, fmtDate } from '../api';

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/dashboard')
      .then(setData)
      .catch((err) => setError(err.message));
  }, []);

  if (error) return <div className="alert error">{error}</div>;
  if (!data) return <p>Loading dashboard…</p>;

  const cards = [
    ['Total Products', data.total_products],
    ['Suppliers', data.total_suppliers],
    ['Low-Stock Items', data.low_stock_count, 'danger'],
    ['Pending Requests', data.pending_requests, 'warn'],
    ['Stock Value', fmtMoney(data.total_stock_value)],
  ];

  return (
    <div>
      <h1>Dashboard</h1>
      <div className="stats">
        {cards.map(([label, value, tone]) => (
          <div key={label} className={`stat ${tone || ''}`}>
            <div className="stat-value">{value}</div>
            <div className="stat-label">{label}</div>
          </div>
        ))}
      </div>

      <div className="grid-2">
        <section className="card alert-card">
          <h2>Low-Stock Alerts</h2>
          {data.low_stock_products.length === 0 ? (
            <p className="muted">No low-stock items. All stock levels are healthy.</p>
          ) : (
            <table className="table">
              <thead>
                <tr><th>SKU</th><th>Product</th><th>Stock</th><th>Reorder at</th></tr>
              </thead>
              <tbody>
                {data.low_stock_products.map((p) => (
                  <tr key={p.id}>
                    <td>{p.sku}</td>
                    <td>{p.name}</td>
                    <td><span className="badge danger">{p.stock_quantity}</span></td>
                    <td>{p.reorder_level}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <Link className="btn btn-primary" to="/products?low_stock=true">View low-stock products</Link>
        </section>

        <section className="card">
          <h2>Pending Purchase Requests</h2>
          {data.pending_requests === 0 ? (
            <p className="muted">No purchase requests waiting for review.</p>
          ) : (
            <p>
              <strong>{data.pending_requests}</strong> purchase request(s) need a manager or admin decision.
            </p>
          )}
          <Link className="btn btn-primary" to="/purchase-requests">Review requests</Link>
        </section>
      </div>

      <section className="card">
        <h2>Recent Stock Movements</h2>
        {data.recent_movements.length === 0 ? (
          <p className="muted">No movements recorded yet.</p>
        ) : (
          <table className="table">
            <thead>
              <tr><th>Product</th><th>Type</th><th>Qty</th><th>Reference</th><th>Date</th></tr>
            </thead>
            <tbody>
              {data.recent_movements.map((m) => (
                <tr key={m.id}>
                  <td>{m.product_name}</td>
                  <td><span className={`badge ${m.movement_type === 'IN' ? 'ok' : 'warn'}`}>{m.movement_type}</span></td>
                  <td>{m.quantity}</td>
                  <td>{m.reference || '—'}</td>
                  <td>{fmtDate(m.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}
