import Card from '../ui/Card.jsx';
import { calculateTrustScore, formatRent } from '../../utils/propertyUtils.js';

function formatDate(value) {
  if (!value) return 'not yet completed';
  return new Date(`${value}T00:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

export default function TrustReport({ property }) {
  const { score, riskBand, factors } = calculateTrustScore(property);
  const bandLabel = `${riskBand.charAt(0).toUpperCase()}${riskBand.slice(1)} risk`;
  const withinPolicy = property.advanceMonths <= 6;

  const auditFactors = [
    {
      label: 'Price benchmark',
      detail: property.priceOutlier
        ? 'Rent is outside the sampled area benchmark and is flagged for review.'
        : `In line with the ${property.area} sample benchmark.`,
    },
    {
      label: 'Infrastructure audit',
      detail: property.inspectedAt
        ? `Physical inspection completed on ${formatDate(property.inspectedAt)} (meters & water operational).`
        : 'No completed on-site inspection record yet.',
    },
    {
      label: 'Unique listing',
      detail: property.duplicateFlag
        ? 'A possible duplicate is flagged for administrator review.'
        : 'No duplicate listings found across verified network.',
    },
    {
      label: 'Advance terms',
      detail: `${property.advanceMonths} months requested, ${withinPolicy ? 'within' : 'above'} the 6-month demo policy.`,
    },
  ];

  return (
    <Card as="section" className="trust-report">
      <p className="trust-report__eyebrow">RENTSAFE RELIABILITY RATING</p>
      <div className="cluster">
        <strong className="trust-report__status">{property.status === 'verified' ? 'Fully Verified' : 'Not yet published'}</strong>
        <span className="trust-report__score">Trust score {score} / 100 · {bandLabel}</span>
      </div>

      <h2>AUDIT FACTORS SHOWN WITH THIS RATING</h2>
      <ul className="trust-report__factors">
        {auditFactors.map(({ label, detail }) => (
          <li key={label}><strong>{label}:</strong> {detail}</li>
        ))}
      </ul>

      <h3>Deductions in this sample record</h3>
      {factors.length > 0 ? (
        <ul className="trust-report__deductions">
          {factors.map((factor) => (
            <li key={factor.label}>
              <strong>{factor.label} −{factor.deduction}</strong>
              <span>{factor.detail}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p>No deductions in this sample record.</p>
      )}

      <div className="trust-report__duplicate">
        <strong>{property.duplicateFlag ? 'Duplicate Listing Audit: Flagged' : 'Duplicate Listing Audit: Passed'}</strong>
        <p>
          {property.duplicateFlag
            ? 'This demo record has a duplicate listing flag. Review before committing.'
            : 'No duplicate listing flag was found in this demo record.'}
        </p>
      </div>

      <p className="trust-report__disclaimer">
        This sample rating accompanies the audit factors above; it is not a guarantee of safety. Review the inspection record and confirm current conditions before committing.
      </p>
      <p className="trust-report__note">
        Monthly rate {formatRent(property.monthlyRent)} · {property.advanceMonths} months advance requested.
      </p>
    </Card>
  );
}
