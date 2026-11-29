import { Link } from 'react-router-dom';
import DashboardLayout from '../../components/layout/DashboardLayout.jsx';
import PropertyCard from '../../components/properties/PropertyCard.jsx';
import { useAppData } from '../../state/AppDataProvider.jsx';
import A from '../../state/actions.js';

export default function RenterDashboardPage() {
  const { state, dispatch } = useAppData();
  const saved = state.properties.filter((property) => state.savedPropertyIds.includes(property.id));
  const requests = state.viewingRequests.slice(0, 3);

  return (
    <DashboardLayout role="renter" title="Renter dashboard">
      <p>Keep track of saved homes, viewing requests, and demo handover steps.</p>

      <section className="stack" aria-labelledby="saved-homes-heading">
        <div className="cluster" style={{ justifyContent: 'space-between' }}>
          <h2 id="saved-homes-heading">My saved properties</h2>
          <Link className="btn btn--secondary btn--sm" to="/browse">Browse listings</Link>
        </div>
        {saved.length > 0 ? (
          <div className="grid-3">
            {saved.map((property) => (
              <PropertyCard
                key={property.id}
                property={property}
                isSaved
                onSave={(id) => dispatch({ type: A['PROPERTY/UNSAVE'], id })}
              />
            ))}
          </div>
        ) : (
          <p>No saved properties yet. Save a verified home to compare it here.</p>
        )}
      </section>

      <section className="stack" aria-labelledby="requests-heading" style={{ marginTop: '2rem' }}>
        <div className="cluster" style={{ justifyContent: 'space-between' }}>
          <h2 id="requests-heading">My viewing requests</h2>
          <Link className="btn btn--secondary btn--sm" to="/renter/requests">Manage requests</Link>
        </div>
        {requests.length > 0 ? (
          <ul className="stack" style={{ listStyle: 'none', padding: 0, margin: 0 }}>
            {requests.map((request) => {
              const property = state.properties.find((item) => item.id === request.propertyId);
              return (
                <li key={request.id} className="card">
                  <strong>{property?.title || request.propertyId}</strong>
                  <p>{request.date} · {request.time}</p>
                  <p>Status: {request.status}</p>
                </li>
              );
            })}
          </ul>
        ) : (
          <p>No viewing requests yet.</p>
        )}
      </section>
    </DashboardLayout>
  );
}
