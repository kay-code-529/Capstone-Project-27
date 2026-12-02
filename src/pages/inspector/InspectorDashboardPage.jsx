import { Link, useNavigate } from 'react-router-dom';
import DashboardLayout from '../../components/layout/DashboardLayout.jsx';
import ActionError from '../../components/ui/ActionError.jsx';
import Button from '../../components/ui/Button.jsx';
import QueryState from '../../components/ui/QueryState.jsx';
import StatusPill from '../../components/ui/StatusPill.jsx';
import { useClaimInspection, useInspectionQueue, useInspections } from '../../features/inspector/useInspections.js';

function name(property) {
  return [property?.reference, property?.title ?? 'Listing unavailable'].filter(Boolean).join(' • ');
}

export default function InspectorDashboardPage() {
  const navigate = useNavigate();
  const inspections = useInspections();
  const queue = useInspectionQueue();
  const claim = useClaimInspection();

  return (
    <DashboardLayout
      role="inspector"
      eyebrow="Inspector / Queue"
      title="Assigned inspections"
      lead="Complete all five checks and notes before approval."
    >

      <section className="stack" aria-labelledby="assigned-heading">
        <h2 id="assigned-heading">Assigned to me</h2>
        <QueryState query={inspections} label="assigned inspections">
          {({ data }) => (data.length > 0 ? data.map(({ id, property }) => (
            <article key={id} className="card stack">
              <strong>{name(property)}</strong>
              <p>{property?.area}</p>
              {property && <p><StatusPill status={property.status} /></p>}
              <div><Link className="btn btn--secondary btn--sm" to={`/inspector/${id}`}>Open inspection</Link></div>
            </article>
          )) : <p>No inspections are assigned to you.</p>)}
        </QueryState>
      </section>

      <section className="stack" aria-labelledby="queue-heading" style={{ marginTop: '2rem' }}>
        <h2 id="queue-heading">Awaiting scheduling</h2>
        <ActionError error={claim.error} />
        <QueryState query={queue} label="the scheduling queue">
          {({ data }) => (data.length > 0 ? data.map((property) => (
            <article key={property.id} className="card stack">
              <strong>{name(property)}</strong>
              <p>{property.area}</p>
              <div>
                <Button
                  size="sm"
                  disabled={claim.isPending}
                  onClick={() => claim.mutate(property.id, {
                    onSuccess: ({ inspection }) => navigate(`/inspector/${inspection.id}`),
                  })}
                >
                  Schedule inspection
                </Button>
              </div>
            </article>
          )) : <p>No submitted listings are waiting.</p>)}
        </QueryState>
      </section>
    </DashboardLayout>
  );
}
