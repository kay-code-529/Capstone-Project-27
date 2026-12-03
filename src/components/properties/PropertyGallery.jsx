import { useState } from 'react';
import { AnimatePresence } from 'motion/react';
import * as m from 'motion/react-m';
import { BadgeCheck, Camera, ChevronLeft, ChevronRight, Expand, Video } from 'lucide-react';
import { creditFor } from '../../data/photoCredits.js';
import PropertyVideoTour from '../media/PropertyVideoTour.jsx';
import Modal from '../ui/Modal.jsx';

function PhotoCredit({ src }) {
  const credit = creditFor(src);
  if (!credit) return null;
  return (
    <p className="photo-credit">
      Photo: {credit.author}, <a href={credit.source} target="_blank" rel="noreferrer">Wikimedia Commons</a>,{' '}
      {credit.licenseUrl ? <a href={credit.licenseUrl} target="_blank" rel="noreferrer">{credit.license}</a> : credit.license}.
      {' '}Illustrative photo, not of this listing.
    </p>
  );
}

const PLACEHOLDER = [{ src: '/assets/property-placeholder.svg', alt: 'Property images are not yet available.' }];

export default function PropertyGallery({ property }) {
  const images = property.images?.length ? property.images : PLACEHOLDER;
  const videos = (property.media ?? []).filter((item) => item.kind === 'video' && item.url).length;
  const [active, setActive] = useState(0);
  const [view, setView] = useState('photos');
  const [fullView, setFullView] = useState(false);
  const index = Math.min(active, images.length - 1);
  const current = images[index];
  const many = images.length > 1;
  const step = (delta) => setActive((value) => (value + delta + images.length) % images.length);
  const onKeyDown = (event) => {
    if (!many) return;
    if (event.key === 'ArrowRight') step(1);
    if (event.key === 'ArrowLeft') step(-1);
  };

  return (
    <section className="card gallery" aria-label={`${property.title} photos and video tour`}>
      <div className="gallery__main">
        {view === 'photos' ? (
          <>
            <AnimatePresence initial={false} mode="popLayout">
              <m.img
                key={current.src}
                src={current.src}
                alt={current.alt}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25 }}
              />
            </AnimatePresence>
            {many && (
              <>
                <button type="button" className="gallery__nav gallery__nav--prev" aria-label="Previous photo" onClick={() => step(-1)}>
                  <ChevronLeft size={20} aria-hidden="true" />
                </button>
                <button type="button" className="gallery__nav gallery__nav--next" aria-label="Next photo" onClick={() => step(1)}>
                  <ChevronRight size={20} aria-hidden="true" />
                </button>
              </>
            )}
            <p className="gallery__caption">
              <BadgeCheck size={14} aria-hidden="true" /> {property.isSample ? 'Sample listing' : 'Compared with the premises at inspection'}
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
          {images.map((image, i) => (
            <button
              key={`${image.src}-${i}`}
              type="button"
              className={`gallery__thumb ${i === index ? 'gallery__thumb--active' : ''}`}
              aria-label={`Show photo ${i + 1}`}
              aria-pressed={i === index}
              onClick={() => { setActive(i); setView('photos'); }}
            >
              <img src={image.src} alt="" />
            </button>
          ))}
        </div>
        <button type="button" className="link-button gallery__expand" onClick={() => setFullView(true)}>
          <Expand size={14} aria-hidden="true" /> Full screen
        </button>
      </div>
      {view === 'photos' && <PhotoCredit src={current.src} />}

      <Modal
        open={fullView}
        onClose={() => setFullView(false)}
        title={`${property.title}: photo ${index + 1} of ${images.length}`}
        className="modal--fullscreen"
      >
        <div className="gallery__full" onKeyDown={onKeyDown} tabIndex={-1}>
          <img className="gallery__full-image" src={current.src} alt={current.alt} />
          {many && (
            <div className="gallery__full-nav">
              <button type="button" className="btn btn--secondary" onClick={() => step(-1)}>
                <ChevronLeft size={18} aria-hidden="true" /> Previous
              </button>
              <button type="button" className="btn btn--secondary" onClick={() => step(1)}>
                Next <ChevronRight size={18} aria-hidden="true" />
              </button>
            </div>
          )}
          <p className="gallery__full-caption">{current.alt}</p>
          <PhotoCredit src={current.src} />
        </div>
      </Modal>
    </section>
  );
}
