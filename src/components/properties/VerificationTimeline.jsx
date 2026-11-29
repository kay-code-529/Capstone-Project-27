import Card from '../ui/Card.jsx';
import { getVerificationSteps } from '../../utils/propertyUtils.js';

function formatDate(value) {
  if (!value) return 'Pending';
  return new Date(`${value}T00:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

export default function VerificationTimeline({ property }) {
  const steps = getVerificationSteps(property);

  return (
    <Card as="section" className="verification-timeline">
      <h2>Verification Timeline</h2>
      <ol className="timeline">
        {steps.map((step, index) => (
          <li key={step.label} className={step.done ? 'timeline__item timeline__item--done' : 'timeline__item'}>
            <span className="timeline__number" aria-hidden="true">{index + 1}</span>
            <div>
              <strong>{index + 1}. {step.label}</strong>
              <span>{formatDate(step.date)}</span>
              <p>{step.note}</p>
            </div>
          </li>
        ))}
      </ol>
      <p className="timeline__note">Dates come from this sample listing's audit record.</p>
    </Card>
  );
}
