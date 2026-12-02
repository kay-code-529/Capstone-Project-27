export function readCsrfToken() {
  if (typeof document === 'undefined' || !document.cookie) return null;
  const prefix = 'XSRF-TOKEN=';
  const entry = document.cookie
    .split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(prefix));
  if (!entry) return null;
  try {
    return decodeURIComponent(entry.slice(prefix.length));
  } catch {
    return entry.slice(prefix.length);
  }
}

export function csrfHeaders() {
  const token = readCsrfToken();
  return token ? { 'X-XSRF-TOKEN': token } : undefined;
}
