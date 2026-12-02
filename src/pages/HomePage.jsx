import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BadgeCheck, ClipboardCheck, ShieldCheck } from 'lucide-react';
import FinalCta from '../components/marketing/FinalCta.jsx';
import Hero from '../components/marketing/Hero.jsx';
import VerificationStory from '../components/marketing/VerificationStory.jsx';
import { useCinematicMotion } from '../components/marketing/useCinematicMotion.js';
import WalkthroughPlayer from '../components/media/WalkthroughPlayer.jsx';
import PropertyCard from '../components/properties/PropertyCard.jsx';
import Button from '../components/ui/Button.jsx';
import Card from '../components/ui/Card.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import ErrorState from '../components/ui/ErrorState.jsx';
import Reveal from '../components/ui/Reveal.jsx';
import Skeleton from '../components/ui/Skeleton.jsx';
import { usePublicProperties } from '../features/properties/usePublicProperties.js';
import { useAppData } from '../state/AppDataProvider.jsx';
import A from '../state/actions.js';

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

function FeaturedRentals() {
  const { state, dispatch } = useAppData();
  const { data, isPending, isError, refetch } = usePublicProperties();

  if (isPending) return <Skeleton lines={6} label="Loading featured rentals" />;
  if (isError) {
    return (
      <ErrorState
        title="Featured rentals could not be loaded"
        body="Check your connection and try again."
        retry={<Button variant="secondary" onClick={() => refetch()}>Try again</Button>}
      />
    );
  }
  if (data.featured.length === 0) return <EmptyState title="No homes match yet" />;

  return (
    <>
      <p className="featured-section__count">{data.totalInspected} inspected sample listings</p>
      <div className="grid-3">
        {data.featured.map((property) => {
          // Property detail and saved homes still use demo references until
          // Tasks 10 and 11 move them to API ids.
          const id = property.reference ?? property.id;
          const isSaved = state.savedPropertyIds.includes(id);
          return (
            <PropertyCard
              key={property.id}
              property={{ ...property, id }}
              isSaved={isSaved}
              onSave={() => dispatch({ type: isSaved ? A['PROPERTY/UNSAVE'] : A['PROPERTY/SAVE'], id })}
            />
          );
        })}
      </div>
    </>
  );
}

export default function HomePage() {
  const pageRef = useRef(null);
  useCinematicMotion(pageRef);

  return (
    <div ref={pageRef}>
      <Hero />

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

      <section className="section walkthrough-teaser">
        <div className="container stack">
          <div className="section-heading">
            <div>
              <h2>See How RentSafe Works</h2>
              <p>A guided demonstration of the verified rental journey. No rendered walkthrough video has been supplied; the player is a labelled storyboard.</p>
            </div>
            <Link to="/how-verification-works" className="btn btn--primary btn--md">Learn more <ArrowRight size={16} aria-hidden="true" /></Link>
          </div>
          <WalkthroughPlayer />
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
          <FeaturedRentals />
        </div>
      </section>

      <VerificationStory />

      <section className="safety-callout">
        <div className="container safety-callout__inner">
          <h2>Never Pay Viewing Fees to Unverified Agents</h2>
          <p>RentSafe confirms listing legitimacy, checks host identity, and ensures what you see online matches the ground reality in Ghana.</p>
        </div>
      </section>

      <FinalCta />
    </div>
  );
}
