import { Link, NavLink } from 'react-router-dom';

const NAV = {
  renter: [
    ['/renter', 'Overview'],
    ['/renter/requests', 'My requests'],
    ['/renter/reports', 'Reports'],
    ['/renter/handover', 'Handover'],
    ['/renter/account', 'Account'],
  ],
  landlord: [
    ['/landlord', 'Overview'],
    ['/landlord/submit', 'Submit a listing'],
  ],
  inspector: [
    ['/inspector', 'Assigned inspections'],
  ],
  admin: [
    ['/admin', 'Dashboard'],
  ],
};

export default function DashboardLayout({ role = 'renter', title, children }) {
  const links = NAV[role] || NAV.renter;

  return (
    <div className="dashboard-shell">
      <header className="dashboard-header" role="banner">
        <div className="container cluster">
          <Link className="brand" to="/">
            <span className="brand__mark" aria-hidden="true">RS</span>
            <span>RentSafe Ghana</span>
          </Link>
          <span className="badge badge--navy">{role}</span>
        </div>
      </header>
      <div className="container dashboard-grid">
        <aside className="dashboard-sidebar" aria-label={`${role} navigation`}>
          <nav className="stack">
            {links.map(([to, label]) => (
              <NavLink key={to} to={to} end={to !== '/landlord/submit'} className="dashboard-link">{label}</NavLink>
            ))}
            <NavLink to="/support" className="dashboard-link">Help desk</NavLink>
          </nav>
        </aside>
        <main className="dashboard-main" id="main-content">
          <div className="dashboard-banner" role="note">Prototype · Sample details · No real payments</div>
          <h1>{title}</h1>
          {children}
        </main>
      </div>
    </div>
  );
}
