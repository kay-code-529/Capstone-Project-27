import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BadgeCheck, Gauge, IdCard } from 'lucide-react';
import AreaAccordion from '../components/marketing/AreaAccordion.jsx';
import FinalCta from '../components/marketing/FinalCta.jsx';
import Hero from '../components/marketing/Hero.jsx';
import HomeWalk from '../components/marketing/HomeWalk.jsx';
import VerificationStory from '../components/marketing/VerificationStory.jsx';
import { useCinematicMotion } from '../components/marketing/useCinematicMotion.js';
import WalkthroughPlayer from '../components/media/WalkthroughPlayer.jsx';
import PropertyCard from '../components/properties/PropertyCard.jsx';
import ActionError from '../components/ui/ActionError.jsx';
import Button from '../components/ui/Button.jsx';
import Card from '../components/ui/Card.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import ErrorState from '../components/ui/ErrorState.jsx';
import Reveal from '../components/ui/Reveal.jsx';
import Skeleton from '../components/ui/Skeleton.jsx';
import { useSaveToggle } from '../features/renter/useSavedHomes.js';
import { usePublicProperties } from '../features/properties/usePublicProperties.js';

const TRUST_CARDS = [
  {
    icon: BadgeCheck,
    title: 'Inspected properties',
    text: 'Physical on-site walkthroughs checking fixtures, running water and electricity meters against the listing before it goes live.',
  },
  {
    icon: Gauge,
    title: 'Trust score',
    text: 'Every score is calculated from the listing record, and every deduction is shown with its reason.',
  },
  {
    icon: IdCard,
    title: 'Rated landlords',
    text: 'Landlord identity and premises checked in person, with advance terms reviewed against the six-month policy.',
  },
];

function FeaturedRentals() {
  const { savedIds, toggle, error: saveError } = useSaveToggle();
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
      <ActionError error={saveError} />
      <p className="featured-section__count">{data.totalInspected} inspected listings</p>
      <div className="grid-3">
        {data.featured.map((property) => (
          <PropertyCard
            key={property.id}
            property={property}
            isSaved={savedIds.has(property.id)}
            onSave={toggle}
          />
        ))}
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

      <section className="container section--tight">
        <div className="section-heading">
          <div>
            <h2>Rent with more confidence</h2>
            <p className="section-kicker">Three layers of checks before you commit a cedi.</p>
          </div>
        </div>
        <div className="grid-3 trust-cards">
          {TRUST_CARDS.map(({ icon: Icon, title, text }, index) => (
            <Reveal key={title} delay={index * 0.05}>
              <Card className="trust-card">
                <span className="trust-card__icon"><Icon size={22} aria-hidden="true" /></span>
                <h3>{title}</h3>
                <p>{text}</p>
              </Card>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="container section--tight">
        <div className="section-heading">
          <h2>Featured Rentals</h2>
          <Link to="/browse">View all verified properties <ArrowRight size={16} aria-hidden="true" /></Link>
        </div>
        <FeaturedRentals />
      </section>

      <HomeWalk />

      <AreaAccordion />

      <VerificationStory />

      <section className="section walkthrough-teaser">
        <div className="container">
          <WalkthroughPlayer>
            <h2>See How RentSafe Works</h2>
            <p className="section-kicker">A two-minute screen recording of the app, from searching for a home to an inspected, verified listing.</p>
            <Link className="walkthrough-player__more" to="/how-verification-works">Learn more <ArrowRight size={16} aria-hidden="true" /></Link>
          </WalkthroughPlayer>
        </div>
      </section>

      <section className="safety-callout">
        <div className="container safety-callout__inner">
          <h2>Never Pay Viewing Fees to Unverified Agents</h2>
          <p>RentSafe never charges a viewing fee. If someone asks you to pay before you have seen a home, report it.</p>
        </div>
      </section>

      <FinalCta />
    </div>
  );
}
