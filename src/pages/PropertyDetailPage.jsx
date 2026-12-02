import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Clock, Heart, MapPin, ShieldCheck, Star } from 'lucide-react';
import ActionError from '../components/ui/ActionError.jsx';
import Badge from '../components/ui/Badge.jsx';
import Button from '../components/ui/Button.jsx';
import Card from '../components/ui/Card.jsx';
import ErrorState from '../components/ui/ErrorState.jsx';
import Skeleton from '../components/ui/Skeleton.jsx';
import StatusPill from '../components/ui/StatusPill.jsx';
import PropertyGallery from '../components/properties/PropertyGallery.jsx';
import TrustReport from '../components/properties/TrustReport.jsx';
import VerificationTimeline from '../components/properties/VerificationTimeline.jsx';
import ViewingRequestModal from '../components/properties/ViewingRequestModal.jsx';
import PropertyVideoTour from '../components/media/PropertyVideoTour.jsx';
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

export default function PropertyDetailPage() {
  const { id } = useParams();
  const { data: property, isLoading, isError, error, notFound, refetch } = usePropertyDetail(id);
  const { savedIds, toggle, error: saveError } = useSaveToggle();
  const [modalOpen, setModalOpen] = useState(false);

  if (!id || notFound) {
    return (
      <div className="container section stack">
        <h1>Listing not found</h1>
        <p>This listing is not available in the RentSafe demonstration dataset.</p>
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
  const demoNotes = [];
  if (String(property.description || '').toLowerCase().includes('shared meter')) {
    demoNotes.push('Shared meter noted in demo record — confirm meter details during inspection.');
  }

  return (
    <div className="container detail-page section stack">
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <Link to="/browse"><ArrowLeft size={15} aria-hidden="true" /> Back to listings</Link>
        <span aria-hidden="true">/</span>
        <Link to="/">Home</Link>
        <span aria-hidden="true">&gt;</span>
        <Link to="/browse">Browse Listings</Link>
        <span aria-hidden="true">&gt;</span>
        <span>{property.area}</span>
        <span aria-hidden="true">&gt;</span>
        <span aria-current="page">{property.title}</span>
      </nav>

      <header className="detail-header">
        <div className="cluster">
          <Badge tone="blue">Sample listing</Badge>
          {property.inspectedAt && <Badge tone="green"><ShieldCheck size={14} aria-hidden="true" /> Inspected by RentSafe</Badge>}
          <StatusPill status={property.status} />
        </div>
        <h1>{property.title}</h1>
        <p className="detail-header__location">
          <MapPin size={16} aria-hidden="true" /> {property.addressLabel}, {property.city}, {property.region}
        </p>
        <p className="detail-header__advance">
          {property.advanceMonths} months advance requested ({formatRent(total)} total)
        </p>
        <p className={withinPolicy ? 'detail-header__policy' : 'detail-header__policy detail-header__policy--warn'}>
          {withinPolicy ? 'Within the 6-month demo advance policy.' : 'Above the 6-month demo policy — flagged for review.'}
        </p>
      </header>

      <div className="detail-layout">
        <div className="detail-main stack">
          <PropertyGallery property={property} />
          <PropertyVideoTour property={property} />
          <TrustReport property={property} />
          <VerificationTimeline property={property} />
          <AreaMap area={property.area} />

          <Card as="section" className="detail-section">
            <h2>About This Premise</h2>
            <p>{property.description}</p>
            <ul className="detail-facts">
              <li><strong>{property.bedrooms} Bedrooms</strong></li>
              <li><strong>{property.bathrooms} Bathrooms</strong></li>
              <li>Utilities/meters: confirm on inspection</li>
              <li>Security features: sample details — confirm on inspection</li>
              {demoNotes.map((note) => <li key={note}>{note}</li>)}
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
              <p>No audited amenities have been recorded for this sample listing yet.</p>
            )}
          </Card>

          <Card as="section" className="detail-section landlord-panel">
            <h2>Landlord</h2>
            <strong className="landlord-panel__name">{landlord.name}</strong>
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
              <ul>
                {feedback.map((item, index) => (
                  <li key={`${item.author}-${index}`}>
                    <blockquote>“{item.quote}”</blockquote>
                    <span>— {item.author}, tenant</span>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>

        <aside className="detail-sidebar" aria-label="Rental actions">
          <Card className="detail-cta">
            <strong className="detail-cta__rent">{formatRent(property.monthlyRent)} <small>/ mo</small></strong>
            <span className="detail-cta__term">{property.advanceMonths} months advance</span>
            <span className="detail-cta__total">{formatRent(total)} total</span>
            <Button onClick={() => setModalOpen(true)}>Request viewing</Button>
            <p className="form-note">Use “Request viewing” to send a message to the landlord in this demo.</p>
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
            <p className="detail-cta__disclaimer">Prototype demonstration. No real bookings or financial transactions.</p>
          </Card>

          <Card className="detail-check">
            <h2>RentSafe Inspection Check</h2>
            <p>{property.inspectedAt ? 'Listing inspected on-site. Review advance terms before paying.' : 'Inspection not yet complete. Review the audit factors before paying.'}</p>
            <p>Physical viewing is accompanied by an audit record token.</p>
            <p>Always verify the dedicated power meter reading on inspection day.</p>
          </Card>
        </aside>
      </div>

      <ViewingRequestModal open={modalOpen} onClose={() => setModalOpen(false)} property={property} />
    </div>
  );
}
