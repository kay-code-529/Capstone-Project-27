import { useState } from 'react';
import { BadgeCheck, Camera, Video } from 'lucide-react';
import PropertyVideoTour from '../media/PropertyVideoTour.jsx';
import Modal from '../ui/Modal.jsx';

const PLACEHOLDER = [{ src: '/assets/property-placeholder.svg', alt: 'Property images are not yet available.' }];

export default function PropertyGallery({ property }) {
  const images = property.images?.length ? property.images : PLACEHOLDER;
  const videos = (property.media ?? []).filter((item) => item.kind === 'video' && item.url).length;
  const [active, setActive] = useState(0);
  const [view, setView] = useState('photos');
  const [fullView, setFullView] = useState(false);
  const current = images[Math.min(active, images.length - 1)];

  return (
    <section className="card gallery" aria-label={`${property.title} photos and video tour`}>
      <div className="gallery__main">
        {view === 'photos' ? (
          <>
            <img src={current.src} alt={current.alt} />
            <p className="gallery__caption">
              <BadgeCheck size={14} aria-hidden="true" /> {property.isSample ? 'Sample photo' : 'Compared with the premises at inspection'}
            </p>
          </>
        ) : (
          <PropertyVideoTour property={property} />
        )}
        <div className="gallery__toggle" role="group" aria-label="Choose media">
          <button type="button" aria-pressed={view === 'photos'} onClick={() => setView('photos')}>
            <Camera size={14} aria-hidden="true" /> Photos ({property.images?.length ?? 0})
          </button>
          <button type="button" aria-pressed={view === 'video'} onClick={() => setView('video')}>
            <Video size={14} aria-hidden="true" /> Video tour ({videos})
          </button>
        </div>
      </div>

      <div className="gallery__row">
        <div className="gallery__thumbs">
          {images.map((image, index) => (
            <button
              key={`${image.src}-${index}`}
              type="button"
              className={`gallery__thumb ${index === active ? 'gallery__thumb--active' : ''}`}
              aria-label={`Show photo ${index + 1}`}
              aria-pressed={index === active}
              onClick={() => { setActive(index); setView('photos'); }}
            >
              <img src={image.src} alt="" />
            </button>
          ))}
        </div>
        <button type="button" className="link-button gallery__expand" onClick={() => setFullView(true)}>View property photo</button>
      </div>

      <Modal open={fullView} onClose={() => setFullView(false)} title={`${property.title} — photo ${active + 1}`}>
        <img className="gallery__full-image" src={current.src} alt={current.alt} />
        <p className="gallery__full-caption">{current.alt}</p>
      </Modal>
    </section>
  );
}
