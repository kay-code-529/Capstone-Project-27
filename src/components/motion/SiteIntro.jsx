import { useEffect, useState } from 'react';
import LogoMark from '../layout/LogoMark.jsx';
import { hasSeenIntro, markIntroSeen } from '../../local/introSeen.js';

export const SLOGAN = 'Inspected. Then listed.';
const WORD = 'RentSafe';
const SHOW_MS = 2600;
const LEAVE_MS = 600;

function shouldPlay() {
  if (hasSeenIntro()) return false;
  const reduce = typeof window.matchMedia === 'function'
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  return !reduce;
}

/**
 * Opening title card, once per browser-tab visit: the mark draws itself,
 * "RentSafe" forms letter by letter, the slogan rises beneath it, then the
 * card lifts away to show the page. A click or Escape ends it early; it never plays with
 * reduced motion, and the page underneath is already rendered and readable.
 */
export default function SiteIntro() {
  const [phase, setPhase] = useState(() => (shouldPlay() ? 'playing' : 'done'));

  useEffect(() => {
    if (phase !== 'playing') return undefined;
    markIntroSeen();
    const root = document.documentElement;
    const previousOverflow = root.style.overflow;
    root.style.overflow = 'hidden';
    const leave = window.setTimeout(() => setPhase('leaving'), SHOW_MS);
    return () => {
      window.clearTimeout(leave);
      root.style.overflow = previousOverflow;
    };
  }, [phase]);

  useEffect(() => {
    if (phase !== 'leaving') return undefined;
    const done = window.setTimeout(() => setPhase('done'), LEAVE_MS);
    return () => window.clearTimeout(done);
  }, [phase]);

  useEffect(() => {
    if (phase !== 'playing') return undefined;
    const onKey = (event) => { if (event.key === 'Escape') setPhase('leaving'); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase]);

  if (phase === 'done') return null;

  return (
    // Clicking anywhere or pressing Escape ends it early; at about three seconds it needs no visible skip control.
    <div className={`site-intro${phase === 'leaving' ? ' site-intro--leaving' : ''}`} data-testid="site-intro" onClick={() => setPhase('leaving')}>
      <div className="site-intro__card" aria-hidden="true">
        <LogoMark className="site-intro__mark" size={96} tone="light" />
        <p className="site-intro__word">
          {[...WORD].map((letter, index) => (
            <span key={index} className={index >= 4 ? 'site-intro__safe' : undefined} style={{ '--i': index }}>{letter}</span>
          ))}
        </p>
        <p className="site-intro__country">Ghana</p>
        <p className="site-intro__slogan">{SLOGAN}</p>
      </div>
    </div>
  );
}
