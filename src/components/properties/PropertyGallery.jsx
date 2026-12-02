import { useState } from 'react';
import { PlayCircle } from 'lucide-react';
import Modal from '../ui/Modal.jsx';

const PLACEHOLDER = [{ src: '/assets/property-placeholder.svg', alt: 'Property images are not yet available.' }];

function toImages(property) {
  if (property.images?.length) return property.images;
  const media = (property.media ?? [])
    .filter((item) => item.kind === 'photo' && item.url)
    .map((item) => ({ src: item.url, alt: item.altText || `${property.title} photo` }));
  return media.length ? media : PLACEHOLDER;
}

export default function PropertyGallery({ property }) {
  const images = toImages(property);
  const [active, setActive] = useState(0);
  const [fullView, setFullView] = useState(false);
  const current = images[Math.min(active, images.length - 1)];

  return (
    <section className="gallery stack" aria-label={`${property.title} photos and video tour`}>
      <div className="gallery__main">
        <img src={current.src} alt={current.alt} />
        <span className="gallery__count">Photos ({images.length})</span>
        <button type="button" className="btn btn--secondary btn--sm gallery__expand" onClick={() => setFullView(true)}>
          View property photo
        </button>
      </div>

      {images.length > 1 && (
        <div className="gallery__thumbs" aria-label="Property photo thumbnails">
          {images.map((image, index) => (
            <button
              key={`${image.src}-${index}`}
              type="button"
              className={`gallery__thumb ${index === active ? 'gallery__thumb--active' : ''}`}
              aria-label={`Show photo ${index + 1}`}
              aria-pressed={index === active}
              onClick={() => setActive(index)}
            >
              <img src={image.src} alt="" />
            </button>
          ))}
        </div>
      )}

      <div className="gallery__video" role="img" aria-label="Video tour: demonstration footage placeholder. No property video supplied.">
        <PlayCircle size={26} aria-hidden="true" />
        <div>
          <strong>Video tour (1)</strong>
          <span>Demonstration footage placeholder — no property video supplied.</span>
        </div>
      </div>

      <Modal open={fullView} onClose={() => setFullView(false)} title={`${property.title} — photo ${active + 1}`}>
        <img className="gallery__full-image" src={current.src} alt={current.alt} />
        <p className="gallery__full-caption">{current.alt}</p>
      </Modal>
    </section>
  );
}
