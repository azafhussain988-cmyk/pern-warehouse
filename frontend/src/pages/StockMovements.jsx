import { useEffect, useState } from 'react';
import { api, fmtDate } from '../api';

export default function StockMovements() {
  const [movements, setMovements] = useState([]);
  const [products, setProducts] = useState([]);
  const [productId, setProductId] = useState('');
  const [type, setType] = useState('IN');
  const [quantity, setQuantity] = useState('');
  const [reference, setReference] = useState('');
  const [notes, setNotes] = useState('');
  const [filterType, setFilterType] = useState('');
  const [filterProduct, setFilterProduct] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [busy, setBusy] = useState(false);

  async function load() {
    try {
      const params = new URLSearchParams();
      if (filterType) params.set('type', filterType);
      if (filterProduct) params.set('product', filterProduct);
      const [ms, ps] = await Promise.all([
        api.get('/stock-movements?' + params.toString()),
        api.get('/products'),
      ]);
      setMovements(ms);
      setProducts(ps);
      setError('');
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => { load(); }, [filterType, filterProduct]);

  async function submit(e) {
    e.preventDefault();
    setError('');
    setSuccess('');
    if (!productId) return setError('Please choose a product.');
    if (!Number.isInteger(Number(quantity)) || Number(quantity) <= 0) {
      return setError('Quantity must be a whole number greater than 0.');
    }
    setBusy(true);
    try {
      const res = await api.post('/stock-movements', {
        product_id: Number(productId),
        movement_type: type,
        quantity: Number(quantity),
        reference: reference.trim() || undefined,
        notes: notes.trim() || undefined,
      });
      setSuccess(
        `${type === 'IN' ? 'Received' : 'Issued'} ${res.quantity} unit(s). New stock: ${res.new_stock}.`
      );
      setQuantity('');
      setReference('');
      setNotes('');
      load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const selected = products.find((p) => String(p.id) === productId);

  return (
    <div>
      <h1>Stock Movements</h1>
      <div className="grid-2">
        <section className="card">
          <h2>Record a Movement</h2>
          {error && <div className="alert error">{error}</div>}
          {success && <div className="alert ok">{success}</div>}
          <form onSubmit={submit} className="form">
            <label>
              Product *
              <select value={productId} onChange={(e) => setProductId(e.target.value)} required>
                <option value="">— Select product —</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.sku}) — stock: {p.stock_quantity}
                  </option>
                ))}
              </select>
            </label>
            {selected && (
              <p className="muted">
                Current stock: <strong>{selected.stock_quantity}</strong>
                {selected.stock_quantity <= selected.reorder_level && (
                  <span className="badge danger"> Low stock</span>
                )}
              </p>
            )}
            <div className="form-row">
              <label>
                Movement type *
                <select value={type} onChange={(e) => setType(e.target.value)}>
                  <option value="IN">IN — stock received</option>
                  <option value="OUT">OUT — stock issued</option>
                </select>
              </label>
              <label>
                Quantity *
                <input type="number" min="1" step="1" value={quantity} onChange={(e) => setQuantity(e.target.value)} required />
              </label>
            </div>
            <label>
              Reference (e.g. PO number)
              <input value={reference} onChange={(e) => setReference(e.target.value)} placeholder="PO-2026-030" />
            </label>
            <label>
              Notes
              <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows="2" />
            </label>
            <button className="btn btn-primary" disabled={busy}>
              {busy ? 'Saving…' : 'Record movement'}
            </button>
          </form>
        </section>

        <section className="card">
          <h2>Movement History</h2>
          <div className="filters">
            <select value={filterType} onChange={(e) => setFilterType(e.target.value)}>
              <option value="">All types</option>
              <option value="IN">IN only</option>
              <option value="OUT">OUT only</option>
            </select>
            <select value={filterProduct} onChange={(e) => setFilterProduct(e.target.value)}>
              <option value="">All products</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>
          <div className="table-scroll">
            <table className="table">
              <thead>
                <tr><th>Product</th><th>Type</th><th>Qty</th><th>Reference</th><th>By</th><th>Date</th></tr>
              </thead>
              <tbody>
                {movements.length === 0 && (
                  <tr><td colSpan="6" className="muted">No movements match the filters.</td></tr>
                )}
                {movements.map((m) => (
                  <tr key={m.id}>
                    <td>{m.product_name}</td>
                    <td><span className={`badge ${m.movement_type === 'IN' ? 'ok' : 'warn'}`}>{m.movement_type}</span></td>
                    <td>{m.quantity}</td>
                    <td>{m.reference || '—'}</td>
                    <td>{m.created_by_name || '—'}</td>
                    <td>{fmtDate(m.created_at)}</td>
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
