import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const [email, setEmail] = useState('admin@warehouse.local');
  const [password, setPassword] = useState('Admin@123');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (!email.includes('@')) return setError('Please enter a valid email address.');
    if (password.length < 6) return setError('Password must be at least 6 characters.');
    setBusy(true);
    try {
      await login(email, password);
      navigate('/');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="login-page">
      <form className="login-card" onSubmit={handleSubmit}>
        <div className="brand-mark big">W</div>
        <h1>Warehouse Inventory</h1>
        <p className="muted">Sign in to manage stock, suppliers and orders.</p>
        {error && <div className="alert error">{error}</div>}
        <label>
          Email
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </label>
        <label>
          Password
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </label>
        <button className="btn btn-primary btn-block" disabled={busy}>
          {busy ? 'Signing in…' : 'Sign in'}
        </button>
        <div className="demo-box">
          <strong>Demo accounts</strong> (password: <code>Admin@123</code>)
          <br />admin@warehouse.local — Aashir Abbasi (Admin)
          <br />manager@warehouse.local — Iqra (Manager)
          <br />staff@warehouse.local — Soma Asad (Staff)
          <br />azaf@warehouse.local — Azaf Hussain (Admin)
          <br />hanzla@warehouse.local — Malik Hanzala (Staff)
        </div>
      </form>
    </div>
  );
}
