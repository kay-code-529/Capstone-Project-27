import { useState } from 'react';
import DashboardLayout from '../../components/layout/DashboardLayout.jsx';
import SidePanel from '../../components/layout/SidePanel.jsx';
import ActionError from '../../components/ui/ActionError.jsx';
import Button from '../../components/ui/Button.jsx';
import Field from '../../components/ui/Field.jsx';
import QueryState from '../../components/ui/QueryState.jsx';
import { VIEWING_TIMES, viewingLabel } from '../../features/viewingRequests/labels.js';
import {
  useCancelRequest,
  useRescheduleRequest,
  useViewingRequests,
} from '../../features/viewingRequests/useViewingRequests.js';
import { validateViewingRequest } from '../../utils/validation.js';

const CLOSED = ['cancelled', 'declined'];

function RequestCard({ request }) {
  const [form, setForm] = useState(null);
  const [dateError, setDateError] = useState('');
  const reschedule = useRescheduleRequest();
  const cancel = useCancelRequest();
  const closed = CLOSED.includes(request.status);

  const submit = (event) => {
    event.preventDefault();
    const { errors } = validateViewingRequest({ date: form.date, phone: request.phone });
    setDateError(errors.date || '');
    if (errors.date) return;
    reschedule.mutate(
      { id: request.id, preferredDate: form.date, preferredTime: form.time },
      { onSuccess: () => setForm(null) },
    );
  };

  return (
    <li className="card stack">
      <div className="status-card"><strong>{viewingLabel(request.status)}</strong></div>
      <strong>{request.property?.title ?? 'Listing unavailable'}</strong>
      <p>{request.preferredDate} · {request.preferredTime} (Ghana time)</p>
      <ActionError error={reschedule.error || cancel.error} />
      {!closed && (
        <div className="cluster">
          <Button
            variant="secondary"
            onClick={() => setForm({ date: request.preferredDate, time: request.preferredTime })}
          >
            Reschedule viewing
          </Button>
          <Button variant="ghost" loading={cancel.isPending} onClick={() => cancel.mutate({ id: request.id })}>
            Cancel viewing
          </Button>
        </div>
      )}
      {!closed && form && (
        <form className="stack" onSubmit={submit} noValidate>
          <Field label="Preferred date" htmlFor={`reschedule-date-${request.id}`} error={dateError}>
            <input
              id={`reschedule-date-${request.id}`}
              type="date"
              value={form.date}
              onChange={(event) => setForm({ ...form, date: event.target.value })}
            />
          </Field>
          <Field label="Preferred time" htmlFor={`reschedule-time-${request.id}`}>
            <select
              id={`reschedule-time-${request.id}`}
              value={form.time}
              onChange={(event) => setForm({ ...form, time: event.target.value })}
            >
              {!VIEWING_TIMES.some(({ value }) => value === form.time) && (
                <option value={form.time}>{form.time}</option>
              )}
              {VIEWING_TIMES.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
            </select>
          </Field>
          <Button type="submit" loading={reschedule.isPending}>Save changes</Button>
        </form>
      )}
    </li>
  );
}

export default function RequestsPage() {
  const requests = useViewingRequests();

  return (
    <DashboardLayout
      role="renter"
      eyebrow="Renter / Viewings"
      title="My viewing requests"
      lead="Keep track of appointments and landlord responses."
      aside={<SidePanel title="What happens next" lines={['The landlord confirms or declines your preferred time.', 'You can reschedule or cancel an open request.', 'Do not pay a fee merely to view the property.']} />}
    >
      <QueryState query={requests} label="viewing requests">
        {({ data }) => (
          <ul className="stack plain-list">
            {data.map((request) => <RequestCard key={request.id} request={request} />)}
            {data.length === 0 && <li className="card">No viewing requests yet.</li>}
          </ul>
        )}
      </QueryState>
    </DashboardLayout>
  );
}
