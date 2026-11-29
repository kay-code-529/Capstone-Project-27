import { useState } from 'react';
import DashboardLayout from '../../components/layout/DashboardLayout.jsx';
import Button from '../../components/ui/Button.jsx';
import Field from '../../components/ui/Field.jsx';
import { useAppData } from '../../state/AppDataProvider.jsx';
import A from '../../state/actions.js';

const ISSUE_TYPES = [
  'Property does not match the listing',
  'Duplicate listing',
  'Suspicious payment request',
  'Identity concern',
  'Other',
];

export default function ReportPage() {
  const { dispatch } = useAppData();
  const [submitted, setSubmitted] = useState(false);
  const [form, setForm] = useState({
    propertyId: '#RS-2894',
    issueType: ISSUE_TYPES[0],
    detail: '',
    evidenceName: '',
    contactEmail: '',
  });

  const set = (key, value) => setForm((current) => ({ ...current, [key]: value }));

  const submit = (event) => {
    event.preventDefault();
    dispatch({
      type: A['REPORT/SUBMIT'],
      propertyId: form.propertyId,
      issueType: form.issueType,
      detail: form.detail,
      evidenceName: form.evidenceName,
      contactEmail: form.contactEmail,
    });
    setSubmitted(true);
  };

  return (
    <DashboardLayout role="renter" title="Report a problem">
      <p>Tell the team what happened. For emergencies, contact local emergency services.</p>

      {submitted ? (
        <div className="card stack" role="status">
          <strong>Your report has been saved for review.</strong>
          <p>Status: awaiting review</p>
          <p>Submitting a report does not automatically issue a refund or reverse a payment.</p>
        </div>
      ) : (
        <form className="card stack" onSubmit={submit}>
          <Field label="Related listing or reference" htmlFor="report-ref"><input id="report-ref" value={form.propertyId} onChange={(e) => set('propertyId', e.target.value)} /></Field>
          <Field label="Issue type" htmlFor="report-issue">
            <select id="report-issue" value={form.issueType} onChange={(e) => set('issueType', e.target.value)}>
              {ISSUE_TYPES.map((type) => <option key={type} value={type}>{type}</option>)}
            </select>
          </Field>
          <Field label="What happened?" htmlFor="report-detail" hint="Include dates and facts. Do not share passwords or full ID numbers.">
            <textarea id="report-detail" value={form.detail} onChange={(e) => set('detail', e.target.value)} required />
          </Field>
          <Field label="Evidence" htmlFor="report-evidence" hint="JPG, PNG or PDF • Up to 10 MB each.">
            <input id="report-evidence" type="file" onChange={(e) => set('evidenceName', e.target.files?.[0]?.name || '')} />
          </Field>
          {form.evidenceName && <p className="form-note">{form.evidenceName} • 1 attachment</p>}
          <Field label="Contact email" htmlFor="report-email" hint="Updates about your report will be sent here.">
            <input id="report-email" type="email" value={form.contactEmail} onChange={(e) => set('contactEmail', e.target.value)} required />
          </Field>
          <p className="form-note">The support team reviews your evidence and contact the relevant parties.</p>
          <Button type="submit">Submit report</Button>
        </form>
      )}
    </DashboardLayout>
  );
}
