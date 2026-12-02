import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../state/AuthProvider.jsx';

export default function RoleRoute({ allow = [], children }) {
  const { user, status } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const allowed = status === 'authenticated' && Boolean(user) && allow.includes(user.role);

  useEffect(() => {
    if (status === 'anonymous' && location.pathname !== '/login') {
      navigate('/login', { replace: true, state: { from: location.pathname + location.search } });
    }
  }, [status, location.pathname, location.search, navigate]);

  if (status === 'loading') {
    return (
      <div className="container section" role="status" aria-live="polite">
        <p>Checking your session…</p>
      </div>
    );
  }

  if (status === 'anonymous') return null;

  if (!allowed) {
    return (
      <div className="container section" role="alert" aria-live="assertive">
        <h1>Access denied</h1>
        <p>You do not have permission to view this page.</p>
      </div>
    );
  }

  return children;
}
