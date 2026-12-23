import { useEffect, useState } from 'react';
import { api, fmtMoney } from '../api';

export default function Reports() {
  const [inventory, setInventory] = useState([]);
  const [movements, setMovements] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([api.get('/reports/inventory'), api.get('/reports/movements')])
      .then(([inv, mov]) => {
        setInventory(inv);
        setMovements(mov);
      })
      .catch((err) => setError(err.message));
  }, []);

  if (error) return <div className="alert error">{error}</div>;
  if (!movements) return <p>Loading reports…</p>;

  const totalValue = inventory.reduce((sum, r) => sum + Number(r.stock_value), 0);
  const maxValue = Math.max(1, ...inventory.map((r) => Number(r.stock_value)));

  return (
    <div>
      <h1>Reports</h1>

      <section className="card">
        <h2>Inventory Value by Category</h2>
        <table className="table">
          <thead>
            <tr><th>Category</th><th>Products</th><th>Units in Stock</th><th>Stock Value</th><th>Share</th></tr>
          </thead>
          <tbody>
            {inventory.map((r) => (
              <tr key={r.category}>
                <td>{r.category}</td>
                <td>{r.product_count}</td>
                <td>{r.total_units}</td>
                <td>{fmtMoney(r.stock_value)}</td>
                <td>
                  <div className="bar">
                    <div className="bar-fill" style={{ width: `${(Number(r.stock_value) / maxValue) * 100}%` }} />
                  </div>
                </td>
              </tr>
            ))}
            <tr className="total-row">
              <td>Total</td>
              <td>{inventory.reduce((s, r) => s + r.product_count, 0)}</td>
              <td>{inventory.reduce((s, r) => s + r.total_units, 0)}</td>
              <td>{fmtMoney(totalValue)}</td>
              <td></td>
            </tr>
          </tbody>
        </table>
      </section>

      <div className="grid-2">
        <section className="card">
          <h2>Movement Summary</h2>
          <table className="table">
            <thead>
              <tr><th>Type</th><th>Movements</th><th>Total Quantity</th></tr>
            </thead>
            <tbody>
              {movements.by_type.map((r) => (
                <tr key={r.movement_type}>
                  <td><span className={`badge ${r.movement_type === 'IN' ? 'ok' : 'warn'}`}>{r.movement_type}</span></td>
                  <td>{r.movement_count}</td>
                  <td>{r.total_quantity}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="muted">
            IN = stock received into the warehouse. OUT = stock issued out of the warehouse.
          </p>
        </section>

        <section className="card">
          <h2>Daily Movements (last 14 days)</h2>
          <div className="table-scroll">
            <table className="table">
              <thead>
                <tr><th>Date</th><th>Type</th><th>Movements</th></tr>
              </thead>
              <tbody>
                {movements.by_day.length === 0 && (
                  <tr><td colSpan="3" className="muted">No movements in the last 14 days.</td></tr>
                )}
                {movements.by_day.map((r, i) => (
                  <tr key={i}>
                    <td>{new Date(r.day).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}</td>
                    <td><span className={`badge ${r.movement_type === 'IN' ? 'ok' : 'warn'}`}>{r.movement_type}</span></td>
                    <td>{r.movement_count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
