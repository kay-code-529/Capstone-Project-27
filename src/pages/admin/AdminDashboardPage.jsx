import { lazy, Suspense, useState } from 'react';
import DashboardLayout from '../../components/layout/DashboardLayout.jsx';
import ActionError from '../../components/ui/ActionError.jsx';
import Button from '../../components/ui/Button.jsx';
import DataTable from '../../components/ui/DataTable.jsx';
import Field from '../../components/ui/Field.jsx';
import QueryState from '../../components/ui/QueryState.jsx';
import Skeleton from '../../components/ui/Skeleton.jsx';
import {
  useOverview,
  useReject,
  useReportStatus,
  useResolveDuplicate,
  useResolveHighRisk,
  useVerify,
} from '../../features/admin/useAdmin.js';
import { useReports } from '../../features/renter/useReports.js';
import { formatRent } from '../../utils/propertyUtils.js';

const CountChart = lazy(() => import('../../components/admin/CountChart.jsx'));

const COLUMNS = [{ key: 'label', label: 'Group' }, { key: 'count', label: 'Listings' }];
const REPORT_STATUSES = ['awaiting_review', 'in_review', 'resolved', 'dismissed'];

function sentence(value) {
  const text = value.replaceAll('_', ' ');
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function CountPanel({ title, counts }) {
  const rows = Object.entries(counts).map(([key, count]) => ({ id: key, label: sentence(key), count }));
  return (
    <section className="card stack">
      <h2>{title}</h2>
      {rows.length > 0 && (
        <Suspense fallback={<Skeleton label={`Loading ${title} chart`} />}>
          <CountChart rows={rows} />
        </Suspense>
      )}
      <DataTable caption={title} columns={COLUMNS} rows={rows} emptyMessage="No listings yet." />
    </section>
  );
}

/** Decisions that must be recorded with a reason. */
function ReasonActions({ id, label, actions, mutation }) {
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');

  const run = (action) => {
    if (!reason.trim()) {
      setError('Record a reason for any moderation decision.');
      return;
    }
    setError('');
    mutation.mutate(action.build(reason.trim()));
  };

  return (
    <div className="stack">
      <Field label={label} htmlFor={`reason-${id}`} error={error}>
        <input id={`reason-${id}`} value={reason} onChange={(e) => setReason(e.target.value)} />
      </Field>
      <ActionError error={mutation.error} />
      <div className="cluster">
        {actions.map((action) => (
          <Button key={action.label} variant={action.variant ?? 'secondary'} disabled={mutation.isPending} onClick={() => run(action)}>
            {action.label}
          </Button>
        ))}
      </div>
    </div>
  );
}

function PendingItem({ property }) {
  const verify = useVerify();
  const reject = useReject();
  const blocked = property.advanceMonths > 6 || property.duplicateFlag;
  return (
    <article className="stack">
      <strong>{property.reference} • {property.title}</strong>
      <p>Inspection complete. Final admin decision required.</p>
      {blocked && (
        <p className="field__error" role="status">Cannot verify while advance exceeds 6 months or a duplicate flag is present.</p>
      )}
      <ActionError error={verify.error} />
      <div className="cluster">
        <Button loading={verify.isPending} disabled={blocked || reject.isPending} onClick={() => verify.mutate(property.id)}>Verify listing</Button>
      </div>
      <ReasonActions
        id={`reject-${property.id}`}
        label={`Reason for ${property.title}`}
        mutation={reject}
        actions={[{ label: 'Reject listing', variant: 'danger', build: (reason) => ({ id: property.id, reason }) }]}
      />
    </article>
  );
}

function DuplicateItem({ duplicate }) {
  const resolve = useResolveDuplicate();
  const { property, matchedProperty } = duplicate;
  const build = (decision) => (reason) => ({ id: duplicate.id, decision, reason });
  return (
    <article className="stack">
      <strong>{property?.reference} • {property?.title}</strong>
      {matchedProperty && (
        <div className="compare">
          {[['Flagged', property], ['Matched', matchedProperty]].map(([label, item]) => (
            <div key={label}>
              <span className="eyebrow">{label}</span>
              <p><strong>{item?.reference}</strong></p>
              <p>{[item?.title, item?.area].filter(Boolean).join(', ')}</p>
              {item?.monthlyRent && <p>{formatRent(item.monthlyRent)} / month</p>}
            </div>
          ))}
        </div>
      )}
      <p>{duplicate.reason}</p>
      <ReasonActions
        id={`duplicate-${duplicate.id}`}
        label={`Reason for ${property?.reference ?? 'this duplicate'}`}
        mutation={resolve}
        actions={[
          { label: 'Keep both', build: build('KEEP_BOTH') },
          { label: 'Remove one', variant: 'danger', build: build('REMOVE_ONE') },
        ]}
      />
    </article>
  );
}

function HighRiskItem({ entry: { property, trust } }) {
  const resolve = useResolveHighRisk();
  return (
    <article className="card stack">
      <div className="risk-row">
        <span className={`risk-score risk-score--${trust.band.toLowerCase()}`}>{trust.score}<small>/ 100</small></span>
        <div>
          <strong>{property.reference} • {property.title}</strong>
          <p>{property.area} • {formatRent(property.monthlyRent)} / month</p>
          <p>{trust.band} risk</p>
        </div>
      </div>
      <ul>{trust.factors.map((factor) => <li key={factor.label}>−{factor.deduction} {factor.label}: {factor.detail}</li>)}</ul>
      <ReasonActions
        id={`risk-${property.id}`}
        label={`Reason for ${property.title}`}
        mutation={resolve}
        actions={[{ label: 'Mark reviewed', build: (reason) => ({ id: property.id, reason }) }]}
      />
    </article>
  );
}

function Reports() {
  const reports = useReports();
  const update = useReportStatus();
  return (
    <section className="card stack" aria-labelledby="renter-reports">
      <h2 id="renter-reports">Reports</h2>
      <ActionError error={update.error} />
      <QueryState query={reports} label="reports">
        {({ data }) => (data.length > 0 ? data.map((report) => (
          <article key={report.id} className="stack">
            <strong>{report.caseRef} • {report.issueType}</strong>
            <p>{report.description}</p>
            <Field label={`Status for ${report.caseRef}`} htmlFor={`report-status-${report.id}`}>
              <select
                id={`report-status-${report.id}`}
                value={report.status}
                disabled={update.isPending}
                onChange={(e) => update.mutate({ id: report.id, status: e.target.value })}
              >
                {REPORT_STATUSES.map((status) => <option key={status} value={status}>{sentence(status)}</option>)}
              </select>
            </Field>
          </article>
        )) : <p>No reports have been submitted.</p>)}
      </QueryState>
    </section>
  );
}

function Overview({ overview }) {
  const { counts, byStatus, byRisk, pendingVerification, openDuplicates, highRisk } = overview;
  const verified = byStatus.verified ?? 0;
  const tiles = [
    [counts.properties, 'total listings'],
    [verified, `verified (${counts.properties ? Math.round((verified / counts.properties) * 100) : 0}%)`],
    [counts.openDuplicates, 'open duplicate flags'],
    [counts.highRisk, 'medium or high-risk listings'],
    [counts.openReports, 'open reports'],
    [counts.viewingRequests, 'viewing requests'],
  ];

  return (
    <div className="stack">
      <section className="card stack" aria-labelledby="portfolio-overview">
        <h2 id="portfolio-overview">Portfolio overview</h2>
        <div className="stat-grid">
          {tiles.map(([value, label]) => <div key={label} className="stat-tile"><strong>{value}</strong><p>{label}</p></div>)}
        </div>
      </section>

      <div className="grid-2">
        <CountPanel title="Listings by status" counts={byStatus} />
        <CountPanel title="Listings by risk" counts={byRisk} />
      </div>

      <section className="card stack" aria-labelledby="pending-verification">
        <h2 id="pending-verification">Pending admin verification</h2>
        {pendingVerification.length === 0
          ? <p>No listings awaiting final verification.</p>
          : pendingVerification.map((property) => <PendingItem key={property.id} property={property} />)}
      </section>

      <section className="card stack" aria-labelledby="flagged-duplicates">
        <h2 id="flagged-duplicates">Flagged duplicates</h2>
        <p className="form-note">Do not remove a listing solely on an automated match.</p>
        {openDuplicates.length === 0
          ? <p>No duplicate pairs pending.</p>
          : openDuplicates.map((duplicate) => <DuplicateItem key={duplicate.id} duplicate={duplicate} />)}
      </section>

      <section className="card stack" aria-labelledby="high-risk-listings">
        <h2 id="high-risk-listings">Medium and high-risk listings</h2>
        {highRisk.length === 0
          ? <p>No listings need a risk review.</p>
          : highRisk.map((entry) => <HighRiskItem key={entry.property.id} entry={entry} />)}
      </section>
    </div>
  );
}

export default function AdminDashboardPage() {
  const overview = useOverview();

  return (
    <DashboardLayout
      role="admin"
      eyebrow="Admin / Operations"
      title="Inspection & Trust Operations"
      lead="Final verification, duplicate and risk decisions, and renter reports."
      wide
    >
      <div className="stack">
        <QueryState query={overview} label="the overview">
          {(data) => <Overview overview={data} />}
        </QueryState>
        <Reports />
      </div>
    </DashboardLayout>
  );
}
