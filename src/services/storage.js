export const STATE_KEY = 'rentsafe.demo.v1';

function hasStorage() {
  return typeof window !== 'undefined' && !!window.localStorage;
}

function read(key) {
  if (!hasStorage()) return null;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function write(key, value) {
  if (!hasStorage()) return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage can be unavailable or full; the in-memory state remains usable.
  }
}

function remove(key) {
  if (!hasStorage()) return;
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Ignore storage failures; this is a demonstration environment.
  }
}

export function loadState() {
  return read(STATE_KEY);
}

export function saveState(state) {
  write(STATE_KEY, state);
}

export function resetState() {
  remove(STATE_KEY);
}
