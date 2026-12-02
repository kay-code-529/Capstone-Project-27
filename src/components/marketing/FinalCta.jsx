import { Link } from 'react-router-dom';

export default function FinalCta() {
  return (
    <section className="final-cta">
      <div className="container final-cta__inner">
        <h2>Compare inspected homes, landlord checks, and clearly marked audit risks.</h2>
        <div className="cluster">
          <Link to="/browse" className="btn btn--secondary btn--lg">Browse All Listings</Link>
          <Link to="/landlord/submit" className="btn btn--ghost btn--lg">List a Property</Link>
        </div>
      </div>
    </section>
  );
}
