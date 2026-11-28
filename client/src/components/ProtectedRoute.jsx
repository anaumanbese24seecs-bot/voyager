import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Loader } from './UI';

export default function ProtectedRoute({ adminOnly = false }) {
  const { isAuthenticated, isAdmin, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="container page-shell">
        <Loader label="Checking your travel journal…" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: `${location.pathname}${location.search}` }} />;
  }

  if (adminOnly && !isAdmin) {
    return (
      <div className="container page-shell">
        <div className="v-empty">
          <h3>Administrator access only</h3>
          <p>Your account does not have permission to open the Voyager dashboard.</p>
        </div>
      </div>
    );
  }

  return <Outlet />;
}
