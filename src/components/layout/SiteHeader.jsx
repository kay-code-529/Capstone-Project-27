import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Menu, UserRound, X } from 'lucide-react';
import { useAuth } from '../../state/AuthProvider.jsx';
import { useScrolled } from '../motion/useScrolled.js';
import Brand from './Brand.jsx';
import { DASHBOARD_PATH } from './paths.js';

export default function SiteHeader() {
  const { session, signOut, logoutError } = useAuth();
  const [open, setOpen] = useState(false);
  const scrolled = useScrolled();
  const closeMenu = () => setOpen(false);
  const accountPath = session.signedIn ? DASHBOARD_PATH[session.role] || '/renter' : '/login';

  return (
    <header className={`site-header${scrolled ? ' site-header--scrolled' : ''}`} role="banner">
      <div className="container site-header__inner">
        <Brand onClick={closeMenu} />

        <nav id="site-navigation" className={`site-nav ${open ? 'site-nav--open' : ''}`} aria-label="Main navigation">
          <NavLink to="/browse" onClick={closeMenu}>Browse</NavLink>
          <NavLink to="/how-verification-works" onClick={closeMenu}>How verification works</NavLink>
          <NavLink to="/landlord/submit" onClick={closeMenu}>List a property</NavLink>
        </nav>

        <div className="site-account">
          {session.signedIn && (
            <button type="button" className="link-button" onClick={() => { signOut(); closeMenu(); }}>Sign out</button>
          )}
          <Link className="site-avatar" to={accountPath} aria-label={session.signedIn ? 'Dashboard' : 'Sign in'} onClick={closeMenu}>
            <UserRound size={18} aria-hidden="true" />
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
        </div>
      </div>
      {logoutError && (
        <div className="container">
          <p className="inline-alert" role="alert">{logoutError}</p>
        </div>
      )}
    </header>
  );
}
