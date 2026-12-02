import { Link } from 'react-router-dom';
import DashboardLayout from '../../components/layout/DashboardLayout.jsx';
import SidePanel from '../../components/layout/SidePanel.jsx';
import ActionError from '../../components/ui/ActionError.jsx';
import Button from '../../components/ui/Button.jsx';
import QueryState from '../../components/ui/QueryState.jsx';
import StatusPill from '../../components/ui/StatusPill.jsx';
import { useMyListings } from '../../features/landlord/useListings.js';
import { viewingLabel } from '../../features/viewingRequests/labels.js';
import { useRespondToRequest, useViewingRequests } from '../../features/viewingRequests/useViewingRequests.js';

const ANSWERABLE = ['pending', 'rescheduled'];

export default function LandlordDashboardPage() {
  const listings = useMyListings();
  const requests = useViewingRequests();
  const respond = useRespondToRequest();

  return (
    <DashboardLayout
      role="landlord"
      eyebrow="Landlord / Home"
      title="Landlord dashboard"
      lead="Track your listings, inspection status, and required corrections."
      aside={<SidePanel title="How listing works" lines={['Submit the details and at least four photos.', 'An inspector visits the property in person.', 'An administrator makes the final decision. Only verified listings are public.']} />}
    >
      <div className="cluster" style={{ marginBottom: '1rem' }}>
        <Link className="btn btn--primary" to="/landlord/submit">List a property</Link>
      </div>

      <section className="stack" aria-labelledby="my-listings">
        <h2 id="my-listings">My listings</h2>
        <QueryState query={listings} label="your listings">
          {({ data }) => (data.length > 0 ? data.map((property) => (
            <article key={property.id} className="card stack">
              <strong>{property.title}</strong>
              <p>{property.area}</p>
              <p><StatusPill status={property.status} /></p>
              <div><Link className="btn btn--secondary btn--sm" to={`/landlord/listings/${property.id}`}>View status</Link></div>
            </article>
          )) : <p>You have not listed a property yet.</p>)}
        </QueryState>
      </section>

      <section className="stack" aria-labelledby="listing-requests" style={{ marginTop: '2rem' }}>
        <h2 id="listing-requests">Viewing requests</h2>
        <ActionError error={respond.error} />
        <QueryState query={requests} label="viewing requests">
          {({ data }) => (data.length > 0 ? data.map((request) => (
            <article key={request.id} className="card stack">
              <strong>{request.property?.title ?? 'Listing unavailable'}</strong>
              <p>{request.preferredDate} · {request.preferredTime} (Ghana time)</p>
              <p>Contact: {request.phone}</p>
              {request.message && <p>{request.message}</p>}
              <p>{viewingLabel(request.status)}</p>
              {ANSWERABLE.includes(request.status) && (
                <div className="cluster">
                  <Button disabled={respond.isPending} onClick={() => respond.mutate({ id: request.id, action: 'CONFIRM' })}>Confirm viewing</Button>
                  <Button variant="secondary" disabled={respond.isPending} onClick={() => respond.mutate({ id: request.id, action: 'DECLINE' })}>Decline viewing</Button>
                </div>
              )}
            </article>
          )) : <p>No viewing requests yet.</p>)}
        </QueryState>
      </section>
    </DashboardLayout>
  );
}
