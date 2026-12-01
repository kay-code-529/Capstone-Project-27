export default function EmptyState({ title, body, action, icon, className = '' }) {
  return (
    <div className={`empty-state ${className}`.trim()}>
      {icon && <div className="empty-state__icon" aria-hidden="true">{icon}</div>}
      <h2>{title}</h2>
      {body && <p>{body}</p>}
      {action && <div className="empty-state__action">{action}</div>}
    </div>
  );
}
