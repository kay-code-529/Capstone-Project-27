// Remembers, for this browser tab only, that the opening intro has played.
// Kept here with the other browser-storage code; the value is a plain "1".
export const INTRO_SEEN_KEY = 'rentsafe.intro.seen';

/** True when the intro already played in this tab, or when storage is blocked. */
export function hasSeenIntro(storage = globalThis.sessionStorage) {
  try {
    return Boolean(storage.getItem(INTRO_SEEN_KEY));
  } catch {
    return true;
  }
}

/** Records that the intro played. Blocked storage is ignored: the intro is harmless to repeat. */
export function markIntroSeen(storage = globalThis.sessionStorage) {
  try {
    storage.setItem(INTRO_SEEN_KEY, '1');
  } catch {
    // Nothing to do: storage is unavailable in this browser.
  }
}
