import { Link } from 'react-router-dom';
import Card from '../components/ui/Card.jsx';
import Reveal from '../components/ui/Reveal.jsx';

const OFFICIAL_MEMBERS = [
  {
    role: 'Project Manager',
    responsibility:
      'Scope, milestones, coordination, delivery tracking, stakeholder communication',
    name: 'Kwaku Adu Sarfo',
  },
  {
    role: 'Assistant Project Manager',
    responsibility: 'Supporting coordination and delivery tracking',
    name: 'Emmanuella Boadi Kwarteng',
  },
  {
    role: 'Assistant QA Engineer',
    responsibility: 'Supporting test execution and bug logging',
    name: 'Turkson Nana',
  },
  {
    role: 'Front-End Developer',
    responsibility: 'React implementation, routing, state, UI behaviour, integration',
    name: 'Ofori-Addo Roseline Adobea',
  },
  {
    role: 'Research and Documentation Lead',
    responsibility: 'Research, documentation quality, evidence and reporting',
    name: 'Innocentia Dede Addobea',
  },
  {
    role: 'Front-End Developer',
    responsibility: 'React implementation and integration',
    name: 'Kelvin Anaba Apodi',
  },
  {
    role: 'Front-End Developer',
    responsibility: 'React implementation and integration',
    name: 'Abena Kwaduaa Boakye',
  },
  {
    role: 'Quality Assurance Engineer',
    responsibility: 'Test planning, QA execution, regression checks, signoff coordination',
    name: 'Agyenim-Boateng Prince',
  },
  {
    role: 'UI/UX Designer',
    responsibility: 'Figma reference alignment, visual QA, accessibility, responsive design review',
    name: 'Fred Kofi Apprey Zanu',
  },
];

export default function AboutPage() {
  return (
    <div className="container section stack">
      <div className="stack">
        <p className="eyebrow">About RentSafe Ghana</p>
        <h1>The team behind RentSafe Ghana</h1>
        <p>
          RentSafe Ghana helps renters find homes that have been inspected in person, with a record of
          what was checked. It is built by a student team at KNUST. Listings marked “Sample listing”
          are demonstration records, not homes you can rent.
        </p>
      </div>

      <section className="stack" aria-labelledby="team-heading">
        <div className="section-heading">
          <div>
            <p className="section-kicker">Official team</p>
            <h2 id="team-heading">Nine official members</h2>
          </div>
          <p className="form-note">Roles and responsibilities are reproduced as supplied by the team.</p>
        </div>

        <Reveal className="grid-3">
          {OFFICIAL_MEMBERS.map((member) => (
            <Card key={member.name} data-testid="team-member" className="stack">
              <p className="section-kicker">{member.role}</p>
              <h3>{member.name}</h3>
              <p>{member.responsibility}</p>
            </Card>
          ))}
        </Reveal>
      </section>

      <p><Link to="/">Back to home</Link></p>
    </div>
  );
}
