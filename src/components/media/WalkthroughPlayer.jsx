import { useEffect, useState } from 'react';
import {
  CalendarCheck,
  ClipboardCheck,
  FileSearch,
  Home,
  Pause,
  Play,
  RotateCcw,
  Search,
  ShieldCheck,
  SkipBack,
  SkipForward,
  SlidersHorizontal,
  TriangleAlert,
  UserCheck,
} from 'lucide-react';
import Button from '../ui/Button.jsx';

export const SCENE_DURATION_MS = 6000;

export const SCENES = [
  { title: 'The problem', icon: TriangleAlert, caption: 'Searching for a rental is risky: rental fraud, unverified agents, and duplicate listings can cost renters money before they see a home.' },
  { title: 'Discover rentals', icon: Home, caption: 'Renters browse sample listings that show their inspection status, landlord checks, and clearly marked audit risks.' },
  { title: 'Search and filter', icon: SlidersHorizontal, caption: 'Filters narrow the results by area, budget, property type, bedrooms, verification status, and risk level.' },
  { title: 'Examine a property', icon: Search, caption: 'Each listing shows its photos, rent, requested advance, amenities, and location details.' },
  { title: 'Understand verification', icon: FileSearch, caption: 'The trust report explains the score, and every deduction has a visible reason.' },
  { title: 'Review the landlord', icon: UserCheck, caption: 'Renters see whether the landlord ID was checked, along with ratings and tenant feedback.' },
  { title: 'Request a viewing', icon: CalendarCheck, caption: 'Renters save homes and send a viewing request. No real bookings or payments are made.' },
  { title: 'Inspect and verify', icon: ClipboardCheck, caption: 'An inspector completes a five-item checklist, then an admin reviews the result before a listing is verified.' },
  { title: 'RentSafe Ghana', icon: ShieldCheck, caption: 'RentSafe Ghana. A verified rental platform prototype. Sample data for a student project.' },
];

const LAST = SCENES.length - 1;

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(
    () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false,
  );

  useEffect(() => {
    const query = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!query) return undefined;
    const update = () => setReduced(query.matches);
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);

  return reduced;
}

export default function WalkthroughPlayer() {
  const reduceMotion = usePrefersReducedMotion();
  const [playRequested, setPlayRequested] = useState(false);
  const [index, setIndex] = useState(0);
  const playing = playRequested && !reduceMotion;

  useEffect(() => {
    if (!playing) return undefined;
    const timer = window.setTimeout(() => {
      if (index >= LAST) setPlayRequested(false);
      else setIndex(index + 1);
    }, SCENE_DURATION_MS);
    return () => window.clearTimeout(timer);
  }, [playing, index]);

  const goTo = (next) => setIndex(Math.min(Math.max(next, 0), LAST));

  const togglePlay = () => {
    if (!playing && index === LAST) setIndex(0);
    setPlayRequested(!playing);
  };

  const replay = () => {
    setIndex(0);
    setPlayRequested(!reduceMotion);
  };

  const onKeyDown = (event) => {
    const target = {
      ArrowRight: index + 1,
      ArrowLeft: index - 1,
      Home: 0,
      End: LAST,
    }[event.key];
    if (target === undefined) return;
    event.preventDefault();
    goTo(target);
  };

  const { title, caption, icon: Icon } = SCENES[index];

  return (
    <section className="walkthrough-player card" aria-label="RentSafe walkthrough storyboard" onKeyDown={onKeyDown}>
      <div className="walkthrough-player__screen">
        <p className="walkthrough-player__label">Demonstration storyboard — not finished video</p>
        <div className="walkthrough-player__scene" key={index}>
          <Icon className="walkthrough-player__icon" size={56} strokeWidth={1.5} aria-hidden="true" />
          <h3>{`Scene ${index + 1} — ${title}`}</h3>
        </div>
        <p className="walkthrough-player__count">Scene {index + 1} of {SCENES.length}</p>
        <div className="walkthrough-player__progress" aria-hidden="true">
          {SCENES.map((scene, i) => (
            <span key={scene.title} className={i <= index ? 'is-done' : undefined} />
          ))}
        </div>
      </div>

      <p className="walkthrough-player__caption" aria-live={playing ? 'off' : 'polite'}>
        <strong>Caption:</strong> {caption}
      </p>

      <div className="walkthrough-player__controls cluster">
        {!reduceMotion && (
          <Button variant="secondary" onClick={togglePlay} aria-label={playing ? 'Pause walkthrough' : 'Play walkthrough'}>
            {playing ? <Pause size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />}
            {playing ? 'Pause' : 'Play'}
          </Button>
        )}
        <Button variant="ghost" onClick={() => goTo(index - 1)} disabled={index === 0} aria-label="Previous scene">
          <SkipBack size={16} aria-hidden="true" />
        </Button>
        <Button variant="ghost" onClick={() => goTo(index + 1)} disabled={index === LAST} aria-label="Next scene">
          <SkipForward size={16} aria-hidden="true" />
        </Button>
        <Button variant="ghost" onClick={replay}>
          <RotateCcw size={16} aria-hidden="true" /> Replay
        </Button>
      </div>
      {reduceMotion && (
        <p className="form-note">Reduced motion is on, so scenes do not advance automatically. Use the previous and next buttons.</p>
      )}

      <details className="walkthrough-player__transcript">
        <summary>Read the transcript</summary>
        <ol aria-label="Walkthrough transcript">
          {SCENES.map((scene) => (
            <li key={scene.title}><strong>{scene.title}.</strong> {scene.caption}</li>
          ))}
        </ol>
      </details>
    </section>
  );
}
