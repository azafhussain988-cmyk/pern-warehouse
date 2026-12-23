import { useEffect, useState } from 'react';
import { api } from '../api';
import Modal from '../components/Modal';

// Generic simple CRUD table used by both Categories and Suppliers pages.
export function CrudPage({ title, endpoint, fields, singular }) {
  const [items, setItems] = useState([]);
  const [error, setError] = useState('');
  const [modal, setModal] = useState(null); // null | item | 'new'
  const [form, setForm] = useState({});
  const [formError, setFormError] = useState('');

  async function load() {
    try {
      setItems(await api.get(endpoint));
      setError('');
    } catch (err) {
      setError(err.message);
    }
  }
  useEffect(() => { load(); }, []);

  function openNew() {
    const blank = {};
    fields.forEach((f) => { blank[f.key] = ''; });
    setForm(blank);
    setFormError('');
    setModal('new');
  }

  function openEdit(item) {
    const f = {};
    fields.forEach((fld) => { f[fld.key] = item[fld.key] || ''; });
    setForm(f);
    setFormError('');
    setModal(item);
  }

  async function save(e) {
    e.preventDefault();
    if (!form[fields[0].key] || !String(form[fields[0].key]).trim()) {
      return setFormError(`${fields[0].label} is required.`);
    }
    try {
      if (modal === 'new') await api.post(endpoint, form);
      else await api.put(`${endpoint}/${modal.id}`, form);
      setModal(null);
      load();
    } catch (err) {
      setFormError(err.message);
    }
  }

  async function remove(item) {
    if (!window.confirm(`Delete ${singular} "${item[fields[0].key]}"?`)) return;
    try {
      await api.del(`${endpoint}/${item.id}`);
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div>
      <div className="page-head">
        <h1>{title}</h1>
        <button className="btn btn-primary" onClick={openNew}>+ Add {singular}</button>
      </div>
      {error && <div className="alert error">{error}</div>}
      <section className="card">
        <table className="table">
          <thead>
            <tr>{fields.map((f) => <th key={f.key}>{f.label}</th>)}<th></th></tr>
          </thead>
          <tbody>
            {items.length === 0 && (
              <tr><td colSpan={fields.length + 1} className="muted">No records yet.</td></tr>
            )}
            {items.map((item) => (
              <tr key={item.id}>
                {fields.map((f) => <td key={f.key}>{item[f.key] || '—'}</td>)}
                <td className="actions">
                  <button className="btn btn-small" onClick={() => openEdit(item)}>Edit</button>
                  <button className="btn btn-small btn-danger" onClick={() => remove(item)}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {modal && (
        <Modal title={modal === 'new' ? `Add ${singular}` : `Edit ${singular}`} onClose={() => setModal(null)}>
          <form onSubmit={save} className="form">
            {formError && <div className="alert error">{formError}</div>}
            {fields.map((f) => (
              <label key={f.key}>
                {f.label}{f.key === fields[0].key ? ' *' : ''}
                {f.long ? (
                  <textarea value={form[f.key]} onChange={(e) => setForm({ ...form, [f.key]: e.target.value })} rows="3" />
                ) : (
                  <input value={form[f.key]} onChange={(e) => setForm({ ...form, [f.key]: e.target.value })} required={f.key === fields[0].key} />
                )}
              </label>
            ))}
            <div className="form-actions">
              <button type="button" className="btn btn-light" onClick={() => setModal(null)}>Cancel</button>
              <button type="submit" className="btn btn-primary">Save</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
