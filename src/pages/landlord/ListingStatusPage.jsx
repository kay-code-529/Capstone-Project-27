import { Link, useParams } from 'react-router-dom';
import DashboardLayout from '../../components/layout/DashboardLayout.jsx';
import SidePanel from '../../components/layout/SidePanel.jsx';
import QueryState from '../../components/ui/QueryState.jsx';
import StatusPill from '../../components/ui/StatusPill.jsx';
import { useMyListing } from '../../features/landlord/useListings.js';

const NEXT = {
  draft: 'Your draft is saved. Submit it to request an inspection.',
  submitted: 'Submission received. Next: inspection scheduling',
  resubmitted: 'Corrections received. Next: inspection scheduling',
  inspection_scheduled: 'An inspector has been assigned to this listing.',
  inspection_complete: 'Inspection complete. Next: final administrator decision.',
  changes_requested: 'Review the inspection findings and resubmit.',
  verified: 'This listing is verified and publicly visible.',
  rejected: 'This listing was not approved and is not published.',
};

export default function ListingStatusPage() {
  const { id } = useParams();
  const listing = useMyListing(id);

  return (
    <DashboardLayout
      role="landlord"
      eyebrow="Landlord / Status"
      title="Listing status"
      lead="See where this listing is in the review."
      aside={<SidePanel title="Review steps" lines={['1. Submitted', '2. Inspected in person', '3. Final administrator decision']} />}
    >
      <QueryState query={listing} label="this listing">
        {(property) => (
          <article className="card stack">
            <h2>{property.title}</h2>
            <div className="status-card stack">
              <StatusPill status={property.status} />
              <p>{NEXT[property.status]}</p>
            </div>
            {property.status === 'changes_requested' && (
              <>
                <h3>What needs fixing</h3>
                <p>{property.inspectionNotes ?? 'The inspector left no notes.'}</p>
                <div><Link className="btn btn--primary" to={`/landlord/submit?edit=${property.id}`}>Edit and resubmit</Link></div>
              </>
            )}
            {property.status === 'draft' && (
              <div><Link className="btn btn--primary" to={`/landlord/submit?edit=${property.id}`}>Finish this draft</Link></div>
            )}
            <p className="form-note">Only an approved inspection can move this listing to Verified.</p>
          </article>
        )}
      </QueryState>
    </DashboardLayout>
  );
}
