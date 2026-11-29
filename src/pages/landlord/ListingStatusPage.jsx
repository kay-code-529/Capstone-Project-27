import { Link, useParams } from 'react-router-dom';
import DashboardLayout from '../../components/layout/DashboardLayout.jsx';
import { useAppData } from '../../state/AppDataProvider.jsx';

export default function ListingStatusPage() {
  const { id } = useParams();
  const { state } = useAppData();
  const property = state.properties.find((item) => item.id === id);

  if (!property) {
    return <DashboardLayout role="landlord" title="Listing status"><p>Listing not found.</p></DashboardLayout>;
  }

  const changesRequested = property.status === 'changes_requested';

  return (
    <DashboardLayout role="landlord" title="Listing status">
      <article className="card stack">
        <h2>{property.title}</h2>
        <p>Status: {property.status}</p>
        {property.status === 'submitted' && (
          <>
            <p><strong>Submission received</strong></p>
            <p>Next: inspection scheduling</p>
          </>
        )}
        {changesRequested && (
          <>
            <p><strong>Changes requested • advance term needs review</strong></p>
            <p>Review the inspection findings and resubmit.</p>
            <ul>
              <li>Update requested advance to 6 months or below for this demo.</li>
              <li>Upload clearer landlord identification.</li>
              <li>Save corrections and send for fresh review.</li>
            </ul>
            <Link className="btn btn--primary" to={`/landlord/submit?edit=${property.id}`}>Edit and resubmit</Link>
          </>
        )}
      </article>
    </DashboardLayout>
  );
}
