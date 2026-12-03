import { Link } from 'react-router-dom';
import Brand from './Brand.jsx';

export default function SiteFooter() {
  return (
    <footer className="site-footer" role="contentinfo">
      <div className="container site-footer__grid">
        <div>
          <Brand name="RentSafe Ghana" />
          <p>Inspected rentals with a clear record of what was checked.</p>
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
            <li><Link to="/terms">Privacy &amp; terms</Link></li>
            <li><Link to="/photo-credits">Photo credits</Link></li>
          </ul>
        </div>
        <div>
          <h2>Institutional Trust</h2>
          <p>Built by a KNUST student team. <Link to="/about">Meet the team</Link></p>
        </div>
      </div>
      <div className="container site-footer__legal">
        <p>© 2026 RentSafe Ghana. All rights reserved.</p>
        <p className="site-footer__chip">Verification reduces risk; it is not a guarantee. Inspect before you pay.</p>
      </div>
    </footer>
  );
}
