import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAskLandlord } from '../../features/viewingRequests/useAskLandlord.js';
import { useAuth } from '../../state/AuthProvider.jsx';
import ActionError from '../ui/ActionError.jsx';
import Button from '../ui/Button.jsx';
import Field from '../ui/Field.jsx';
import Modal from '../ui/Modal.jsx';

export default function AskLandlordModal({ open, onClose, property }) {
  const { session } = useAuth();
  const ask = useAskLandlord();
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const canAsk = session.signedIn && session.role === 'renter';

  const close = () => {
    setMessage('');
    setError('');
    ask.reset();
    onClose();
  };

  const submit = (event) => {
    event.preventDefault();
    if (message.trim().length < 5) {
      setError('Write a question of at least 5 characters.');
      return;
    }
    setError('');
    ask.mutate({ propertyId: property.id, message: message.trim() });
  };

  return (
    <Modal open={open} onClose={close} title="Ask landlord a question">
      {!canAsk && (
        <div className="stack">
          <p>Sign in with a renter account to ask about this home.</p>
          <div><Link className="btn btn--primary" to="/login" state={{ from: `/property/${property.id}` }}>Sign in</Link></div>
        </div>
      )}
      {canAsk && ask.isSuccess && (
        <div className="stack" role="status">
          <p><strong>Question sent.</strong> The landlord can reply to {session.email}.</p>
          <div><Button onClick={close}>Back to listing</Button></div>
        </div>
      )}
      {canAsk && !ask.isSuccess && (
        <form className="stack" onSubmit={submit} noValidate>
          <Field label="Your question" htmlFor="ask-message" hint="Up to 400 characters. Do not share passwords or ID numbers." error={error}>
            <textarea id="ask-message" maxLength={400} value={message} onChange={(event) => setMessage(event.target.value)} />
          </Field>
          <p className="form-note">Your name and email ({session.email}) are shared with the landlord so they can reply.</p>
          <ActionError error={ask.error} />
          <Button type="submit" loading={ask.isPending}>Send question</Button>
        </form>
      )}
    </Modal>
  );
}
