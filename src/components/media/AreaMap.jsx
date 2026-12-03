import { useEffect, useRef, useState } from 'react';
import { MapPin } from 'lucide-react';
import { areaCentre } from '../../data/areas.js';

const RADIUS_METRES = 900;

/**
 * An interactive OpenStreetMap of the neighbourhood. It shades an area around
 * the neighbourhood centre instead of pinning a house, because the exact
 * address is only shared once a viewing is confirmed.
 */
export default function AreaMap({ area, city }) {
  const place = [area, city].filter(Boolean).join(', ');
  const centre = areaCentre(area, city);
  const container = useRef(null);
  const [failed, setFailed] = useState(false);
  const query = encodeURIComponent(`${place || 'Accra'}, Ghana`);

  useEffect(() => {
    if (!centre || !container.current) return undefined;
    let map;
    let cancelled = false;
    Promise.all([import('leaflet'), import('leaflet/dist/leaflet.css')])
      .then(([{ default: L }]) => {
        if (cancelled || !container.current) return;
        map = L.map(container.current, { scrollWheelZoom: false, attributionControl: true }).setView(centre, 14);
        L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
          maxZoom: 18,
          attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        }).addTo(map);
        L.circle(centre, { radius: RADIUS_METRES, color: '#0b5cad', weight: 2, fillOpacity: 0.15 })
          .addTo(map)
          .bindTooltip(`${place}: approximate area`, { direction: 'top' });
      })
      .catch(() => setFailed(true));
    return () => {
      cancelled = true;
      map?.remove();
    };
  }, [centre?.[0], centre?.[1], place]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <section className="card stack" aria-labelledby="area-map-title">
      <h2 id="area-map-title">Area map</h2>
      {centre && !failed ? (
        <div
          ref={container}
          className="area-map"
          role="region"
          aria-label={`Map of ${place}. The shaded circle shows the approximate neighbourhood, not the exact address.`}
        />
      ) : (
        <div className="media-placeholder media-placeholder--map">
          <MapPin size={28} aria-hidden="true" />
          <p><strong>{place || 'Area not recorded'}</strong></p>
        </div>
      )}
      <p className="form-note">
        The shaded circle shows the neighbourhood, not the exact location. The meeting point is agreed when a viewing is confirmed.{' '}
        <a href={`https://www.openstreetmap.org/search?query=${query}`} target="_blank" rel="noreferrer">Open the area on OpenStreetMap</a>
      </p>
    </section>
  );
}
