import { useEffect, useState } from 'react';
import Button from '../ui/Button.jsx';
import Field from '../ui/Field.jsx';
import Modal from '../ui/Modal.jsx';
import { useAuth } from '../../state/AuthProvider.jsx';
import { useViewingRequest } from '../../features/viewingRequests/useViewingRequest.js';
import { validateViewingRequest } from '../../utils/validation.js';

const EMPTY_VALUES = {
  date: '',
  time: '10:00',
  message: '',
  phone: '',
};

const TIME_OPTIONS = [
  { value: '10:00', label: '10:00 AM – 11:00 AM' },
  { value: '14:00', label: '2:00 PM – 3:00 PM GMT' },
  { value: '09:00', label: '9:00 AM – 10:00 AM' },
];

function formatSubmitError(error) {
  if (!error) return 'The viewing request could not be sent. Please try again.';
  return `${error.code || 'REQUEST_FAILED'} — ${error.message || 'Please try again.'}`;
}

export default function ViewingRequestModal({ open, onClose, property }) {
  const { session } = useAuth();
  const viewingRequest = useViewingRequest();
  const [values, setValues] = useState(EMPTY_VALUES);
  const [errors, setErrors] = useState({});
  const [attempted, setAttempted] = useState(false);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    setValues(EMPTY_VALUES);
    setErrors({});
    setAttempted(false);
    setSent(false);
  }, [property.id]);

  const set = (key, value) => setValues((current) => ({ ...current, [key]: value }));

  const close = () => {
    setValues(EMPTY_VALUES);
    setErrors({});
    setAttempted(false);
    setSent(false);
    onClose();
  };

  const submit = async (event) => {
    event.preventDefault();
    const result = validateViewingRequest(values);
    setErrors(result.errors);
    setAttempted(true);

    if (!result.valid) {
      setSent(false);
      return;
    }
    if (!session.signedIn || session.role !== 'renter') {
      setErrors({ role: 'Sign in as the Renter demo role to send a viewing request.' });
      setSent(false);
      return;
    }

    try {
      await viewingRequest.mutateAsync({
        propertyId: property.id,
        preferredDate: values.date,
        preferredTime: values.time,
        phone: values.phone.replace(/[\s-]/g, ''),
        message: values.message,
      });
      setSent(true);
    } catch (error) {
      setErrors({ submit: formatSubmitError(error) });
      setSent(false);
    }
  };

  return (
    <Modal open={open} onClose={close} title={sent ? 'Viewing request sent' : 'Request a viewing'}>
      {sent ? (
        <div className="stack">
          <p>Choose a time to see the apartment before making any commitment.</p>
          <p>{property.landlord?.name} will review your preferred time. Your appointment is not confirmed yet.</p>
          <p className="form-note">A request is not a confirmed appointment.</p>
          <Button onClick={close}>Back to rental summary</Button>
        </div>
      ) : (
        <form className="stack viewing-form" onSubmit={submit} noValidate>
          <p>Choose a time to see the apartment before making any commitment.</p>
          <p className="form-note">{property.landlord?.name} will review your preferred time. Your appointment is not confirmed yet.</p>

          {attempted && Object.values(errors).some(Boolean) && (
            <div className="form-alert" role="alert">
              <strong>Check your details</strong>
              <p>The viewing request has not been sent. Correct the highlighted fields, then send the request again.</p>
              <span>Your other details are preserved.</span>
              {errors.role && <p>{errors.role}</p>}
              {errors.submit && <p>{errors.submit}</p>}
            </div>
          )}

          <Field label="Preferred date" htmlFor="viewing-date" hint="Choose a date from tomorrow onwards." error={errors.date}>
            <input id="viewing-date" type="date" value={values.date} onChange={(event) => set('date', event.target.value)} />
          </Field>

          <Field label="Preferred time" htmlFor="viewing-time">
            <select id="viewing-time" value={values.time} onChange={(event) => set('time', event.target.value)}>
              {TIME_OPTIONS.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
            </select>
          </Field>

          <Field label="Message to landlord" htmlFor="viewing-message" hint="Up to 400 characters." error={errors.message}>
            <textarea
              id="viewing-message"
              maxLength={400}
              value={values.message}
              onChange={(event) => set('message', event.target.value)}
              placeholder="I would like to view the apartment and check the water supply."
            />
          </Field>
          <span className="character-count">{values.message.length}/400</span>

          <Field label="Contact phone" htmlFor="viewing-phone" hint="Used only to coordinate your viewing." error={errors.phone}>
            <input
              id="viewing-phone"
              type="tel"
              inputMode="numeric"
              value={values.phone}
              onChange={(event) => set('phone', event.target.value)}
              placeholder="0245550187"
            />
          </Field>

          <p className="form-note">Never share passwords or send a viewing fee.</p>
          <Button type="submit" loading={viewingRequest.isPending}>
            {viewingRequest.isPending ? 'Sending viewing request' : 'Send viewing request'}
          </Button>
        </form>
      )}
    </Modal>
  );
}
