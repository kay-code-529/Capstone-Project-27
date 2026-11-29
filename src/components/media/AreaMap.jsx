import { MapPin } from 'lucide-react';

export default function AreaMap({ area }) {
  return (
    <section className="card stack" aria-label="Area map">
      <h2>Area map</h2>
      <div className="media-placeholder media-placeholder--map" role="img" aria-label={`Sample map placeholder for ${area || 'this area'}`}>
        <MapPin size={28} aria-hidden="true" />
        <p><strong>Sample map placeholder</strong></p>
        <p className="form-note">{area || 'Accra area'} — not exact location. For demonstration only.</p>
      </div>
    </section>
  );
}
