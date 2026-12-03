import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail } from 'lucide-react';
import Button from '../../components/ui/Button.jsx';
import Field from '../../components/ui/Field.jsx';
import IconInput from '../../components/ui/IconInput.jsx';
import { authErrorMessage, authFieldErrors, useAuth } from '../../features/auth/useAuth.js';
import { USES_BROWSER_STORAGE } from '../../local/mode.js';

export default function ForgotPasswordPage() {
  const { requestReset } = useAuth();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [resetPath, setResetPath] = useState(null);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setErrors({});
    setFormError('');

    try {
      const result = await requestReset(email);
      setResetPath(result?.resetPath ?? null);
      setSent(true);
    } catch (error) {
      const fieldErrors = authFieldErrors(error);
      setErrors({ email: fieldErrors.email });
      setFormError(authErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  if (sent && USES_BROWSER_STORAGE) {
    return (
      <div className="section auth-page auth-page--narrow">
        <div className="auth-card stack" role="status">
          <p className="eyebrow">Saved in this browser only</p>
          <h1>Reset your password here</h1>
          <p>Email cannot be sent while RentSafe stores data in this browser, so the reset link is shown on screen instead.</p>
          {resetPath ? (
            <p className="form-note">This link works once and expires in one hour.</p>
          ) : (
            <p>No account in this browser uses {email}. Check the address, or create an account.</p>
          )}
          <div className="cluster">
            {resetPath && <Link className="btn btn--primary" to={resetPath}>Choose a new password</Link>}
            <Link className="btn btn--secondary" to="/login">Back to log in</Link>
          </div>
        </div>
      </div>
    );
  }

  if (sent) {
    return (
      <div className="section auth-page auth-page--narrow">
        <div className="auth-card stack" role="status">
          <p className="eyebrow">Check your inbox</p>
          <h1>Password reset instructions sent</h1>
          <p>If an account matches {email}, a password reset link has been sent.</p>
          <p>Open the latest RentSafe email and follow its reset link.</p>
          <p className="form-note">Check your spam folder if you cannot see it. This reset link is single-use. Request a new one if it has expired.</p>
          <div className="cluster">
            <Link className="btn btn--primary" to="/login">Back to log in</Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="section auth-page auth-page--narrow">
      <div className="auth-card stack">
        <p className="eyebrow">Secure recovery</p>
        <h1>Forgot your password?</h1>
        <p>Enter your email and we&apos;ll help you get back to your account.</p>
        <form className="stack" onSubmit={submit} noValidate>
          {formError && <p className="auth-card__notice" role="alert">{formError}</p>}
          <Field label="Email address" htmlFor="forgot-email" error={errors.email}>
            <IconInput icon={Mail} autoComplete="email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
          </Field>
          <Button type="submit" loading={submitting}>Send reset link</Button>
          <p><Link to="/login">Back to log in</Link></p>
        </form>
      </div>
    </div>
  );
}
