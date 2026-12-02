import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Badge from '../ui/Badge.jsx';
import Button from '../ui/Button.jsx';
import Field from '../ui/Field.jsx';
import TrustStrip from './TrustStrip.jsx';

const SAMPLE_RECORD = [
  ['1. Submitted', '3 Nov 2026', 'Digital intake complete'],
  ['2. Inspected', '6 Nov 2026', 'On-site field audit conducted'],
  ['3. Verified', '9 Nov 2026', 'Compliance checked'],
];

export default function Hero() {
  const navigate = useNavigate();
  const [filters, setFilters] = useState({ location: 'East Legon, Accra', type: 'Apartment', budget: '4000' });

  const submitSearch = (event) => {
    event.preventDefault();
    const params = new URLSearchParams();
    if (filters.location) params.set('area', filters.location.split(',')[0]);
    if (filters.type) params.set('type', filters.type);
    if (filters.budget) params.set('maxPrice', filters.budget);
    navigate(`/browse?${params.toString()}`);
  };

  return (
    <section className="hero">
      <div className="container hero__inner">
        <div className="hero__copy">
          <Badge tone="blue">SAMPLE LISTINGS PLATFORM DEMO</Badge>
          <h1>Find Verified Rentals You Can Trust</h1>
          <p className="hero__subhead">Every home physically inspected, landlord identity checked, and demo advance policy reviewed before listing.</p>
          <TrustStrip />
        </div>

        <aside className="hero__record" aria-label="Sample verification record" data-hero-layer>
          <p className="hero__record-label">Sample listing</p>
          <p className="hero__record-title">Verification Timeline</p>
          <ol>
            {SAMPLE_RECORD.map(([step, date, note]) => (
              <li key={step}>
                <strong>{step}</strong>
                <span>{date}</span>
                <span>{note}</span>
              </li>
            ))}
          </ol>
        </aside>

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
      </div>
    </section>
  );
}
