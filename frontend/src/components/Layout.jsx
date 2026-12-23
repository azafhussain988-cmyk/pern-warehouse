import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const LINKS = [
  ['/', 'Dashboard'],
  ['/products', 'Products'],
  ['/categories', 'Categories'],
  ['/suppliers', 'Suppliers'],
  ['/stock', 'Stock Movements'],
  ['/purchase-requests', 'Purchase Requests'],
  ['/reports', 'Reports'],
];

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <div className="app">
      <header className="topbar">
        <Link to="/" className="brand">
          <span className="brand-mark">W</span> Warehouse Inventory
        </Link>
        <nav className="nav">
          {LINKS.map(([to, label]) => (
            <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => (isActive ? 'active' : '')}>
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="userbox">
          <span>
            {user?.name} <em>({user?.role})</em>
          </span>
          <button className="btn btn-light" onClick={handleLogout}>Logout</button>
        </div>
      </header>
      <main className="content">
        <Outlet />
      </main>
      <footer className="footer">
        Warehouse Inventory &amp; Supplier Management — Group 4 (PERN Stack)
      </footer>
    </div>
  );
}
