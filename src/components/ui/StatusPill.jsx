const STATUS = {
  draft: { label: 'Draft', tone: 'neutral' },
  submitted: { label: 'Submitted', tone: 'blue' },
  resubmitted: { label: 'Resubmitted', tone: 'blue' },
  inspection_scheduled: { label: 'Inspection scheduled', tone: 'blue' },
  inspection_complete: { label: 'Awaiting admin review', tone: 'amber' },
  changes_requested: { label: 'Changes requested', tone: 'amber' },
  verified: { label: 'Verified', tone: 'green' },
  rejected: { label: 'Not published', tone: 'red' },
};

export default function StatusPill({ status, className = '' }) {
  const config = STATUS[status] || { label: status, tone: 'neutral' };
  return (
    <span
      className={`status-pill status-pill--${config.tone} ${className}`.trim()}
      data-status={status}
    >
      {config.label}
    </span>
  );
}
