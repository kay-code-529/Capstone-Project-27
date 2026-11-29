import { Link } from 'react-router-dom';
import DashboardLayout from '../../components/layout/DashboardLayout.jsx';
import { useAppData } from '../../state/AppDataProvider.jsx';

export default function InspectorDashboardPage() {
  const { state } = useAppData();
  const assigned = state.properties.filter((property) => ['submitted', 'resubmitted', 'inspection_scheduled', 'inspection_complete'].includes(property.status));

  return (
    <DashboardLayout role="inspector" title="Assigned inspections">
      <p>Field Verification • SAMPLE DATA. Complete all five checks and notes before approval.</p>
      <div className="stack">
        {assigned.map((property) => (
          <article key={property.id} className="card">
            <strong>{property.id} • {property.title}</strong>
            <p>{property.area}, Accra</p>
            <p>Status: {property.status}</p>
            <Link className="btn btn--secondary btn--sm" to={`/inspector/${property.id}`}>Open inspection</Link>
          </article>
        ))}
      </div>
    </DashboardLayout>
  );
}
