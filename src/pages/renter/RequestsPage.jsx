import { useState } from 'react';
import DashboardLayout from '../../components/layout/DashboardLayout.jsx';
import Button from '../../components/ui/Button.jsx';
import Field from '../../components/ui/Field.jsx';
import { useAppData } from '../../state/AppDataProvider.jsx';
import A from '../../state/actions.js';
import { validateViewingRequest } from '../../utils/validation.js';

export default function RequestsPage() {
  const { state, dispatch } = useAppData();
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({ date: '', time: '10:00 AM – 11:00 AM', message: '', phone: '' });
  const [error, setError] = useState('');

  const openReschedule = (request) => {
    setEditingId(request.id);
    setForm({ date: request.date, time: request.time, message: request.message, phone: request.phone });
    setError('');
  };

  const submitReschedule = (event) => {
    event.preventDefault();
    const result = validateViewingRequest(form);
    if (!result.valid) {
      setError(result.errors.date || result.errors.phone || result.errors.message || 'Check your details.');
      return;
    }
    dispatch({ type: A['REQUEST/RESCHEDULE'], actorRole: 'renter', id: editingId, date: form.date, time: form.time });
    setEditingId(null);
    setError('');
  };

  return (
    <DashboardLayout role="renter" title="My viewing requests">
      <p>Keep track of appointments and landlord responses.</p>

      <ul className="stack" style={{ listStyle: 'none', padding: 0, margin: 0 }}>
        {state.viewingRequests.map((request) => {
          const property = state.properties.find((item) => item.id === request.propertyId);
          const active = editingId === request.id;
          return (
            <li key={request.id} className="card stack">
              <strong>{property?.title || request.propertyId}</strong>
              <p>{request.status === 'awaiting' ? 'Awaiting response • Not yet confirmed' : request.status === 'accepted' ? 'Confirmed • Meeting details available' : `Status: ${request.status}`}</p>
              <p>{request.date} · {request.time}</p>
              <div className="cluster">
                <Button variant="secondary" onClick={() => openReschedule(request)}>Reschedule viewing</Button>
                <Button variant="ghost" onClick={() => dispatch({ type: A['REQUEST/RESPOND'], actorRole: 'renter', id: request.id, decision: 'cancelled' })}>Cancel viewing</Button>
                <Button variant="ghost">Manage your visit</Button>
                <Button variant="ghost">Wrong address?</Button>
              </div>
              {active && (
                <form className="stack" onSubmit={submitReschedule}>
                  {error && <p className="field__error" role="alert">{error}</p>}
                  <Field label="Preferred date" htmlFor={`reschedule-date-${request.id}`}><input id={`reschedule-date-${request.id}`} type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></Field>
                  <Field label="Preferred time" htmlFor={`reschedule-time-${request.id}`}><input id={`reschedule-time-${request.id}`} value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })} /></Field>
                  <Button type="submit">Save changes</Button>
                </form>
              )}
            </li>
          );
        })}
        {state.viewingRequests.length === 0 && <li className="card">No viewing requests yet.</li>}
      </ul>
    </DashboardLayout>
  );
}
