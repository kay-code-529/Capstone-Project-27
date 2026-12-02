import { authErrorMessage } from '../../features/auth/useAuth.js';

/** Announces a failed API action, including the fields the server refused. */
export default function ActionError({ error }) {
  if (!error) return null;
  const details = Array.isArray(error.details) ? error.details : [];
  return (
    <div className="inline-alert" role="alert">
      <p>{authErrorMessage(error)}</p>
      {details.length > 0 && (
        <ul>{details.map((detail) => <li key={detail.field}>{detail.message}</li>)}</ul>
      )}
    </div>
  );
}
