import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../state/AuthProvider.jsx';

export default function RoleRoute({ allow = [], children }) {
  const { user, status } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const allowed = status === 'authenticated' && Boolean(user) && allow.includes(user.role);

  useEffect(() => {
    if (status !== 'loading' && !allowed && location.pathname !== '/login') {
      navigate('/login', { replace: true, state: { from: location.pathname } });
    }
  }, [allowed, status, location.pathname, navigate]);

  if (status === 'loading') {
    return (
      <div className="container section" role="status" aria-live="polite">
        <p>Checking your session…</p>
      </div>
    );
  }

  if (!allowed) return null;
  return children;
}
