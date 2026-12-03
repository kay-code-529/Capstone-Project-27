import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import DashboardLayout from '../../components/layout/DashboardLayout.jsx';
import SidePanel from '../../components/layout/SidePanel.jsx';
import ActionError from '../../components/ui/ActionError.jsx';
import Button from '../../components/ui/Button.jsx';
import QueryState from '../../components/ui/QueryState.jsx';
import { useCompleteInspection, useInspection, useRequestChanges } from '../../features/inspector/useInspections.js';

import { INSPECTION_CHECKS } from '../../../shared/inspection.js';
import { ADVANCE_LIMIT_MONTHS } from '../../../shared/policy.js';

const EVIDENCE_TYPES = '.png,.jpg,.jpeg,.webp,.pdf';
const MAX_EVIDENCE = 10;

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
  const [items, setItems] = useState(() => Object.fromEntries(INSPECTION_CHECKS.map(({ label }) => [label, false])));
  const [idSeen, setIdSeen] = useState(false);
  const [files, setFiles] = useState([]);
  const [notes, setNotes] = useState('');
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const checkedCount = Object.values(items).filter(Boolean).length;

  const approve = () => {
    changes.reset();
    if (checkedCount < INSPECTION_CHECKS.length || !idSeen || !notes.trim()) {
      setError("All five checks, the landlord ID confirmation and inspection notes are required before approval.");
      return;
    }
    setError('');
    complete.mutate({ items, notes: notes.trim(), landlordIdSeen: true, files });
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
        <p>All five checks passed; notes{files.length ? ` and ${files.length} evidence file${files.length > 1 ? 's' : ''}` : ''} saved.</p>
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

  const overAdvance = Number(property?.advanceMonths) > ADVANCE_LIMIT_MONTHS;
  const addFiles = (list) => {
    const next = [...files, ...Array.from(list ?? [])].slice(0, MAX_EVIDENCE);
    setFiles(next);
  };

  return (
    <div className="stack">
      <p aria-live="polite">{checkedCount} of {INSPECTION_CHECKS.length} on-site checks done</p>
      <dl className="card definition">
        <dt>Advance requested</dt><dd>{property?.advanceMonths} months{overAdvance ? ` (above the ${ADVANCE_LIMIT_MONTHS}-month policy: this blocks approval)` : ''}</dd>
        <dt>Duplicate flag</dt><dd>{property?.duplicateFlag ? 'Open (this blocks approval until an admin resolves it)' : 'None'}</dd>
      </dl>
      <section className="card stack" aria-labelledby="checklist-title">
        <h2 id="checklist-title">On-site checklist</h2>
        {INSPECTION_CHECKS.map(({ label, hint }) => (
          <label key={label} className="checkbox">
            <input type="checkbox" checked={items[label]} onChange={(e) => setItems({ ...items, [label]: e.target.checked })} />
            <span><strong>{label}</strong><br /><span className="form-note">{hint}</span></span>
          </label>
        ))}
      </section>

      <section className="card stack" aria-labelledby="identity-title">
        <h2 id="identity-title">Landlord identity</h2>
        <label className="checkbox">
          <input type="checkbox" checked={idSeen} onChange={(e) => setIdSeen(e.target.checked)} />
          <span>
            <strong>I saw the landlord&apos;s Ghana Card in person and the name matches the account</strong>
            <br />
            <span className="form-note">Do not photograph or write down the card number. RentSafe only records that it was checked.</span>
          </span>
        </label>
      </section>

      <section className="card stack" aria-labelledby="evidence-title">
        <h2 id="evidence-title">Evidence (optional)</h2>
        <p className="form-note">Photos of meters, damage or repairs, or a PDF. Up to {MAX_EVIDENCE} files, 10 MB each. Only inspectors and administrators can open them.</p>
        <input id="inspection-evidence" type="file" accept={EVIDENCE_TYPES} multiple aria-label="Add evidence files" onChange={(e) => { addFiles(e.target.files); e.target.value = ''; }} />
        {files.length > 0 && (
          <ul className="file-list">
            {files.map((file, i) => (
              <li key={`${file.name}-${i}`}>
                <span>{file.name}</span>
                <button type="button" className="link-button" onClick={() => setFiles(files.filter((_, j) => j !== i))}>Remove</button>
              </li>
            ))}
          </ul>
        )}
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
    return (
      <Outcome title="Inspection approved">
        <p>{inspection.notes}</p>
        {inspection.evidence?.length > 0 && (
          <ul className="file-list">
            {inspection.evidence.map((item) => (
              <li key={item.mediaId}><a href={item.url} target="_blank" rel="noreferrer">{item.label || 'Evidence file'}</a></li>
            ))}
          </ul>
        )}
      </Outcome>
    );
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
      aside={<SidePanel title="Before you approve" lines={['All five on-site checks, the ID confirmation and written notes are required.', 'Advance above the policy limit or an open duplicate flag blocks approval.', 'If a check fails, request changes and give the reason.', 'An administrator makes the final decision.']} />}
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
