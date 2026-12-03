import { useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import Button from '../ui/Button.jsx';
import { WALKTHROUGH_DURATION_SECONDS, WALKTHROUGH_SCENES, WALKTHROUGH_VIDEO } from '../../data/walkthrough.js';

export const SCENES = WALKTHROUGH_SCENES;

function clock(seconds) {
  const s = Math.floor(seconds);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/**
 * The product walkthrough: a screen recording of the app with sample data.
 * The video sits beside the section text; on narrow screens the text comes
 * first. It never plays by itself, has no sound, and shows English captions
 * by default, so everything it shows is also available as text.
 */
export default function WalkthroughPlayer({ children }) {
  const video = useRef(null);
  const [failed, setFailed] = useState(false);

  const replay = () => {
    const element = video.current;
    if (!element) return;
    element.currentTime = 0;
    element.play?.()?.catch?.(() => {});
  };

  return (
    <section className="walkthrough-player" aria-label="RentSafe Ghana walkthrough video">
      {children && <div className="walkthrough-player__intro">{children}</div>}

      <div className="walkthrough-player__main">
        {failed ? (
          <div className="walkthrough-player__fallback" role="status">
            <p><strong>The video could not be played in this browser.</strong></p>
            <p>
              You can <a href={WALKTHROUGH_VIDEO.mp4} download>download it as MP4</a> or{' '}
              <a href={WALKTHROUGH_VIDEO.webm} download>WebM</a>.
            </p>
          </div>
        ) : (
          <video
            ref={video}
            className="walkthrough-player__video"
            controls
            preload="metadata"
            playsInline
            poster={WALKTHROUGH_VIDEO.poster}
            aria-describedby="walkthrough-about"
            onError={() => setFailed(true)}
          >
            {/* MP4 (H.264) plays in every current browser; WebM is the fallback. */}
            <source src={WALKTHROUGH_VIDEO.mp4} type="video/mp4" />
            <source src={WALKTHROUGH_VIDEO.webm} type="video/webm" onError={() => setFailed(true)} />
            <track kind="captions" src={WALKTHROUGH_VIDEO.captions} srcLang="en" label="English" default />
          </video>
        )}

        <div className="walkthrough-player__now">
          <p id="walkthrough-about" className="form-note">
            A {clock(WALKTHROUGH_DURATION_SECONDS)} screen recording of RentSafe Ghana using sample listings and test accounts.
            No sound; captions are on by default.
          </p>
          {!failed && (
            <Button variant="ghost" size="sm" onClick={replay}>
              <RotateCcw size={16} aria-hidden="true" /> Replay
            </Button>
          )}
        </div>
      </div>
    </section>
  );
}
