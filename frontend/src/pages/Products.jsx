import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api, fmtMoney } from '../api';
import Modal from '../components/Modal';

const EMPTY = {
  sku: '', name: '', category_id: '', supplier_id: '',
  unit_price: '', stock_quantity: 0, reorder_level: 5,
};

export default function Products() {
  const [searchParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('');
  const [lowOnly, setLowOnly] = useState(searchParams.get('low_stock') === 'true');
  const [error, setError] = useState('');
  const [modal, setModal] = useState(null); // null | product object | 'new'
  const [form, setForm] = useState(EMPTY);
  const [formError, setFormError] = useState('');

  async function load() {
    try {
      const params = new URLSearchParams();
      if (q) params.set('q', q);
      if (category) params.set('category', category);
      if (lowOnly) params.set('low_stock', 'true');
      const [ps, cs, ss] = await Promise.all([
        api.get('/products?' + params.toString()),
        api.get('/categories'),
        api.get('/suppliers'),
      ]);
      setProducts(ps);
      setCategories(cs);
      setSuppliers(ss);
      setError('');
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => { load(); }, [q, category, lowOnly]);

  function openNew() {
    setForm(EMPTY);
    setFormError('');
    setModal('new');
  }

  function openEdit(p) {
    setForm({ ...p, category_id: p.category_id || '', supplier_id: p.supplier_id || '' });
    setFormError('');
    setModal(p);
  }

  async function save(e) {
    e.preventDefault();
    if (!form.sku.trim() || !form.name.trim()) {
      return setFormError('SKU and product name are required.');
    }
    if (Number(form.unit_price) < 0) return setFormError('Unit price cannot be negative.');
    if (Number(form.stock_quantity) < 0) return setFormError('Stock cannot be negative.');
    if (Number(form.reorder_level) < 0) return setFormError('Reorder level cannot be negative.');
    try {
      const payload = {
        ...form,
        category_id: form.category_id ? Number(form.category_id) : null,
        supplier_id: form.supplier_id ? Number(form.supplier_id) : null,
        unit_price: Number(form.unit_price),
        stock_quantity: Number(form.stock_quantity),
        reorder_level: Number(form.reorder_level),
      };
      if (modal === 'new') await api.post('/products', payload);
      else await api.put(`/products/${modal.id}`, payload);
      setModal(null);
      load();
    } catch (err) {
      setFormError(err.message);
    }
  }

  async function remove(p) {
    if (!window.confirm(`Delete product "${p.name}"? Its movement history will also be removed.`)) return;
    try {
      await api.del(`/products/${p.id}`);
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div>
      <div className="page-head">
        <h1>Products</h1>
        <button className="btn btn-primary" onClick={openNew}>+ Add Product</button>
      </div>
      {error && <div className="alert error">{error}</div>}

      <div className="filters">
        <input
          type="search" placeholder="Search by name or SKU…" value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <select value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="">All categories</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <label className="check">
          <input type="checkbox" checked={lowOnly} onChange={(e) => setLowOnly(e.target.checked)} />
          Low stock only
        </label>
      </div>

      <section className="card">
        <table className="table">
          <thead>
            <tr><th>SKU</th><th>Product</th><th>Category</th><th>Supplier</th><th>Price</th><th>Stock</th><th>Status</th><th></th></tr>
          </thead>
          <tbody>
            {products.length === 0 && (
              <tr><td colSpan="8" className="muted">No products match the filters.</td></tr>
            )}
            {products.map((p) => {
              const low = p.stock_quantity <= p.reorder_level;
              return (
                <tr key={p.id}>
                  <td>{p.sku}</td>
                  <td>{p.name}</td>
                  <td>{p.category_name || '—'}</td>
                  <td>{p.supplier_name || '—'}</td>
                  <td>{fmtMoney(p.unit_price)}</td>
                  <td>{p.stock_quantity}</td>
                  <td>{low ? <span className="badge danger">Low stock</span> : <span className="badge ok">OK</span>}</td>
                  <td className="actions">
                    <button className="btn btn-small" onClick={() => openEdit(p)}>Edit</button>
                    <button className="btn btn-small btn-danger" onClick={() => remove(p)}>Delete</button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>

      {modal && (
        <Modal title={modal === 'new' ? 'Add Product' : `Edit — ${modal.name}`} onClose={() => setModal(null)}>
          <form onSubmit={save} className="form">
            {formError && <div className="alert error">{formError}</div>}
            <div className="form-row">
              <label>SKU *<input value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} required /></label>
              <label>Name *<input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></label>
            </div>
            <div className="form-row">
              <label>Category
                <select value={form.category_id} onChange={(e) => setForm({ ...form, category_id: e.target.value })}>
                  <option value="">— None —</option>
                  {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </label>
              <label>Supplier
                <select value={form.supplier_id} onChange={(e) => setForm({ ...form, supplier_id: e.target.value })}>
                  <option value="">— None —</option>
                  {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </label>
            </div>
            <div className="form-row">
              <label>Unit price (Rs) *
                <input type="number" min="0" step="0.01" value={form.unit_price} onChange={(e) => setForm({ ...form, unit_price: e.target.value })} required />
              </label>
              <label>Stock quantity
                <input type="number" min="0" step="1" value={form.stock_quantity} onChange={(e) => setForm({ ...form, stock_quantity: e.target.value })} />
              </label>
              <label>Reorder level
                <input type="number" min="0" step="1" value={form.reorder_level} onChange={(e) => setForm({ ...form, reorder_level: e.target.value })} />
              </label>
            </div>
            <div className="form-actions">
              <button type="button" className="btn btn-light" onClick={() => setModal(null)}>Cancel</button>
              <button type="submit" className="btn btn-primary">Save product</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
