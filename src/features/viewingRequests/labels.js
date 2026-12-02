const LABELS = {
  pending: 'Awaiting response • Not yet confirmed',
  rescheduled: 'Rescheduled • Awaiting response',
  confirmed: 'Confirmed • Meeting details available',
  declined: 'Declined',
  cancelled: 'Cancelled',
};

export function viewingLabel(status) {
  return LABELS[status] ?? status;
}

export const VIEWING_TIMES = [
  { value: '09:00', label: '9:00 AM – 10:00 AM' },
  { value: '10:00', label: '10:00 AM – 11:00 AM' },
  { value: '14:00', label: '2:00 PM – 3:00 PM' },
];
