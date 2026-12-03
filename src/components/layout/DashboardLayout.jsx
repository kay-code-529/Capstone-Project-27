import { Link, NavLink } from 'react-router-dom';
import {
  Bell,
  CalendarCheck,
  ClipboardCheck,
  Flag,
  Home,
  KeyRound,
  LayoutDashboard,
  Search,
  ShieldAlert,
  SquarePlus,
  UserRound,
} from 'lucide-react';
import { useNotifications } from '../../features/notifications/useNotifications.js';
import { useAuth } from '../../state/AuthProvider.jsx';
import PageTransition from '../motion/PageTransition.jsx';
import Brand from './Brand.jsx';

const ACCOUNT = ['/account', 'My account', UserRound];

const NAV = {
  renter: [
    ['/browse', 'Browse homes', Search],
    ['/renter', 'Saved', Home],
    ['/renter/requests', 'My requests', CalendarCheck],
    ['/renter/handover', 'Handover', KeyRound],
    ['/renter/reports', 'Reports', Flag],
    ACCOUNT,
  ],
  landlord: [
    ['/landlord', 'My listings', LayoutDashboard],
    ['/landlord/submit', 'List a property', SquarePlus],
    ['/landlord/cases', 'Disputes & support', Flag],
    ['/browse', 'Browse homes', Search],
    ACCOUNT,
  ],
  inspector: [
    ['/inspector', 'Inspections', ClipboardCheck],
    ACCOUNT,
  ],
  admin: [
    ['/admin', 'Dashboard', LayoutDashboard],
    ['/admin#pending-verification', 'Listings', ClipboardCheck],
    ['/admin#flagged-duplicates', 'Flagged', ShieldAlert],
    ['/admin#cases', 'Cases', Flag],
    ACCOUNT,
  ],
};

function BellLink() {
  const { status } = useAuth();
  const { data } = useNotifications({ enabled: status === 'authenticated' });
  const unread = (data?.data ?? []).filter((item) => !item.readAt).length;
  return (
    <Link className="task-bell" to="/notifications" aria-label={unread ? `Notifications, ${unread} unread` : 'Notifications'}>
      <Bell size={20} aria-hidden="true" />
      {unread > 0 && <span className="task-bell__count" aria-hidden="true">{unread}</span>}
    </Link>
  );
}

/**
 * The signed-in task shell from the design: label, title and lead, then a main
 * column with an optional side panel.
 */
export default function DashboardLayout({ role = 'renter', eyebrow = role, title, lead, aside, wide = false, children }) {
  const links = NAV[role] || NAV.renter;

  return (
    <div className="task-shell">
      <a className="skip-link" href="#main-content">Skip to main content</a>
      <header className="task-header" role="banner">
        <div className="container task-header__inner">
          <Brand name="RentSafe Ghana" />
          <nav className="task-nav" aria-label={`${role} navigation`}>
            {links.map(([to, label, Icon]) => (
              to.includes('#') ? (
                <Link key={to} to={to}><Icon size={20} aria-hidden="true" />{label}</Link>
              ) : (
                <NavLink key={to} to={to} end><Icon size={20} aria-hidden="true" />{label}</NavLink>
              )
            ))}
          </nav>
          <div className="task-header__tools"><BellLink /></div>
        </div>
      </header>
      <main className={`task-page ${wide ? 'task-page--wide' : ''}`} id="main-content">
        <header className="task-page__heading">
          <p className="eyebrow">{eyebrow}</p>
          <h1>{title}</h1>
          {lead && <p className="task-page__lead">{lead}</p>}
        </header>
        <PageTransition>
        {aside ? (
          <div className="task-page__grid">
            <div className="task-page__main">{children}</div>
            <aside className="task-page__aside">{aside}</aside>
          </div>
        ) : (
          <div className="task-page__main">{children}</div>
        )}
        </PageTransition>
        <footer className="task-page__footer">
          <Link to="/support">Help desk</Link> · <Link to="/terms">Privacy &amp; terms</Link>
        </footer>
      </main>
    </div>
  );
}
