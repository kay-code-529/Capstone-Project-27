import { Gavel } from 'lucide-react';
import { Link } from 'react-router-dom';
import Card from '../ui/Card.jsx';

const STEPS = [
  ['Submit', 'Intake stage', 'Landlord submits property details, location, room photographs, and proposed tenancy terms through our landlord portal for preliminary screening.'],
  ['Inspect', 'Physical audit', 'A RentSafe field inspector conducts an in-person on-site walkthrough, checking the premises against the photos and confirming water and electricity.'],
  ['Verify', 'Final decision', 'Landlord identity is checked in person, advance terms are reviewed against the 6-month advance policy, and an administrator makes the final decision.'],
];

export default function VerificationStory({ headingLevel: Heading = 'h2' }) {
  return (
    <section className="verification-band" data-story>
      <div className="container section">
        <div className="section-intro">
          <Heading>How verification works</Heading>
          <p>A 3-step physical validation process that records what was checked, by whom and when.</p>
        </div>
        <ol className="grid-3 verification-steps">
          {STEPS.map(([title, stage, text], index) => (
            <li key={title} data-story-beat>
              <Card>
                <div className="verification-steps__top">
                  <span className={`verification-steps__number verification-steps__number--${index + 1}`} aria-hidden="true">{index + 1}</span>
                  <span className="verification-steps__stage">{stage}</span>
                </div>
                <h3>{title}</h3>
                <p>{text}</p>
              </Card>
            </li>
          ))}
        </ol>
        <div className="policy-banner">
          <Gavel size={22} aria-hidden="true" />
          <div>
            <strong>Advance Policy Check</strong>
            <p>RentSafe flags any request above six months of advance rent. This is a platform rule, not legal advice.</p>
          </div>
          <Link className="btn btn--secondary btn--sm" to="/how-verification-works#inspection-standards">Read inspection standards</Link>
        </div>
      </div>
    </section>
  );
}
