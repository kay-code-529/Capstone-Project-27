import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { useReducedMotion, useScroll, useTransform } from 'motion/react';
import * as m from 'motion/react-m';
import { ArrowRight, BadgeCheck } from 'lucide-react';
import { creditFor } from '../../data/photoCredits.js';

// One sample listing (RS-2894), walked from the street to the bedroom. The
// photos are licensed illustrative photos, not of a real listing, and say so.
export const WALK_STOPS = [
  {
    src: '/assets/photos/east-legon-house-pool.jpg',
    place: 'The street',
    title: 'Is the landlord who they say they are?',
    check: 'Landlord ID checked in person',
    detail: 'Before a listing goes live, an inspector meets the landlord at the property and checks their Ghana Card.',
  },
  {
    src: '/assets/photos/living-room-tiled.jpg',
    place: 'Inside',
    title: 'Does the home match the photos?',
    check: 'Premises, water and meter tested',
    detail: 'Rooms are compared with the listing photos, the taps are run and the prepaid meter is checked on the day.',
  },
  {
    src: '/assets/photos/bedroom-teal.jpg',
    place: 'Your room',
    title: 'Are the terms fair?',
    check: 'Advance within six months',
    detail: 'Advance requests above six months are flagged, and nobody should ask you for a viewing fee.',
  },
];

const STOP_COUNT = WALK_STOPS.length;

/** The window of scroll progress (0 to 1) in which stop `index` is on screen. */
function stopWindow(index) {
  const size = 1 / STOP_COUNT;
  return [index * size, (index + 1) * size];
}

function WalkPhoto({ stop, index, progress }) {
  const [start, end] = stopWindow(index);
  const fade = 0.06;
  const first = index === 0;
  const last = index === STOP_COUNT - 1;
  // Crossfade in at the start of the window and out at the end; the first
  // photo is already showing and the last one stays. Offsets must stay
  // within 0 to 1 and rise, or the browser rejects the animation.
  const fadeIn = first ? [[0, 1]] : [[start - fade, 0], [start + fade, 1]];
  const fadeOut = last ? [[1, 1]] : [[end - fade, 1], [end + fade, 0]];
  const frames = [...fadeIn, ...fadeOut];
  const opacity = useTransform(progress, frames.map(([at]) => at), frames.map(([, value]) => value));
  // A slow push in, as if walking forward.
  const scale = useTransform(progress, [Math.max(0, start - fade), Math.min(1, end + fade)], [1.02, 1.16]);
  return (
    <m.img
      className="home-walk__photo"
      src={stop.src}
      alt=""
      loading={first ? 'eager' : 'lazy'}
      decoding="async"
      style={{ opacity, scale }}
    />
  );
}

function WalkCaption({ stop, index, progress }) {
  const [start, end] = stopWindow(index);
  const fade = 0.05;
  const first = index === 0;
  const last = index === STOP_COUNT - 1;
  const opacity = useTransform(
    progress,
    [start, start + fade, end - fade, end],
    [first ? 1 : 0, 1, 1, last ? 1 : 0],
  );
  const y = useTransform(progress, [start, start + fade, end - fade, end], [first ? 0 : 28, 0, 0, last ? 0 : -28]);
  return (
    <m.li className="home-walk__caption" style={{ opacity, y }} aria-hidden="true">
      <WalkStopText stop={stop} index={index} />
    </m.li>
  );
}

function WalkStopText({ stop, index }) {
  return (
    <>
      <span className="home-walk__step">Stop {index + 1} / {STOP_COUNT} · {stop.place}</span>
      <h3>{stop.title}</h3>
      <p className="home-walk__check"><BadgeCheck size={18} aria-hidden="true" /> {stop.check}</p>
      <p className="home-walk__detail">{stop.detail}</p>
    </>
  );
}

function Dot({ index, progress }) {
  const [start, end] = stopWindow(index);
  const scaleX = useTransform(progress, [start, end], [0, 1]);
  return (
    <span className="home-walk__dot">
      <m.span style={{ scaleX }} />
    </span>
  );
}

function Credits() {
  return (
    <p className="home-walk__credit">
      Sample listing, illustrative photos:{' '}
      {WALK_STOPS.map((stop) => creditFor(stop.src)?.author).filter(Boolean).join(', ')}.{' '}
      <Link to="/photo-credits">Credits</Link>
    </p>
  );
}

function StaticWalk() {
  return (
    <ol className="home-walk__static">
      {WALK_STOPS.map((stop, index) => (
        <li key={stop.src}>
          <img src={stop.src} alt={creditFor(stop.src)?.alt ?? ''} loading="lazy" />
          <div><WalkStopText stop={stop} index={index} /></div>
        </li>
      ))}
    </ol>
  );
}

function BrowseLink() {
  return (
    <Link className="btn btn--primary home-walk__cta" to="/browse">
      Browse verified homes <ArrowRight size={16} aria-hidden="true" />
    </Link>
  );
}

/** The scroll-driven walk. Kept apart so useScroll only runs while its track is mounted. */
function ScrollWalk() {
  const track = useRef(null);
  const { scrollYProgress } = useScroll({ target: track, offset: ['start start', 'end end'] });

  return (
    <div ref={track} className="home-walk__track" style={{ '--walk-stops': STOP_COUNT }}>
      <div className="home-walk__stage">
        {WALK_STOPS.map((stop, index) => (
          <WalkPhoto key={stop.src} stop={stop} index={index} progress={scrollYProgress} />
        ))}
        <div className="home-walk__shade" aria-hidden="true" />
        <div className="container home-walk__overlay">
          {/* Screen readers get the stops as one list, without the animation. */}
          <ol className="visually-hidden">
            {WALK_STOPS.map((stop, index) => (
              <li key={stop.src}><WalkStopText stop={stop} index={index} /></li>
            ))}
          </ol>
          <ol className="home-walk__captions">
            {WALK_STOPS.map((stop, index) => (
              <WalkCaption key={stop.src} stop={stop} index={index} progress={scrollYProgress} />
            ))}
          </ol>
          <div className="home-walk__footer">
            <div className="home-walk__dots" aria-hidden="true">
              {WALK_STOPS.map((stop, index) => <Dot key={stop.src} index={index} progress={scrollYProgress} />)}
            </div>
            <BrowseLink />
          </div>
          <span className="home-walk__tag">Sample listing · illustrative photos</span>
        </div>
      </div>
    </div>
  );
}

/**
 * "Walk into a verified home": scrolling walks from the street into the
 * bedroom of a sample listing, and each stop shows what the inspector checked
 * there. With reduced motion the stops are shown one after another instead.
 */
export default function HomeWalk() {
  const reduceMotion = useReducedMotion();

  return (
    <section className="home-walk" aria-labelledby="home-walk-title">
      <div className="container home-walk__intro">
        <p className="home-walk__eyebrow">Walk into a verified home</p>
        <h2 id="home-walk-title">Every room, checked before you visit</h2>
        <p>Scroll to walk in. At each stop, see what a RentSafe inspector confirmed there.</p>
      </div>

      {reduceMotion ? (
        <div className="container">
          <p className="home-walk__tag home-walk__tag--static">Sample listing · illustrative photos</p>
          <StaticWalk />
          <div className="home-walk__footer"><BrowseLink /></div>
        </div>
      ) : (
        <ScrollWalk />
      )}
      <div className="container"><Credits /></div>
    </section>
  );
}
