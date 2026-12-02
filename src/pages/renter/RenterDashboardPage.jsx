import { Link } from 'react-router-dom';
import DashboardLayout from '../../components/layout/DashboardLayout.jsx';
import PropertyCard from '../../components/properties/PropertyCard.jsx';
import ActionError from '../../components/ui/ActionError.jsx';
import QueryState from '../../components/ui/QueryState.jsx';
import { useSavedHomes, useSaveToggle } from '../../features/renter/useSavedHomes.js';
import { viewingLabel } from '../../features/viewingRequests/labels.js';
import { useViewingRequests } from '../../features/viewingRequests/useViewingRequests.js';

export default function RenterDashboardPage() {
  const saved = useSavedHomes();
  const requests = useViewingRequests();
  const { toggle, error } = useSaveToggle();

  return (
    <DashboardLayout role="renter" eyebrow="Renter / Home" title="Renter dashboard" lead="Keep track of saved homes and viewing requests." wide>

      <section className="stack" aria-labelledby="saved-homes-heading">
        <div className="cluster" style={{ justifyContent: 'space-between' }}>
          <h2 id="saved-homes-heading">My saved properties</h2>
          <Link className="btn btn--secondary btn--sm" to="/browse">Browse listings</Link>
        </div>
        <ActionError error={error} />
        <QueryState query={saved} label="saved homes">
          {({ data }) => (data.length > 0 ? (
            <div className="grid-3">
              {data.map((property) => (
                <PropertyCard key={property.id} property={property} isSaved onSave={toggle} />
              ))}
            </div>
          ) : (
            <p>No saved properties yet. Save a verified home to compare it here.</p>
          ))}
        </QueryState>
      </section>

      <section className="stack" aria-labelledby="requests-heading" style={{ marginTop: '2rem' }}>
        <div className="cluster" style={{ justifyContent: 'space-between' }}>
          <h2 id="requests-heading">My viewing requests</h2>
          <Link className="btn btn--secondary btn--sm" to="/renter/requests">Manage requests</Link>
        </div>
        <QueryState query={requests} label="viewing requests">
          {({ data }) => (data.length > 0 ? (
            <ul className="stack plain-list">
              {data.slice(0, 3).map((request) => (
                <li key={request.id} className="card">
                  <strong>{request.property?.title ?? 'Listing unavailable'}</strong>
                  <p>{request.preferredDate} · {request.preferredTime}</p>
                  <p>{viewingLabel(request.status)}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p>No viewing requests yet.</p>
          ))}
        </QueryState>
      </section>
    </DashboardLayout>
  );
}
