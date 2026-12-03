import { useRef, useState } from 'react';
import { Play, RotateCcw } from 'lucide-react';
import Button from '../ui/Button.jsx';
import { WALKTHROUGH_DURATION_SECONDS, WALKTHROUGH_SCENES, WALKTHROUGH_VIDEO } from '../../data/walkthrough.js';

export const SCENES = WALKTHROUGH_SCENES;

function clock(seconds) {
  const s = Math.floor(seconds);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** Index of the scene playing at `time`. */
export function sceneAt(time) {
  let index = 0;
  SCENES.forEach((scene, i) => { if (time >= scene.start) index = i; });
  return index;
}

/**
 * The product walkthrough: a screen recording of the app with sample data.
 * The video sits beside the section text and a list of its scenes; on narrow
 * screens they stack. It never plays by itself, has no sound, shows English
 * captions by default, and every scene is also written out as text.
 */
export default function WalkthroughPlayer({ children }) {
  const video = useRef(null);
  const [current, setCurrent] = useState(0);
  const [failed, setFailed] = useState(false);

  const playFrom = (seconds) => {
    const element = video.current;
    if (!element) return;
    element.currentTime = seconds;
    element.play?.()?.catch?.(() => {});
  };

  return (
    <section className="walkthrough-player" aria-labelledby="walkthrough-title">
      {children && <div className="walkthrough-player__intro">{children}</div>}
      <div className="walkthrough-player__side">
        <h3 id="walkthrough-title" className="walkthrough-player__scenes-title">Scenes</h3>
        <ol className="walkthrough-player__scenes" aria-label="Walkthrough scenes">
          {SCENES.map((item, i) => (
            <li key={item.title} className={i === current ? 'is-current' : undefined} aria-current={i === current ? 'step' : undefined}>
              {failed ? (
                <span className="walkthrough-player__scene">
                  <span className="walkthrough-player__time">{clock(item.start)}</span>
                  <strong>{item.title}</strong>
                </span>
              ) : (
                <button
                  type="button"
                  className="walkthrough-player__scene"
                  onClick={() => playFrom(item.start)}
                  aria-label={`Play from ${item.title}, ${clock(item.start)}`}
                >
                  <span className="walkthrough-player__time"><Play size={12} aria-hidden="true" /> {clock(item.start)}</span>
                  <strong>{item.title}</strong>
                </button>
              )}
            </li>
          ))}
        </ol>
      </div>

      <div className="walkthrough-player__main">
        {failed ? (
          <div className="walkthrough-player__fallback" role="status">
            <p><strong>The video could not be played in this browser.</strong></p>
            <p>
              You can <a href={WALKTHROUGH_VIDEO.mp4} download>download it as MP4</a> or{' '}
              <a href={WALKTHROUGH_VIDEO.webm} download>WebM</a>, or read every scene in the transcript below.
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
            onTimeUpdate={(event) => setCurrent(sceneAt(event.currentTarget.currentTime))}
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
            <Button variant="ghost" size="sm" onClick={() => playFrom(0)}>
              <RotateCcw size={16} aria-hidden="true" /> Replay
            </Button>
          )}
        </div>

        <details className="walkthrough-player__transcript" open={failed || undefined}>
          <summary>Read the transcript</summary>
          <ol aria-label="Walkthrough transcript">
            {SCENES.map((item) => (
              <li key={item.title}><strong>{item.title}.</strong> {item.caption}</li>
            ))}
          </ol>
        </details>
      </div>
    </section>
  );
}
