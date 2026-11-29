import { useEffect, useMemo, useState } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import Button from '../ui/Button.jsx';

const SCENES = [
  { id: 1, title: 'Scene 1 — Submit', caption: 'A landlord submits listing details, photos, and identity information for review.' },
  { id: 2, title: 'Scene 2 — Inspect', caption: 'A RentSafe inspector completes an on-site walkthrough and checks utilities and identity.' },
  { id: 3, title: 'Scene 3 — Verify', caption: 'An admin reviews inspection outcomes and policy checks before publishing a verified listing.' },
];

export default function WalkthroughPlayer() {
  const [playing, setPlaying] = useState(false);
  const [index, setIndex] = useState(0);
  const reduceMotion = useMemo(() => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches, []);

  useEffect(() => {
    if (!playing || reduceMotion) return undefined;
    const timer = window.setInterval(() => {
      setIndex((current) => (current >= SCENES.length - 1 ? 0 : current + 1));
    }, 3000);
    return () => window.clearInterval(timer);
  }, [playing, reduceMotion]);

  const scene = SCENES[index];

  return (
    <section className="walkthrough-player card" aria-label="RentSafe walkthrough demonstration">
      <div className="walkthrough-player__screen" role="img" aria-label="Demonstration footage placeholder showing the RentSafe verification journey">
        <p className="walkthrough-player__label">Demonstration footage placeholder</p>
        <h3>{scene.title}</h3>
        <p>{scene.caption}</p>
        <p className="form-note">Scene {index + 1} of {SCENES.length}</p>
      </div>

      <div className="walkthrough-player__controls cluster">
        <Button
          type="button"
          variant="secondary"
          onClick={() => setPlaying((value) => !value)}
          aria-label={playing ? 'Pause walkthrough' : 'Play walkthrough'}
        >
          {playing ? <Pause size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />}
          {playing ? 'Pause' : 'Play walkthrough'}
        </Button>
        <Button type="button" variant="ghost" onClick={() => { setIndex(0); setPlaying(false); }}>
          <RotateCcw size={16} aria-hidden="true" /> Replay
        </Button>
      </div>

      <p className="walkthrough-player__caption"><strong>Caption:</strong> {scene.caption}</p>
    </section>
  );
}
