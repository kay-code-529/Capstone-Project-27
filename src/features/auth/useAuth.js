export { useAuth } from '../../state/AuthProvider.jsx';

// Map API validation details onto form field names, keeping the server code
// visible so the UI never hides why a request failed.
export function authFieldErrors(error) {
  const details = Array.isArray(error?.details) ? error.details : [];
  const code = error?.code || 'REQUEST_FAILED';
  const errors = {};
  for (const detail of details) {
    if (!detail?.field) continue;
    errors[detail.field] = `${code}: ${detail.message}`;
  }
  return errors;
}

export function authErrorMessage(error) {
  if (!error) return '';
  const code = error?.code || 'REQUEST_FAILED';
  const message = error?.message || 'Something went wrong. Please try again.';
  return `${code} — ${message}`;
}
