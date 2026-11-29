import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, BadgeCheck, ClipboardCheck, ShieldCheck } from 'lucide-react';
import WalkthroughPlayer from '../components/media/WalkthroughPlayer.jsx';
import Badge from '../components/ui/Badge.jsx';
import Button from '../components/ui/Button.jsx';
import Card from '../components/ui/Card.jsx';
import Reveal from '../components/ui/Reveal.jsx';
import Field from '../components/ui/Field.jsx';
import PropertyCard from '../components/properties/PropertyCard.jsx';
import { useAppData } from '../state/AppDataProvider.jsx';
import A from '../state/actions.js';

const FEATURED_IDS = ['RS-1001', 'RS-1002', 'RS-1003'];

const TRUST_CARDS = [
  {
    icon: ClipboardCheck,
    title: 'Inspected properties',
    text: 'Physical on-site walkthroughs verifying fixtures, running water, functioning meter connections, and structural durability before any listing goes live.',
  },
  {
    icon: BadgeCheck,
    title: 'Trust score',
    text: 'Objective data-driven scoring where higher ratings denote confirmed municipal services, verified landlord history, and fully audited legal tenancy terms.',
  },
  {
    icon: ShieldCheck,
    title: 'Rated landlords',
    text: 'Landlord identity and premises checked in person, with advance terms reviewed against the demo policy.',
  },
];

export default function HomePage() {
  const { state, dispatch } = useAppData();
  const navigate = useNavigate();
  const [filters, setFilters] = useState({ location: 'East Legon, Accra', type: 'Apartment', budget: '4000' });

  const featured = FEATURED_IDS.map((id) => state.properties.find((p) => p.id === id)).filter(Boolean);

  const submitSearch = (event) => {
    event.preventDefault();
    const params = new URLSearchParams();
    if (filters.location) params.set('area', filters.location.split(',')[0]);
    if (filters.type) params.set('type', filters.type);
    if (filters.budget) params.set('maxPrice', filters.budget);
    navigate(`/browse?${params.toString()}`);
  };

  return (
    <>
      <section className="hero">
        <div className="container hero__inner">
          <Badge tone="blue">SAMPLE LISTINGS PLATFORM DEMO</Badge>
          <h1>Find Verified Rentals You Can Trust</h1>
          <p className="hero__subhead">Every home physically inspected, landlord identity checked, and demo advance policy reviewed before listing.</p>

          <form className="hero-search" onSubmit={submitSearch}>
            <Field label="Location" htmlFor="home-location">
              <select id="home-location" value={filters.location} onChange={(e) => setFilters({ ...filters, location: e.target.value })}>
                <option>East Legon, Accra</option>
                <option>Madina, Accra</option>
                <option>Cantonments, Accra</option>
                <option>Spintex, Accra</option>
                <option>Ayeduase, Kumasi</option>
              </select>
            </Field>
            <Field label="Property Type" htmlFor="home-type">
              <select id="home-type" value={filters.type} onChange={(e) => setFilters({ ...filters, type: e.target.value })}>
                <option>Apartment</option>
                <option>Apartment / Flat</option>
                <option>Self-Contained House</option>
                <option>Studio / Chamber & Hall</option>
              </select>
            </Field>
            <Field label="Monthly Budget" htmlFor="home-budget">
              <select id="home-budget" value={filters.budget} onChange={(e) => setFilters({ ...filters, budget: e.target.value })}>
                <option value="2500">Up to GH₵ 2,500 / mo</option>
                <option value="4000">Up to GH₵ 4,000 / mo</option>
                <option value="6000">Up to GH₵ 6,000 / mo</option>
              </select>
            </Field>
            <Button type="submit" size="lg">Search</Button>
          </form>

          <ul className="hero__trust-strip">
            <li>100% In-person inspected</li>
            <li>6-month demo policy</li>
            <li>Direct identity verified landlords</li>
          </ul>
        </div>
      </section>

      <section className="container section">
        <div className="section-heading">
          <div>
            <h2>Rent with more confidence</h2>
            <p className="section-kicker">Three layers of protection before you commit a cedi.</p>
          </div>
        </div>
        <div className="grid-3">
          {TRUST_CARDS.map(({ icon: Icon, title, text }, index) => (
            <Reveal key={title} delay={index * 0.05}>
              <Card className="trust-card">
                <Icon size={28} aria-hidden="true" />
                <h3>{title}</h3>
                <p>{text}</p>
              </Card>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="safety-callout">
        <div className="container safety-callout__inner">
          <h2>Never Pay Viewing Fees to Unverified Agents</h2>
          <p>RentSafe confirms listing legitimacy, checks host identity, and ensures what you see online matches the ground reality in Ghana.</p>
        </div>
      </section>

      <section className="section featured-section">
        <div className="container">
          <div className="section-heading">
            <div>
              <h2>Featured Rentals</h2>
              <p className="section-kicker">Sample listings</p>
            </div>
            <Link to="/browse" className="btn btn--secondary btn--sm">View all verified properties</Link>
          </div>
          <div className="grid-3">
            {featured.map((property) => (
              <PropertyCard
                key={property.id}
                property={property}
                isSaved={state.savedPropertyIds.includes(property.id)}
                onSave={(id) => dispatch({ type: state.savedPropertyIds.includes(id) ? A['PROPERTY/UNSAVE'] : A['PROPERTY/SAVE'], id })}
              />
            ))}
          </div>
        </div>
      </section>

      <section className="container section">
        <div className="section-heading">
          <div>
            <h2>How verification works</h2>
            <p>Our rigorous 3-step physical validation pipeline designed to eliminate tenancy fraud and ensure complete regulatory transparency.</p>
          </div>
        </div>
        <div className="grid-3 verification-steps">
          <Card><span>1</span><h3>Submit</h3><p>Landlord submits property details, geo-location, room photographs, and proposed tenancy terms through our formal landlord portal for preliminary screening.</p></Card>
          <Card><span>2</span><h3>Inspect</h3><p>A certified RentSafe field inspector conducts an in-person on-site walkthrough verifying water flow, electrical meters, perimeter safety, and accurate room measurements.</p></Card>
          <Card><span>3</span><h3>Verify</h3><p>Landlord identity is checked in person, advance terms are reviewed against the 6-month demo policy, and approved listings receive a simulated trust score.</p></Card>
        </div>
      </section>

      <section className="section walkthrough-teaser">
        <div className="container stack">
          <div className="section-heading">
            <div>
              <h2>See How RentSafe Works</h2>
              <p>A guided demonstration of the verified rental journey. No rendered walkthrough video has been supplied; the player is a labelled demonstration.</p>
            </div>
            <Link to="/how-verification-works" className="btn btn--primary">Learn more <ArrowRight size={16} aria-hidden="true" /></Link>
          </div>
          <WalkthroughPlayer />
        </div>
      </section>
    </>
  );
}
