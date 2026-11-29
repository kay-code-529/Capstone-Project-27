import DashboardLayout from '../../components/layout/DashboardLayout.jsx';
import Button from '../../components/ui/Button.jsx';
import { useAppData } from '../../state/AppDataProvider.jsx';
import A from '../../state/actions.js';
import { calculateTrustScore } from '../../utils/propertyUtils.js';

export default function AdminDashboardPage() {
  const { state, dispatch } = useAppData();
  const total = state.properties.length;
  const verified = state.properties.filter((p) => p.status === 'verified');
  const duplicates = state.properties.filter((p) => p.duplicateFlag);
  const highRisk = state.properties.filter((p) => calculateTrustScore(p).riskBand === 'high');
  const pendingVerification = state.properties.filter((p) => p.status === 'inspection_complete');

  return (
    <DashboardLayout role="admin" title="Inspection & Trust Operations">
      <p>Accra Zone · Sample data. Moderation and demo advance-policy monitoring across active rental zones.</p>

      <section className="card stack" aria-labelledby="portfolio-overview">
        <h2 id="portfolio-overview">Portfolio overview</h2>
        <div className="grid-3">
          <div><strong>{total}</strong><p>total listings</p></div>
          <div><strong>{verified.length}</strong><p>verified ({total ? Math.round((verified.length / total) * 100) : 0}%)</p></div>
          <div><strong>{duplicates.length}</strong><p>flagged duplicate groups</p></div>
          <div><strong>{highRisk.length}</strong><p>high-risk listings</p></div>
        </div>
      </section>

      <section className="card stack" style={{ marginTop: '1rem' }} aria-labelledby="pending-verification">
        <h2 id="pending-verification">Pending admin verification</h2>
        {pendingVerification.length === 0 ? <p>No listings awaiting final verification.</p> : pendingVerification.map((property) => (
          <article key={property.id} className="stack">
            <strong>{property.id} • {property.title}</strong>
            <p>Status: inspection complete. Final admin decision required.</p>
            {(property.advanceMonths > 6 || property.duplicateFlag) && (
              <p className="field__error" role="status">Cannot verify while advance exceeds 6 months or a duplicate flag is present. Request changes or resolve the flag first.</p>
            )}
            <div className="cluster">
              <Button onClick={() => dispatch({ type: A['ADMIN/VERIFY'], actorRole: 'admin', id: property.id })} disabled={property.advanceMonths > 6 || property.duplicateFlag}>Verify listing</Button>
              <Button variant="secondary" onClick={() => dispatch({ type: A['ADMIN/REQUEST_CHANGES'], actorRole: 'admin', id: property.id, reason: 'Admin review requires changes before verification.' })}>Request changes</Button>
            </div>
          </article>
        ))}
      </section>

      <section className="card stack" style={{ marginTop: '1rem' }} aria-labelledby="flagged-duplicates">
        <h2 id="flagged-duplicates">Flagged duplicates</h2>
        {duplicates.length === 0 ? <p>No duplicate pairs pending.</p> : duplicates.map((property) => (
          <article key={property.id} className="stack">
            <strong>{property.id} • {property.title}</strong>
            <p>Match Detected: Confirmed matching verified caretaker phone number and identical premises location in Madina.</p>
            <div className="cluster">
              <Button variant="secondary" onClick={() => dispatch({ type: A['ADMIN/KEEP_BOTH'], actorRole: 'admin', ids: [property.id] })}>Keep both</Button>
              <Button variant="danger" onClick={() => dispatch({ type: A['ADMIN/REMOVE_ONE'], actorRole: 'admin', id: property.id, reason: 'Duplicate listing' })}>Remove one</Button>
            </div>
          </article>
        ))}
      </section>

      <section className="card stack" style={{ marginTop: '1rem' }} aria-labelledby="high-risk-listings">
        <h2 id="high-risk-listings">High-risk listings</h2>
        <div className="stack">
          {highRisk.map((property) => {
            const trust = calculateTrustScore(property);
            return (
              <article key={property.id} className="card">
                <strong>{property.id} • {property.title}</strong>
                <p>{property.area} • GH₵ {property.monthlyRent.toLocaleString('en-GH')} / month</p>
                <p>{trust.score} / 100 Trust • {trust.riskBand} risk</p>
                <p>{property.advanceMonths > 6 ? 'Advance Policy Flag' : 'Renter Protection Hold'}</p>
                <div className="cluster">
                  <Button variant="secondary" onClick={() => dispatch({ type: A['ADMIN/RESOLVE_HIGH_RISK'], actorRole: 'admin', id: property.id, decision: 'reviewed' })}>Mark reviewed</Button>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </DashboardLayout>
  );
}
