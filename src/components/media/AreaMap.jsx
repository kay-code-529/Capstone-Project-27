import { MapPin } from 'lucide-react';

/** Links out to a map search for the area. The exact address is never sent. */
export default function AreaMap({ area, city }) {
  const place = [area, city].filter(Boolean).join(', ');
  const query = encodeURIComponent(`${place || 'Accra'}, Ghana`);
  return (
    <section className="card stack" aria-label="Area map">
      <h2>Area map</h2>
      <div className="media-placeholder media-placeholder--map">
        <MapPin size={28} aria-hidden="true" />
        <p><strong>{place || 'Area not recorded'}</strong></p>
        <p className="form-note">Shows the neighbourhood, not the exact location. The meeting point is agreed when a viewing is confirmed.</p>
        <a className="btn btn--secondary btn--sm" href={`https://www.openstreetmap.org/search?query=${query}`} target="_blank" rel="noreferrer">
          Open the area on OpenStreetMap
        </a>
      </div>
    </section>
  );
}
