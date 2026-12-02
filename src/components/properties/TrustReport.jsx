import { CircleAlert, CircleCheck, Copy, ShieldCheck } from 'lucide-react';
import Card from '../ui/Card.jsx';
import { calculateTrustScore } from '../../utils/propertyUtils.js';

function formatDate(value) {
  if (!value) return 'not yet completed';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'not yet completed';
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

export default function TrustReport({ property }) {
  // API detail responses carry the server's recorded report; other records are
  // scored locally with the same shared formula.
  const fallback = calculateTrustScore(property);
  const trust = property.trust ?? { score: fallback.score, band: fallback.riskBand, factors: fallback.factors };
  const band = String(trust.band ?? 'Low');
  const bandLabel = `${band.charAt(0).toUpperCase()}${band.slice(1).toLowerCase()} risk`;
  const factors = Array.isArray(trust.factors) ? trust.factors : [];
  const withinPolicy = property.advanceMonths <= 6;

  const auditFactors = [
    {
      label: 'Price benchmark',
      ok: !property.priceOutlier,
      detail: property.priceOutlier
        ? 'Rent is flagged as outside the area benchmark.'
        : 'Rent is not flagged as outside the area benchmark.',
    },
    {
      label: 'Infrastructure audit',
      ok: Boolean(property.inspectedAt),
      detail: property.inspectedAt
        ? `Physical inspection completed on ${formatDate(property.inspectedAt)}.`
        : 'No completed on-site inspection record yet.',
    },
    {
      label: 'Unique listing',
      ok: !property.duplicateFlag,
      detail: property.duplicateFlag
        ? 'A possible duplicate is flagged for administrator review.'
        : 'No open duplicate flag on this listing.',
    },
    {
      label: 'Advance terms',
      ok: withinPolicy,
      detail: `${property.advanceMonths} months requested, ${withinPolicy ? 'within' : 'above'} the 6-month advance policy.`,
    },
  ];

  return (
    <Card as="section" className="trust-report">
      <div className={`trust-report__banner trust-report__banner--${band.toLowerCase()}`}>
        <ShieldCheck size={28} aria-hidden="true" />
        <div>
          <p className="trust-report__eyebrow">RENTSAFE RELIABILITY RATING</p>
          <strong className="trust-report__score">Trust score {trust.score} / 100 · {bandLabel}</strong>
        </div>
        <span className="trust-report__status">{property.status === 'verified' ? 'Fully Verified' : 'Not yet published'}</span>
      </div>

      <h2>Audit factors shown with this rating</h2>
      <ul className="trust-report__factors">
        {auditFactors.map(({ label, ok, detail }) => {
          const Icon = ok ? CircleCheck : CircleAlert;
          return (
            <li key={label} className={ok ? 'is-ok' : 'is-flagged'}>
              <Icon size={18} aria-hidden="true" />
              <span><strong>{label}:</strong> {detail}</span>
            </li>
          );
        })}
      </ul>

      <h3>Deductions in this record</h3>
      {factors.length > 0 ? (
        <ul className="trust-report__deductions">
          {factors.map((factor, index) => (
            <li key={`${factor.label}-${index}`}>
              <strong>{factor.label} −{factor.deduction}</strong>
              <span>{factor.detail}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p>No deductions in this record.</p>
      )}

      <div className={`trust-report__duplicate ${property.duplicateFlag ? 'trust-report__duplicate--flagged' : ''}`}>
        <Copy size={20} aria-hidden="true" />
        <div>
          <strong>{property.duplicateFlag ? 'Duplicate Listing Audit: Flagged' : 'Duplicate Listing Audit: Passed'}</strong>
          <p>
            {property.duplicateFlag
              ? 'This listing has a duplicate flag. Review before committing.'
              : 'No open duplicate flag was found for this listing.'}
          </p>
        </div>
      </div>

      <p className="trust-report__disclaimer">
        The score is not a guarantee of safety. Review the inspection record and confirm current conditions before committing.
      </p>
    </Card>
  );
}
