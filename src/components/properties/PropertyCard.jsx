import { Link } from 'react-router-dom';
import { BadgeCheck, Check, Flag, Heart, MapPin, ShieldCheck, TriangleAlert } from 'lucide-react';
import Card from '../ui/Card.jsx';
import { useTilt } from '../motion/useTilt.js';
import { calculateTrustScore, formatRent } from '../../utils/propertyUtils.js';

function initials(name = '') {
  return name.split(/\s+/).filter(Boolean).map((part) => part[0]).slice(0, 2).join('').toUpperCase() || '–';
}

function count(value, noun) {
  return `${value} ${noun}${Number(value) === 1 ? '' : 's'}`;
}

export default function PropertyCard({ property, onSave, isSaved = false }) {
  // API listings carry the server's trust report; other records are scored here.
  const { score, riskBand } = property.trust
    ? { score: property.trust.score, riskBand: property.trust.band.toLowerCase() }
    : calculateTrustScore(property);
  const bandLabel = `${riskBand.charAt(0).toUpperCase()}${riskBand.slice(1)} risk`;
  const overPolicy = property.advanceMonths > 6;
  const [photo] = property.images ?? [];
  const TrustIcon = riskBand === 'high' ? TriangleAlert : ShieldCheck;
  const tilt = useTilt();

  return (
    <Card className="property-card tilt" {...tilt}>
      <div className="property-card__media">
        {photo ? (
          <img src={photo.src} alt={photo.alt} loading="lazy" width="512" height="382" />
        ) : (
          <div className="property-card__no-photo">
            <span>Photo unavailable</span>
            <small>Property images are not yet available.</small>
          </div>
        )}
        {property.duplicateFlag ? (
          <span className="property-card__inspected"><Flag size={13} aria-hidden="true" /> Audit flagged</span>
        ) : property.inspectedAt && (
          <span className="property-card__inspected"><BadgeCheck size={13} aria-hidden="true" /> Inspected by RentSafe</span>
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
        <p className="property-card__rent" data-testid="card-rent">{formatRent(property.monthlyRent)} <small>/ month</small></p>
        <h3><Link to={`/property/${property.id}`}>{property.title}</Link></h3>
        <p className="property-card__location"><MapPin size={14} aria-hidden="true" /> {[property.area, property.city].filter(Boolean).join(', ')}</p>
        <ul className="property-card__features">
          <li>{count(property.bedrooms, 'Bed')}</li>
          <li>{count(property.bathrooms, 'Bath')}</li>
          <li>{property.type}</li>
        </ul>
        <p className={`property-card__trust property-card__trust--${riskBand}`}>
          <TrustIcon size={14} aria-hidden="true" /> <span>{`Trust score ${score} · ${bandLabel}`}</span>
        </p>
        <p className={`property-card__advance ${overPolicy ? 'property-card__advance--over' : ''}`}>
          {overPolicy
            ? <TriangleAlert size={14} aria-hidden="true" />
            : <Check size={14} aria-hidden="true" />}
          <span>{property.advanceMonths} months advance requested{overPolicy ? ' (advance policy exceeded)' : ''}</span>
        </p>
        <div className="property-card__foot">
          <span className="property-card__initials" aria-hidden="true">{initials(property.landlord?.name)}</span>
          <p className="property-card__landlord">
            {property.landlord?.name ?? 'Landlord'} · {property.landlord?.idChecked ? 'ID checked' : 'ID unverified'}
            {property.isSample && <small>Sample listing</small>}
          </p>
          <Link className="btn btn--secondary btn--sm" to={`/property/${property.id}`} aria-label={`View details: ${property.reference ?? 'this home'}`}>View details</Link>
        </div>
      </div>
    </Card>
  );
}
