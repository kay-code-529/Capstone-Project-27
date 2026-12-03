// Stands in for the server's database modules in the browser build. The
// services the page runs are built from browser models (src/local/localDb.js),
// so nothing in the page should ever reach this.
const unavailable = () => {
  throw new Error('The database is not available in browser storage mode.');
};

export default new Proxy({}, { get: unavailable });
export const getSequelize = unavailable;
