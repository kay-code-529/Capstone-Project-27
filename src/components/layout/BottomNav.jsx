import { NavLink } from 'react-router-dom';
import { Heart, Search, ShieldAlert, UserRound } from 'lucide-react';
import { useAuth } from '../../state/AuthProvider.jsx';
import { DASHBOARD_PATH } from './paths.js';

export default function BottomNav() {
  const { session } = useAuth();
  const account = session.signedIn ? DASHBOARD_PATH[session.role] || '/renter' : '/login';
  const items = [
    ['/browse', 'Browse', Search],
    ['/renter', 'Saved', Heart],
    ['/how-verification-works', 'Risk check', ShieldAlert],
    [account, 'Account', UserRound],
  ];

  return (
    <nav className="bottom-nav" aria-label="Quick links">
      {items.map(([to, label, Icon]) => (
        <NavLink key={label} to={to} end>
          <Icon size={20} aria-hidden="true" />
          {label}
        </NavLink>
      ))}
    </nav>
  );
}
