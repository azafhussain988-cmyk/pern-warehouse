import { useEffect, useState } from 'react';
import { api, fmtDate } from '../api';
import { useAuth } from '../context/AuthContext';

const STATUS_BADGE = { pending: 'warn', approved: 'ok', rejected: 'danger' };

export default function PurchaseRequests() {
  const { user } = useAuth();
  const canReview = user && ['admin', 'manager'].includes(user.role);
  const [requests, setRequests] = useState([]);
  const [products, setProducts] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [status, setStatus] = useState('');
  const [productId, setProductId] = useState('');
  const [supplierId, setSupplierId] = useState('');
  const [quantity, setQuantity] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [busy, setBusy] = useState(false);

  async function load() {
    try {
      const [rs, ps, ss] = await Promise.all([
        api.get('/purchase-requests' + (status ? `?status=${status}` : '')),
        api.get('/products'),
        api.get('/suppliers'),
      ]);
      setRequests(rs);
      setProducts(ps);
      setSuppliers(ss);
      setError('');
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => { load(); }, [status]);

  async function create(e) {
    e.preventDefault();
    setError('');
    setSuccess('');
    if (!productId || !supplierId) return setError('Please choose a product and a supplier.');
    if (!Number.isInteger(Number(quantity)) || Number(quantity) <= 0) {
      return setError('Quantity must be a whole number greater than 0.');
    }
    setBusy(true);
    try {
      await api.post('/purchase-requests', {
        product_id: Number(productId),
        supplier_id: Number(supplierId),
        quantity: Number(quantity),
      });
      setSuccess('Purchase request created — it is now pending review.');
      setProductId('');
      setSupplierId('');
      setQuantity('');
      load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function review(id, action) {
    if (!window.confirm(`Are you sure you want to ${action} this request?`)) return;
    try {
      const res = await api.put(`/purchase-requests/${id}/${action}`);
      setSuccess(
        action === 'approve'
          ? `Request approved. Stock increased — new stock for the product: ${res.new_stock}.`
          : 'Request rejected.'
      );
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div>
      <h1>Purchase Requests</h1>
      {error && <div className="alert error">{error}</div>}
      {success && <div className="alert ok">{success}</div>}

      <div className="grid-2">
        <section className="card">
          <h2>New Purchase Request</h2>
          <form onSubmit={create} className="form">
            <label>
              Product *
              <select value={productId} onChange={(e) => setProductId(e.target.value)} required>
                <option value="">— Select product —</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>{p.name} ({p.sku})</option>
                ))}
              </select>
            </label>
            <label>
              Supplier *
              <select value={supplierId} onChange={(e) => setSupplierId(e.target.value)} required>
                <option value="">— Select supplier —</option>
                {suppliers.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </label>
            <label>
              Quantity *
              <input type="number" min="1" step="1" value={quantity} onChange={(e) => setQuantity(e.target.value)} required />
            </label>
            <button className="btn btn-primary" disabled={busy}>
              {busy ? 'Submitting…' : 'Submit request'}
            </button>
            <p className="muted">
              Approving a request adds the quantity to stock automatically and records an IN movement.
            </p>
          </form>
        </section>

        <section className="card">
          <h2>Requests</h2>
          <div className="filters">
            <select value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="">All statuses</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>
          <div className="table-scroll">
            <table className="table">
              <thead>
                <tr><th>Product</th><th>Supplier</th><th>Qty</th><th>Status</th><th>Requested by</th><th>Date</th><th></th></tr>
              </thead>
              <tbody>
                {requests.length === 0 && (
                  <tr><td colSpan="7" className="muted">No requests match the filter.</td></tr>
                )}
                {requests.map((r) => (
                  <tr key={r.id}>
                    <td>{r.product_name}</td>
                    <td>{r.supplier_name}</td>
                    <td>{r.quantity}</td>
                    <td><span className={`badge ${STATUS_BADGE[r.status]}`}>{r.status}</span></td>
                    <td>{r.requested_by_name || '—'}</td>
                    <td>{fmtDate(r.created_at)}</td>
                    <td className="actions">
                      {canReview && r.status === 'pending' && (
                        <>
                          <button className="btn btn-small btn-ok" onClick={() => review(r.id, 'approve')}>Approve</button>
                          <button className="btn btn-small btn-danger" onClick={() => review(r.id, 'reject')}>Reject</button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!canReview && (
            <p className="muted">Only managers and admins can approve or reject requests. You are signed in as staff.</p>
          )}
        </section>
      </div>
    </div>
  );
}
