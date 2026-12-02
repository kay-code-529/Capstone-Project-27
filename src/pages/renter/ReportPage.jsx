import { useRef, useState } from 'react';
import DashboardLayout from '../../components/layout/DashboardLayout.jsx';
import SidePanel from '../../components/layout/SidePanel.jsx';
import ActionError from '../../components/ui/ActionError.jsx';
import Button from '../../components/ui/Button.jsx';
import Field from '../../components/ui/Field.jsx';
import QueryState from '../../components/ui/QueryState.jsx';
import { useReports, useSubmitReport } from '../../features/renter/useReports.js';
import { useSavedHomes } from '../../features/renter/useSavedHomes.js';
import { useViewingRequests } from '../../features/viewingRequests/useViewingRequests.js';
import { useAuth } from '../../state/AuthProvider.jsx';

const ISSUE_TYPES = [
  'Property does not match the listing',
  'Duplicate listing',
  'Suspicious payment request',
  'Identity concern',
  'Other',
];

export default function ReportPage() {
  const { session } = useAuth();
  const saved = useSavedHomes();
  const requests = useViewingRequests();
  const reports = useReports();
  const submitReport = useSubmitReport();
  const uploaded = useRef(null);
  const [form, setForm] = useState({
    propertyId: '',
    issueType: ISSUE_TYPES[0],
    description: '',
    contactEmail: null,
  });
  const [file, setFile] = useState(null);
  const set = (key, value) => setForm((current) => ({ ...current, [key]: value }));
  const contactEmail = form.contactEmail ?? session.email;

  // Only listings this renter has saved or asked to view can be named here.
  const related = new Map();
  for (const home of saved.data?.data ?? []) related.set(home.id, home.title);
  for (const { property } of requests.data?.data ?? []) {
    if (property) related.set(property.id, property.title);
  }

  const submit = (event) => {
    event.preventDefault();
    submitReport.mutate({
      issueType: form.issueType,
      description: form.description.trim(),
      ...(contactEmail ? { contactEmail } : {}),
      ...(form.propertyId ? { propertyId: form.propertyId } : {}),
      file,
      uploaded,
    });
  };

  return (
    <DashboardLayout
      role="renter"
      eyebrow="Renter / Reports"
      title="Report a problem"
      lead="Tell the team what happened. For emergencies, contact local emergency services."
      aside={<SidePanel title="What happens next" lines={['An administrator reviews your report and updates its status here.', 'Submitting a report does not issue a refund or reverse a payment.']} />}
    >
      {submitReport.isSuccess ? (
        <div className="card stack" role="status">
          <strong>Your report has been saved for review.</strong>
          <p>Case {submitReport.data.report.caseRef} · Status: awaiting review</p>
          <p>Submitting a report does not automatically issue a refund or reverse a payment.</p>
        </div>
      ) : (
        <form className="card stack" onSubmit={submit}>
          <Field label="Related listing or reference" htmlFor="report-ref">
            <select id="report-ref" value={form.propertyId} onChange={(e) => set('propertyId', e.target.value)}>
              <option value="">Not about a specific listing</option>
              {[...related].map(([id, title]) => <option key={id} value={id}>{title}</option>)}
            </select>
          </Field>
          <Field label="Issue type" htmlFor="report-issue">
            <select id="report-issue" value={form.issueType} onChange={(e) => set('issueType', e.target.value)}>
              {ISSUE_TYPES.map((type) => <option key={type} value={type}>{type}</option>)}
            </select>
          </Field>
          <Field label="What happened?" htmlFor="report-detail" hint="Include dates and facts. Do not share passwords or full ID numbers.">
            <textarea
              id="report-detail"
              value={form.description}
              maxLength={2000}
              onChange={(e) => set('description', e.target.value)}
              required
            />
          </Field>
          <Field label="Evidence" htmlFor="report-evidence" hint="JPG, PNG or PDF • Up to 10 MB each.">
            <input
              id="report-evidence"
              type="file"
              accept=".jpg,.jpeg,.png,.pdf"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            />
          </Field>
          {file && <p className="form-note">{file.name} • 1 attachment</p>}
          <Field label="Contact email" htmlFor="report-email" hint="Updates about your report will be sent here.">
            <input
              id="report-email"
              type="email"
              value={contactEmail}
              onChange={(e) => set('contactEmail', e.target.value)}
              required
            />
          </Field>
          <ActionError error={submitReport.error} />
          <Button type="submit" loading={submitReport.isPending}>Submit report</Button>
        </form>
      )}

      <section className="stack" aria-labelledby="my-cases" style={{ marginTop: '2rem' }}>
        <h2 id="my-cases">My cases</h2>
        <QueryState query={reports} label="reports">
          {({ data }) => (data.length > 0 ? (
            <ul className="stack plain-list">
              {data.map((report) => (
                <li key={report.id} className="card">
                  <strong>{report.caseRef}</strong>
                  <p>{report.issueType} · Status: {report.status.replaceAll('_', ' ')}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p>You have not reported a problem.</p>
          ))}
        </QueryState>
      </section>
    </DashboardLayout>
  );
}
