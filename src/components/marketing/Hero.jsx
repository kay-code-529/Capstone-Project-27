import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Banknote, Building2, MapPin, Search, ShieldCheck } from 'lucide-react';
import Badge from '../ui/Badge.jsx';
import Button from '../ui/Button.jsx';
import TrustStrip from './TrustStrip.jsx';
import { creditFor } from '../../data/photoCredits.js';

const HERO_PHOTO = '/assets/photos/dzorwulu-house-wall.jpg';

const LOCATIONS = ['East Legon, Accra', 'Madina, Accra', 'Cantonments, Accra', 'Spintex, Accra', 'Ayeduase, Kumasi'];
const TYPES = ['Apartment / Flat', 'Self-Contained House', 'Studio / Chamber & Hall'];
const BUDGETS = [
  ['2500', 'Up to GH₵ 2,500 / mo'],
  ['4000', 'Up to GH₵ 4,000 / mo'],
  ['6000', 'Up to GH₵ 6,000 / mo'],
];

function SearchField({ icon: Icon, label, id, children }) {
  return (
    <div className="hero-search__field">
      <label htmlFor={id}>{label}</label>
      <div>
        <Icon size={16} aria-hidden="true" />
        {children}
      </div>
    </div>
  );
}

export default function Hero() {
  const navigate = useNavigate();
  const [filters, setFilters] = useState({ location: LOCATIONS[0], type: TYPES[0], budget: '4000' });
  const set = (key) => (event) => setFilters({ ...filters, [key]: event.target.value });

  const submitSearch = (event) => {
    event.preventDefault();
    const params = new URLSearchParams({
      area: filters.location.split(',')[0],
      type: filters.type,
      maxPrice: filters.budget,
    });
    navigate(`/browse?${params.toString()}`);
  };

  return (
    <section className="hero hero--photo">
      <img className="hero__photo" src={HERO_PHOTO} alt="" fetchPriority="high" decoding="async" />
      <div className="hero__shade" aria-hidden="true" />
      <div className="container hero__inner">
        <Badge tone="blue" className="hero__badge"><ShieldCheck size={14} aria-hidden="true" /> ONLY VERIFIED LISTINGS ARE PUBLISHED</Badge>
        <h1>Find Verified Rentals You Can Trust</h1>
        <p className="hero__subhead">Every home physically inspected, landlord identity checked, and advance terms reviewed before listing.</p>

        <form className="hero-search" onSubmit={submitSearch}>
          <SearchField icon={MapPin} label="Location" id="home-location">
            <select id="home-location" value={filters.location} onChange={set('location')}>
              {LOCATIONS.map((location) => <option key={location}>{location}</option>)}
            </select>
          </SearchField>
          <SearchField icon={Building2} label="Property Type" id="home-type">
            <select id="home-type" value={filters.type} onChange={set('type')}>
              {TYPES.map((type) => <option key={type}>{type}</option>)}
            </select>
          </SearchField>
          <SearchField icon={Banknote} label="Monthly Budget" id="home-budget">
            <select id="home-budget" value={filters.budget} onChange={set('budget')}>
              {BUDGETS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </SearchField>
          <Button type="submit"><Search size={16} aria-hidden="true" /> Search</Button>
        </form>
        <TrustStrip />
      </div>
      <p className="hero__credit">Photo: {creditFor(HERO_PHOTO)?.author}, Dzorwulu, Accra ({creditFor(HERO_PHOTO)?.license}). <Link to="/photo-credits">Credits</Link></p>
    </section>
  );
}
