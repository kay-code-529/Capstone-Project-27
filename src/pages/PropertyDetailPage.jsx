import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Bath, BedDouble, Clock, Heart, House, MapPin, ShieldCheck, Star } from 'lucide-react';
import ActionError from '../components/ui/ActionError.jsx';
import Badge from '../components/ui/Badge.jsx';
import Button from '../components/ui/Button.jsx';
import Card from '../components/ui/Card.jsx';
import ErrorState from '../components/ui/ErrorState.jsx';
import Skeleton from '../components/ui/Skeleton.jsx';
import AskLandlordModal from '../components/properties/AskLandlordModal.jsx';
import PropertyGallery from '../components/properties/PropertyGallery.jsx';
import TrustReport from '../components/properties/TrustReport.jsx';
import VerificationTimeline from '../components/properties/VerificationTimeline.jsx';
import ViewingRequestModal from '../components/properties/ViewingRequestModal.jsx';
import AreaMap from '../components/media/AreaMap.jsx';
import { usePropertyDetail } from '../features/properties/usePropertyDetail.js';
import { useSaveToggle } from '../features/renter/useSavedHomes.js';
import { formatRent, getAdvanceTotal } from '../utils/propertyUtils.js';

function normaliseAmenities(value) {
  if (Array.isArray(value)) return value;
  if (typeof value !== 'string') return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function normaliseFeedback(property) {
  if (Array.isArray(property.feedback) && property.feedback.length > 0) return property.feedback;
  return (property.reviews ?? []).map((review) => ({
    author: review.authorLabel || 'Verified tenant',
    quote: review.body,
  }));
}

function initials(name) {
  return String(name || '').split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase();
}

export default function PropertyDetailPage() {
  const { id } = useParams();
  const { data: property, isLoading, isError, error, notFound, refetch } = usePropertyDetail(id);
  const { savedIds, toggle, error: saveError } = useSaveToggle();
  const [modalOpen, setModalOpen] = useState(false);
  const [askOpen, setAskOpen] = useState(false);

  if (!id || notFound) {
    return (
      <div className="container section stack">
        <h1>Listing not found</h1>
        <p>This listing does not exist or is no longer published.</p>
        <Link className="btn btn--primary" to="/browse">Back to listings</Link>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="container detail-page section stack">
        <nav className="breadcrumb" aria-label="Breadcrumb">
          <Link to="/browse"><ArrowLeft size={15} aria-hidden="true" /> Back to listings</Link>
        </nav>
        <Skeleton lines={8} label="Loading property details" />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="container section stack">
        <ErrorState
          title="Property details could not be loaded"
          body={error?.message || 'Check your connection and try again.'}
          retry={<Button variant="secondary" onClick={() => refetch()}>Try again</Button>}
        />
        <Link className="btn btn--secondary" to="/browse">Back to listings</Link>
      </div>
    );
  }

  const saved = savedIds.has(property.id);
  const total = getAdvanceTotal(property);
  const withinPolicy = property.advanceMonths <= 6;
  const landlord = property.landlord || {};
  const amenities = normaliseAmenities(property.amenities);
  const feedback = normaliseFeedback(property);
  const viewButton = (label) => <Button onClick={() => setModalOpen(true)}>{label}</Button>;

  return (
    <div className="container detail-page">
      <div className="detail-top">
        <nav className="breadcrumb" aria-label="Breadcrumb">
          <Link className="breadcrumb__back" to="/browse"><ArrowLeft size={15} aria-hidden="true" /> Back to listings</Link>
          <span aria-hidden="true">/</span>
          <Link to="/">Home</Link>
          <span aria-hidden="true">›</span>
          <Link to={`/browse?area=${encodeURIComponent(property.area)}`}>{property.area}</Link>
          <span aria-hidden="true">›</span>
          <span aria-current="page">{property.title}</span>
        </nav>
        <div className="cluster">
          {property.inspectedAt && <Badge tone="green"><ShieldCheck size={14} aria-hidden="true" /> Inspected by RentSafe</Badge>}
          {property.isSample && <Badge tone="blue">Sample listing</Badge>}
        </div>
      </div>

      <header className="detail-header">
        <h1>{property.title}</h1>
        <p className="detail-header__location">
          <MapPin size={16} aria-hidden="true" /> {[property.addressLabel, property.city, property.region].filter(Boolean).join(', ')}
        </p>
      </header>

      <div className="detail-layout">
        <div className="detail-main">
          <PropertyGallery property={property} />
          <VerificationTimeline property={property} />
          <TrustReport property={property} />

          <Card as="section" className="detail-section">
            <h2>About This Premise</h2>
            <p>{property.description}</p>
            <ul className="detail-facts">
              <li><BedDouble size={16} aria-hidden="true" /> {property.bedrooms} {property.bedrooms === 1 ? 'Bedroom' : 'Bedrooms'}</li>
              <li><Bath size={16} aria-hidden="true" /> {property.bathrooms} {property.bathrooms === 1 ? 'Bathroom' : 'Bathrooms'}</li>
              <li><House size={16} aria-hidden="true" /> {property.type}</li>
            </ul>
          </Card>

          <Card as="section" className="detail-section">
            <h2>AUDITED AMENITIES &amp; INFRASTRUCTURE</h2>
            {amenities.length > 0 ? (
              <ul className="amenity-list">
                {amenities.map((amenity, index) => (
                  <li key={`${amenity.label}-${index}`}>
                    <strong>{amenity.label}</strong>
                    <span>{amenity.detail}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p>No audited amenities have been recorded for this listing yet.</p>
            )}
          </Card>

          <Card as="section" className="detail-section landlord-panel">
            <h2>Landlord</h2>
            <div className="landlord-panel__top">
              <span className="landlord-panel__avatar" aria-hidden="true">{initials(landlord.name)}</span>
              <strong className="landlord-panel__name">{landlord.name || 'Name not recorded'}</strong>
            </div>
            <p className="cluster">
              <span>{landlord.idChecked ? 'Verified in-person · ID checked' : 'ID unverified'}</span>
              {Number(landlord.rating) > 0 && (
                <span>
                  <Star size={14} aria-hidden="true" /> {landlord.rating} ({landlord.reviewCount ?? landlord.reviews ?? 0} reviews)
                </span>
              )}
            </p>
            {landlord.memberSince && <p>Member since {landlord.memberSince}</p>}
            {landlord.responseTime && (
              <p className="cluster"><Clock size={14} aria-hidden="true" /> {landlord.responseTime}</p>
            )}
          </Card>

          {feedback.length > 0 && (
            <Card as="section" className="detail-section">
              <h2>TENANT VERIFICATION FEEDBACK</h2>
              <ul className="feedback-list">
                {feedback.map((item, index) => (
                  <li key={`${item.author}-${index}`}>
                    <blockquote>“{item.quote}”</blockquote>
                    <span>— {item.author}, tenant</span>
                  </li>
                ))}
              </ul>
            </Card>
          )}

          <AreaMap area={property.area} city={property.city} />
        </div>

        <aside className="detail-sidebar" aria-label="Rental actions">
          <Card className="detail-cta">
            <strong className="detail-cta__rent">{formatRent(property.monthlyRent)} <small>/ mo</small></strong>
            <span className={`detail-cta__term ${withinPolicy ? '' : 'detail-cta__term--over'}`}>
              {property.advanceMonths} months advance requested ({formatRent(total)} total)
            </span>
            <p className="detail-cta__policy">
              {withinPolicy ? 'Within the 6-month advance policy.' : 'Above the 6-month advance policy — flagged for review.'}
              {' '}This is a RentSafe policy, not legal advice.
            </p>
            {viewButton('Send viewing request')}
            <Button variant="secondary" onClick={() => setAskOpen(true)}>Ask landlord a question</Button>
            {toggle && (
              <button
                type="button"
                className="btn btn--ghost btn--sm"
                aria-pressed={saved}
                onClick={() => toggle(property.id)}
              >
                <Heart size={16} fill={saved ? 'currentColor' : 'none'} aria-hidden="true" />
                {saved ? 'Saved' : 'Save this home'}
              </button>
            )}
            <ActionError error={saveError} />
            <hr />
            <div className="detail-cta__check">
              <ShieldCheck size={20} aria-hidden="true" />
              <div>
                <strong>RentSafe Inspection Check</strong>
                <p>{property.inspectedAt ? 'Inspected on-site. Review the advance terms before paying anyone.' : 'Inspection not yet complete. Review the audit factors before paying anyone.'}</p>
              </div>
            </div>
            <p className="detail-cta__disclaimer">RentSafe does not take payments or hold money.</p>
          </Card>

          <Card className="detail-check">
            <h2>Renter Safety Principles</h2>
            <p>Never pay a viewing fee or send money before you have seen the home.</p>
            <p>Check the electricity and water meters yourself on the viewing day.</p>
            <p>Get the advance terms in writing before you pay the landlord.</p>
          </Card>
        </aside>
      </div>

      <div className="detail-sticky">
        <strong>{formatRent(property.monthlyRent)} <small>/ mo</small></strong>
        {viewButton('Request viewing')}
      </div>

      <AskLandlordModal open={askOpen} onClose={() => setAskOpen(false)} property={property} />
      <ViewingRequestModal open={modalOpen} onClose={() => setModalOpen(false)} property={property} />
    </div>
  );
}
