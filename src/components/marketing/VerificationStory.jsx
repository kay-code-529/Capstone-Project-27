import Card from '../ui/Card.jsx';

const STEPS = [
  ['Submit', 'Landlord submits property details, geo-location, room photographs, and proposed tenancy terms through our formal landlord portal for preliminary screening.'],
  ['Inspect', 'A certified RentSafe field inspector conducts an in-person on-site walkthrough verifying water flow, electrical meters, perimeter safety, and accurate room measurements.'],
  ['Verify', 'Landlord identity is checked in person, advance terms are reviewed against the 6-month advance policy, and approved listings receive a simulated trust score.'],
];

export default function VerificationStory() {
  return (
    <section className="container section" data-story>
      <div className="section-heading">
        <div>
          <h2>How verification works</h2>
          <p>Our rigorous 3-step physical validation pipeline designed to eliminate tenancy fraud and ensure complete regulatory transparency.</p>
        </div>
      </div>
      <ol className="grid-3 verification-steps">
        {STEPS.map(([title, text], index) => (
          <li key={title} data-story-beat>
            <Card>
              <span className="verification-steps__number" aria-hidden="true">{index + 1}</span>
              <h3>{title}</h3>
              <p>{text}</p>
            </Card>
          </li>
        ))}
      </ol>
    </section>
  );
}
