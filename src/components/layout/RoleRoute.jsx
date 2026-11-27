import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../state/AuthProvider.jsx';

export default function RoleRoute({ allow = [], children }) {
  const { session } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const allowed = session.signedIn && allow.includes(session.role);

  useEffect(() => {
    if (!allowed && location.pathname !== '/login') {
      navigate('/login', { replace: true, state: { from: location.pathname } });
    }
  }, [allowed, location.pathname, navigate]);

  if (!allowed) return null;
  return children;
}
