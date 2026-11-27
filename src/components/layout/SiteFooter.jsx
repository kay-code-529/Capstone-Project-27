import { Link } from 'react-router-dom';

export default function SiteFooter() {
  return (
    <footer className="site-footer" role="contentinfo">
      <div className="container site-footer__grid">
        <div>
          <strong>RentSafe Ghana</strong>
          <p>A verified rental platform prototype.</p>
          <p>Sample data for a student project.</p>
        </div>
        <div>
          <h2>Platform</h2>
          <ul>
            <li><Link to="/browse">Verified Listings</Link></li>
            <li><Link to="/how-verification-works">Verification Protocol</Link></li>
            <li><Link to="/landlord/submit">List a Property</Link></li>
          </ul>
        </div>
        <div>
          <h2>Support</h2>
          <ul>
            <li><Link to="/support">Help centre</Link></li>
            <li><Link to="/how-verification-works">How verification works</Link></li>
            <li><Link to="/support">Terms</Link></li>
          </ul>
        </div>
        <div>
          <h2>Institutional Trust</h2>
          <p>A verified rental platform prototype.</p>
          <p>Sample data for a student project.</p>
        </div>
      </div>
      <div className="container site-footer__legal">
        <p>© 2024 RentSafe Ghana Ltd. All rights reserved.</p>
        <p>Prototype Disclaimer: Demonstration environment for verified tenancy workflows.</p>
      </div>
    </footer>
  );
}
