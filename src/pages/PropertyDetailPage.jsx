import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Clock, Heart, MapPin, ShieldCheck, Star } from 'lucide-react';
import Badge from '../components/ui/Badge.jsx';
import Button from '../components/ui/Button.jsx';
import Card from '../components/ui/Card.jsx';
import StatusPill from '../components/ui/StatusPill.jsx';
import PropertyGallery from '../components/properties/PropertyGallery.jsx';
import TrustReport from '../components/properties/TrustReport.jsx';
import VerificationTimeline from '../components/properties/VerificationTimeline.jsx';
import ViewingRequestModal from '../components/properties/ViewingRequestModal.jsx';
import PropertyVideoTour from '../components/media/PropertyVideoTour.jsx';
import AreaMap from '../components/media/AreaMap.jsx';
import { useAppData } from '../state/AppDataProvider.jsx';
import A from '../state/actions.js';
import { formatRent, getAdvanceTotal } from '../utils/propertyUtils.js';

export default function PropertyDetailPage() {
  const { id } = useParams();
  const { state, dispatch } = useAppData();
  const [modalOpen, setModalOpen] = useState(false);
  const property = state.properties.find((item) => item.id === id);

  if (!property) {
    return (
      <div className="container section stack">
        <h1>Listing not found</h1>
        <p>This sample property is not in the demonstration dataset.</p>
        <Link className="btn btn--primary" to="/browse">Back to listings</Link>
      </div>
    );
  }

  const saved = state.savedPropertyIds.includes(property.id);
  const total = getAdvanceTotal(property);
  const withinPolicy = property.advanceMonths <= 6;
  const landlord = property.landlord || {};
  const demoNotes = [];
  if (String(property.description || '').toLowerCase().includes('shared meter')) demoNotes.push('Shared meter noted in demo record — confirm meter details during inspection.');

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
        <p className="detail-header__location"><MapPin size={16} aria-hidden="true" /> {property.addressLabel}, {property.city}, {property.region}</p>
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
            <ul className="amenity-list">
              {property.amenities.map((amenity) => (
                <li key={amenity.label}>
                  <strong>{amenity.label}</strong>
                  <span>{amenity.detail}</span>
                </li>
              ))}
            </ul>
          </Card>

          <Card as="section" className="detail-section landlord-panel">
            <h2>Landlord</h2>
            <strong className="landlord-panel__name">{landlord.name}</strong>
            <p className="cluster">
              <span>{landlord.idChecked ? 'Verified in-person · ID checked' : 'ID unverified'}</span>
              {Number(landlord.rating) > 0 && <span><Star size={14} aria-hidden="true" /> {landlord.rating} ({landlord.reviews} reviews)</span>}
            </p>
            <p>Member since {landlord.memberSince}</p>
            <p className="cluster"><Clock size={14} aria-hidden="true" /> {landlord.responseTime}</p>
          </Card>

          {Array.isArray(property.feedback) && property.feedback.length > 0 && (
            <Card as="section" className="detail-section">
              <h2>TENANT VERIFICATION FEEDBACK</h2>
              <ul>
                {property.feedback.map((item) => <li key={item.author}><blockquote>“{item.quote}”</blockquote><span>— {item.author}, tenant</span></li>)}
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
            <button
              type="button"
              className="btn btn--ghost btn--sm"
              aria-pressed={saved}
              onClick={() => dispatch({ type: saved ? A['PROPERTY/UNSAVE'] : A['PROPERTY/SAVE'], id: property.id })}
            >
              <Heart size={16} fill={saved ? 'currentColor' : 'none'} aria-hidden="true" />
              {saved ? 'Saved' : 'Save this home'}
            </button>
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
