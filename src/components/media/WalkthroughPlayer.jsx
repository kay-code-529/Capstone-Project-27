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
 * It never plays by itself, has no sound, shows English captions by default,
 * and lists every scene as text so it can be followed without the video.
 */
export default function WalkthroughPlayer() {
  const video = useRef(null);
  const [current, setCurrent] = useState(0);
  const [failed, setFailed] = useState(false);

  const playFrom = (seconds) => {
    const element = video.current;
    if (!element) return;
    element.currentTime = seconds;
    element.play?.()?.catch?.(() => {});
    element.focus();
  };

  const scene = SCENES[current];

  return (
    <section className="walkthrough-player card" aria-labelledby="walkthrough-title">
      <h3 id="walkthrough-title" className="visually-hidden">RentSafe Ghana walkthrough video</h3>
      {failed ? (
        <div className="walkthrough-player__fallback" role="status">
          <p><strong>The video could not be played in this browser.</strong></p>
          <p>Every scene is described below, or you can <a href={WALKTHROUGH_VIDEO.webm} download>download the video</a> (WebM).</p>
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
          <source src={WALKTHROUGH_VIDEO.webm} type="video/webm" onError={() => setFailed(true)} />
          <track kind="captions" src={WALKTHROUGH_VIDEO.captions} srcLang="en" label="English" default />
        </video>
      )}

      <p id="walkthrough-about" className="form-note">
        A {clock(WALKTHROUGH_DURATION_SECONDS)} screen recording of RentSafe Ghana using sample listings and test accounts.
        It has no sound; captions are on by default.
      </p>

      {!failed && (
        <div className="walkthrough-player__now cluster">
          <p aria-live="off"><strong>Scene {current + 1} of {SCENES.length}:</strong> {scene.title}</p>
          <Button variant="ghost" onClick={() => playFrom(0)}>
            <RotateCcw size={16} aria-hidden="true" /> Replay
          </Button>
        </div>
      )}

      <details className="walkthrough-player__transcript" open={failed || undefined}>
        <summary>Scenes and transcript</summary>
        <ol aria-label="Walkthrough scenes">
          {SCENES.map((item, i) => (
            <li key={item.title} className={i === current ? 'is-current' : undefined}>
              <div>
                <strong>{item.title}.</strong> {item.caption}
              </div>
              {!failed && (
                <button
                  type="button"
                  className="link-button"
                  onClick={() => playFrom(item.start)}
                  aria-label={`Play from ${item.title}, ${clock(item.start)}`}
                >
                  <Play size={14} aria-hidden="true" /> {clock(item.start)}
                </button>
              )}
            </li>
          ))}
        </ol>
      </details>
    </section>
  );
}
