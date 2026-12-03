// Where the app keeps its data.
//   browser (default for now): everything is saved in this browser's storage.
//   api: the Express server and PostgreSQL, set with VITE_DATA_SOURCE=api.
export const DATA_SOURCE = import.meta.env?.VITE_DATA_SOURCE === 'api' ? 'api' : 'browser';
export const USES_BROWSER_STORAGE = DATA_SOURCE === 'browser';

let backend = null;

/** The in-page backend, loaded the first time it is needed. */
export async function getBrowserBackend() {
  if (!backend) {
    backend = import('./backend.js').then(({ createBrowserBackend }) => createBrowserBackend());
  }
  return backend;
}
