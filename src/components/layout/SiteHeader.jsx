import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { useAuth } from '../../state/AuthProvider.jsx';

const DASHBOARD_PATH = {
  renter: '/renter',
  landlord: '/landlord',
  inspector: '/inspector',
  admin: '/admin',
};

export default function SiteHeader() {
  const { session, signOut, logoutError } = useAuth();
  const [open, setOpen] = useState(false);

  const closeMenu = () => setOpen(false);

  return (
    <header className="site-header" role="banner">
      <div className="container site-header__inner">
        <Link className="brand" to="/" onClick={closeMenu}>
          <span className="brand__mark" aria-hidden="true">RS</span>
          <span>RentSafe Ghana</span>
        </Link>

        <button
          className="icon-button site-header__toggle"
          type="button"
          aria-expanded={open}
          aria-controls="site-navigation"
          aria-label={open ? 'Close navigation' : 'Open navigation'}
          onClick={() => setOpen((value) => !value)}
        >
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>

        <nav id="site-navigation" className={`site-nav ${open ? 'site-nav--open' : ''}`} aria-label="Main navigation">
          <NavLink to="/" end onClick={closeMenu}>Home</NavLink>
          <NavLink to="/browse" onClick={closeMenu}>Browse</NavLink>
          <NavLink to="/how-verification-works" onClick={closeMenu}>How verification works</NavLink>
          <NavLink to="/landlord/submit" onClick={closeMenu}>List a property</NavLink>
          {session.signedIn ? (
            <>
              <NavLink to={DASHBOARD_PATH[session.role] || '/renter'} onClick={closeMenu}>Dashboard</NavLink>
              <button type="button" className="link-button" onClick={() => { signOut(); closeMenu(); }}>Sign out</button>
            </>
          ) : (
            <NavLink to="/login" onClick={closeMenu}>Sign in</NavLink>
          )}
        </nav>
      </div>
      {logoutError && (
        <div className="container">
          <p className="inline-alert" role="alert">{logoutError}</p>
        </div>
      )}
    </header>
  );
}
