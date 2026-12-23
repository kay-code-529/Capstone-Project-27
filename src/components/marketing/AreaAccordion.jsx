import { Link } from 'react-router-dom';
import { ArrowRight, MapPin } from 'lucide-react';
import { useAreaHighlights } from '../../features/properties/useAreaHighlights.js';
import { formatRent } from '../../utils/propertyUtils.js';
import Skeleton from '../ui/Skeleton.jsx';

function count(value) {
  return `${value} verified home${value === 1 ? '' : 's'}`;
}

/**
 * Areas with verified homes as a row of photo panels; the hovered or focused
 * panel opens. On narrow screens the panels stack and all show their details.
 */
export default function AreaAccordion() {
  const { data: areas, isPending, isError } = useAreaHighlights();

  // The section is a shortcut into Browse; if it cannot load, leave it out.
  if (isError) return null;

  return (
    <section className="container section--tight area-accordion" aria-labelledby="area-accordion-title">
      <div className="section-heading">
        <div>
          <h2 id="area-accordion-title">Explore by area</h2>
          <p className="section-kicker">Where verified homes are listed right now.</p>
        </div>
      </div>
      {isPending ? (
        <Skeleton lines={4} label="Loading areas" />
      ) : areas.length > 0 && (
        <ul className="area-accordion__list">
          {areas.map((item) => (
            <li key={item.area} className="area-accordion__panel">
              <Link to={`/browse?area=${encodeURIComponent(item.area)}`} className="area-accordion__link">
                {item.photo ? (
                  <img src={item.photo.src} alt="" loading="lazy" decoding="async" />
                ) : (
                  <span className="area-accordion__no-photo" aria-hidden="true" />
                )}
                <span className="area-accordion__shade" aria-hidden="true" />
                <span className="area-accordion__name"><MapPin size={16} aria-hidden="true" /> {item.area}</span>
                <span className="area-accordion__details">
                  <span>{count(item.count)}</span>
                  {item.fromRent && <span>from {formatRent(item.fromRent)} / mo</span>}
                  <span className="area-accordion__go">See homes <ArrowRight size={16} aria-hidden="true" /></span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
