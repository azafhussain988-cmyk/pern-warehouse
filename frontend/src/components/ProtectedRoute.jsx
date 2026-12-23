import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// Blocks a route when nobody is logged in.
export default function ProtectedRoute({ children }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  return children;
}
