import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import DashboardLayout from '../../components/layout/DashboardLayout.jsx';
import SidePanel from '../../components/layout/SidePanel.jsx';
import ActionError from '../../components/ui/ActionError.jsx';
import Button from '../../components/ui/Button.jsx';
import QueryState from '../../components/ui/QueryState.jsx';
import { useCompleteInspection, useInspection, useRequestChanges } from '../../features/inspector/useInspections.js';

const CHECKS = [
  ['Premises match the photos', 'Physical walkthrough validates fixtures, rooms, and exterior appearance against submitted media.'],
  ['Utilities confirmed', 'Electricity meter and running water tested on-site and confirmed operational.'],
  ['Landlord ID checked', 'In-person identity verification confirmed against landlord profile and host documentation.'],
  ['Advance within the 6-month advance policy', 'Requested advance is within the 6-month advance policy.'],
  ['No duplicate listing found', 'Verified no competing or conflicting claims or duplicate physical signages for this address.'],
];

// A listing sent back for changes reopens here only once the landlord resubmits it.
const INSPECTABLE = ['submitted', 'resubmitted', 'inspection_scheduled'];

function Outcome({ title, children }) {
  return (
    <div className="card stack" role="status">
      <strong>{title}</strong>
      {children}
      <div><Link className="btn btn--primary" to="/inspector">Back to assigned inspections</Link></div>
    </div>
  );
}

function Checklist({ inspection }) {
  const { property } = inspection;
  const complete = useCompleteInspection(inspection.id);
  const changes = useRequestChanges(inspection.id);
  const [items, setItems] = useState(() => Object.fromEntries(CHECKS.map(([label]) => [label, false])));
  const [notes, setNotes] = useState('');
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const checkedCount = Object.values(items).filter(Boolean).length;

  const approve = () => {
    changes.reset();
    if (checkedCount < CHECKS.length || !notes.trim()) {
      setError('All five checks and inspection notes are required before approval.');
      return;
    }
    setError('');
    complete.mutate({ items, notes: notes.trim() });
  };

  const requestChanges = () => {
    complete.reset();
    if (!reason.trim()) {
      setError('A reason is required when requesting changes.');
      return;
    }
    setError('');
    changes.mutate(reason.trim());
  };

  if (complete.isSuccess) {
    return (
      <Outcome title="Inspection approved">
        <p>All five checks passed; notes saved.</p>
        <p>Sent to administrator for final verification.</p>
      </Outcome>
    );
  }
  if (changes.isSuccess) {
    return (
      <Outcome title="Changes requested">
        <p>This listing cannot be verified yet. The landlord can review the findings and resubmit.</p>
        <p>{reason}</p>
      </Outcome>
    );
  }

  return (
    <div className="stack">
      <p>{checkedCount} of 5 checked</p>
      <dl className="card definition">
        <dt>Advance requested</dt><dd>{property?.advanceMonths} months</dd>
        <dt>Duplicate flag</dt><dd>{property?.duplicateFlag ? 'Open' : 'None'}</dd>
      </dl>
      <section className="card stack">
        <h2>Compliance Checklist</h2>
        {CHECKS.map(([label, detail]) => (
          <label key={label} className="checkbox">
            <input type="checkbox" checked={items[label]} onChange={(e) => setItems({ ...items, [label]: e.target.checked })} />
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
        <Button variant="secondary" loading={changes.isPending} disabled={complete.isPending} onClick={requestChanges}>Request changes</Button>
      </section>

      {error && <p className="field__error" role="alert">{error}</p>}
      <ActionError error={complete.error || changes.error} />
      <Button loading={complete.isPending} disabled={changes.isPending} onClick={approve}>Approve and send to admin</Button>
      <p className="form-note">Only an approved inspection can move this listing to Verified.</p>
    </div>
  );
}

function InspectionBody({ inspection }) {
  // Decided once on arrival, so the result of this visit's own action stays visible.
  const [readOnly] = useState(
    inspection.status === 'completed' || !INSPECTABLE.includes(inspection.property?.status),
  );
  if (!readOnly) return <Checklist inspection={inspection} />;
  if (inspection.status === 'completed') {
    return <Outcome title="Inspection approved"><p>{inspection.notes}</p></Outcome>;
  }
  return (
    <Outcome title="Waiting for the landlord">
      <p>This inspection reopens when the landlord resubmits the listing.</p>
      <p>{inspection.notes}</p>
    </Outcome>
  );
}

export default function InspectionPage() {
  const { id } = useParams();
  const query = useInspection(id);

  return (
    <DashboardLayout
      role="inspector"
      eyebrow="Inspector / Field check"
      title="Field Verification"
      lead="Record what you saw on site. Your notes stay with the listing record."
      aside={<SidePanel title="Before you approve" lines={['All five checks and written notes are required.', 'If a check fails, request changes and give the reason.', 'An administrator makes the final decision.']} />}
    >
      <QueryState query={query} label="this inspection">
        {({ inspection }) => (
          <>
            <p><strong>{inspection.property?.reference}</strong> • {inspection.property?.title}</p>
            <InspectionBody key={inspection.id} inspection={inspection} />
          </>
        )}
      </QueryState>
    </DashboardLayout>
  );
}
