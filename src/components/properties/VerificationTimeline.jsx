import { BadgeCheck, Check } from 'lucide-react';
import Badge from '../ui/Badge.jsx';
import Card from '../ui/Card.jsx';
import { getVerificationSteps } from '../../utils/propertyUtils.js';

function formatDate(value) {
  if (!value) return 'Pending';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Pending';
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

export default function VerificationTimeline({ property }) {
  const steps = getVerificationSteps(property);
  const last = steps.length - 1;

  return (
    <Card as="section" className="verification-timeline">
      <div className="card-heading">
        <h2>Verification Timeline</h2>
        {property.status === 'verified' && <Badge tone="green"><BadgeCheck size={14} aria-hidden="true" /> Fully Verified</Badge>}
      </div>
      <ol className="timeline">
        {steps.map((step, index) => (
          <li key={step.label} className={step.done ? 'timeline__item timeline__item--done' : 'timeline__item'}>
            <span className="timeline__number" aria-hidden="true">
              {!step.done && index + 1}
              {step.done && (index === last ? <BadgeCheck size={16} /> : <Check size={16} />)}
            </span>
            <div>
              <strong>{index + 1}. {step.label}</strong>
              <span>{formatDate(step.date)}</span>
              <p>{step.note}</p>
            </div>
          </li>
        ))}
      </ol>
      <p className="info-strip">
        {property.isSample
          ? 'Dates come from this sample listing’s record.'
          : 'Dates come from this listing’s inspection and review record.'}
      </p>
    </Card>
  );
}
