import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import DashboardLayout from '../../components/layout/DashboardLayout.jsx';
import Button from '../../components/ui/Button.jsx';
import { useAppData } from '../../state/AppDataProvider.jsx';
import A from '../../state/actions.js';

const CHECKS = [
  ['premisesMatchPhotos', 'Premises match the photos', 'Physical walkthrough validates fixtures, rooms, and exterior appearance against submitted media.'],
  ['utilitiesConfirmed', 'Utilities confirmed', 'Electricity meter and running water tested on-site and confirmed operational.'],
  ['landlordIdChecked', 'Landlord ID checked', 'In-person identity verification confirmed against landlord profile and host documentation.'],
  ['advanceWithinPolicy', 'Advance within the 6-month demo policy', 'Requested advance is within the 6-month demo policy.'],
  ['noDuplicateListing', 'No duplicate listing found', 'Verified no competing or conflicting claims or duplicate physical signages for this address.'],
];

export default function InspectionPage() {
  const { id } = useParams();
  const { state, dispatch } = useAppData();
  const property = state.properties.find((item) => item.id === id);
  const [items, setItems] = useState(() => Object.fromEntries(CHECKS.map(([key]) => [key, false])));
  const [notes, setNotes] = useState('');
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [approved, setApproved] = useState(false);
  const [requested, setRequested] = useState(false);

  const checkedCount = useMemo(() => Object.values(items).filter(Boolean).length, [items]);

  if (!property) return <DashboardLayout role="inspector" title="Inspection"><p>Listing not found.</p></DashboardLayout>;

  const approve = () => {
    const allChecked = CHECKS.every(([key]) => items[key]);
    if (!allChecked || notes.trim().length < 10) {
      setError('All five checks and inspection notes are required before approval.');
      return;
    }
    dispatch({ type: A['INSPECTION/COMPLETE'], actorRole: 'inspector', id: property.id, items: { ...items, advanceWithinPolicy: property.advanceMonths <= 6, noDuplicateListing: !property.duplicateFlag }, notes, inspectorName: 'RentSafe Inspector' });
    setApproved(true);
    setError('');
  };

  const requestChanges = () => {
    if (!reason.trim()) {
      setError('A reason is required when requesting changes.');
      return;
    }
    dispatch({ type: A['INSPECTION/REQUEST_CHANGES'], actorRole: 'inspector', id: property.id, reason, reviewer: 'RentSafe Inspector' });
    setRequested(true);
    setError('');
  };

  return (
    <DashboardLayout role="inspector" title="Field Verification">
      <p><strong>{property.id}</strong> • {property.title}</p>
      <p>{checkedCount} of 5 checked</p>

      {approved ? (
        <div className="card stack" role="status">
          <strong>Inspection approved</strong>
          <p>All five checks passed; notes saved. The inspection outcome has been recorded for this demo listing.</p>
          <p>Sent to administrator for final verification.</p>
          <Link className="btn btn--primary" to="/inspector">Back to assigned inspections</Link>
        </div>
      ) : requested ? (
        <div className="card stack" role="status">
          <strong>Changes requested</strong>
          <p>This listing cannot be verified yet. Review the inspection findings and resubmit.</p>
          <p>{reason}</p>
          <Link className="btn btn--primary" to="/inspector">Back to assigned inspections</Link>
        </div>
      ) : (
        <div className="stack">
          <section className="card stack">
            <h2>Compliance Checklist</h2>
            {CHECKS.map(([key, label, detail]) => (
              <label key={key} className="checkbox">
                <input type="checkbox" checked={items[key]} onChange={(e) => setItems({ ...items, [key]: e.target.checked })} />
                <span><strong>{label}</strong><br /><span className="form-note">{detail}</span></span>
              </label>
            ))}
          </section>

          <section className="card stack">
            <label htmlFor="inspection-notes"><strong>Inspector Notes</strong></label>
            <p className="form-note">Required for verification</p>
            <textarea id="inspection-notes" value={notes} maxLength={400} onChange={(e) => setNotes(e.target.value)} />
            <p className="form-note">{notes.length} / 400</p>
          </section>

          <section className="card stack">
            <label htmlFor="request-reason"><strong>Request changes reason</strong></label>
            <textarea id="request-reason" value={reason} onChange={(e) => setReason(e.target.value)} />
            <Button variant="secondary" onClick={requestChanges}>Request changes</Button>
          </section>

          {error && <p className="field__error" role="alert">{error}</p>}
          <Button onClick={approve}>Approve and send to admin</Button>
          <p className="form-note">Only an approved inspection can move this listing to Verified.</p>
        </div>
      )}
    </DashboardLayout>
  );
}
