export default function ErrorState({ title, body, retry, className = '' }) {
  return (
    <div className={`error-state ${className}`.trim()} role="alert">
      <h2>{title}</h2>
      {body && <p>{body}</p>}
      {retry && <div className="error-state__action">{retry}</div>}
    </div>
  );
}
