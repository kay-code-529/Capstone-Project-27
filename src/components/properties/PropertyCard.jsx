import { Link } from 'react-router-dom';
import { Heart, ShieldCheck } from 'lucide-react';
import Badge from '../ui/Badge.jsx';
import Card from '../ui/Card.jsx';
import { calculateTrustScore, formatRent } from '../../utils/propertyUtils.js';

export default function PropertyCard({ property, onSave, isSaved = false }) {
  // API listings carry the server's trust report; demo records are scored here.
  const { score, riskBand } = property.trust
    ? { score: property.trust.score, riskBand: property.trust.band.toLowerCase() }
    : calculateTrustScore(property);
  const bandLabel = `${riskBand.charAt(0).toUpperCase()}${riskBand.slice(1)} risk`;
  const advanceText = property.advanceMonths > 6
    ? `${property.advanceMonths} months advance requested (advance policy exceeded)`
    : `${property.advanceMonths} months advance requested`;

  return (
    <Card className="property-card">
      <div className="property-card__media">
        {property.images?.[0] ? (
          <img src={property.images[0].src} alt={property.images[0].alt} loading="lazy" />
        ) : (
          <span>Photo unavailable</span>
        )}
        {property.inspectedAt && (
          <span className="property-card__inspected"><ShieldCheck size={15} aria-hidden="true" /> Inspected by RentSafe</span>
        )}
        {onSave && (
          <button
            type="button"
            className="property-card__save"
            aria-label={`${isSaved ? 'Unsave' : 'Save'} ${property.title}`}
            aria-pressed={isSaved}
            onClick={() => onSave(property.id)}
          >
            <Heart size={18} fill={isSaved ? 'currentColor' : 'none'} aria-hidden="true" />
          </button>
        )}
      </div>
      <div className="property-card__body">
        <div className="cluster">
          <Badge tone="blue">Trust score {score} · {bandLabel}</Badge>
          <span className="property-card__rent" data-testid="card-rent">{formatRent(property.monthlyRent)} <small>/ month</small></span>
        </div>
        <h3><Link to={`/property/${property.id}`}>{property.title}</Link></h3>
        <p className="property-card__location">{property.addressLabel || `${property.area}, ${property.city}`}</p>
        <p className="property-card__features">{property.bedrooms} Bed · {property.bathrooms} Bath · {property.type}</p>
        <p className="property-card__advance">{advanceText}</p>
        <p className="property-card__landlord">{property.landlord?.name} · {property.landlord?.idChecked ? 'ID checked' : 'ID unverified'}</p>
        <Link className="btn btn--secondary btn--sm property-card__link" to={`/property/${property.id}`}>View details →</Link>
      </div>
    </Card>
  );
}
