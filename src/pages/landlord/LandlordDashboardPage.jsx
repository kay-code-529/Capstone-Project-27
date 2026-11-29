import { Link } from 'react-router-dom';
import DashboardLayout from '../../components/layout/DashboardLayout.jsx';
import { useAppData } from '../../state/AppDataProvider.jsx';

export default function LandlordDashboardPage() {
  const { state } = useAppData();
  const mine = state.properties.filter((property) => ['submitted', 'changes_requested', 'resubmitted', 'inspection_scheduled', 'inspection_complete', 'verified', 'rejected'].includes(property.status));

  return (
    <DashboardLayout role="landlord" title="Landlord dashboard">
      <p>Track your listings, inspection status, and required corrections.</p>
      <div className="cluster" style={{ marginBottom: '1rem' }}>
        <Link className="btn btn--primary" to="/landlord/submit">List a property</Link>
      </div>
      <div className="stack">
        {mine.map((property) => (
          <article key={property.id} className="card">
            <strong>{property.title}</strong>
            <p>{property.area}</p>
            <p>Status: {property.status}</p>
            <Link className="btn btn--secondary btn--sm" to={`/landlord/listings/${property.id}`}>View status</Link>
          </article>
        ))}
      </div>
    </DashboardLayout>
  );
}
