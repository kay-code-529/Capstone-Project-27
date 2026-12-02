import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { LockKeyhole } from 'lucide-react';
import Button from '../../components/ui/Button.jsx';
import Field from '../../components/ui/Field.jsx';
import IconInput from '../../components/ui/IconInput.jsx';
import { authErrorMessage, authFieldErrors, useAuth } from '../../features/auth/useAuth.js';
import { validateResetPassword } from '../../utils/validation.js';

export default function ResetPasswordPage() {
  const { resetPassword } = useAuth();
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const [values, setValues] = useState({ password: '', confirm: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  const set = (key, value) => setValues((current) => ({ ...current, [key]: value }));

  const submit = async (event) => {
    event.preventDefault();
    const result = validateResetPassword(values);
    setErrors(result.errors);
    setFormError('');
    if (!result.valid) return;

    if (!token) {
      setFormError('RESET_EXPIRED — This reset link is invalid or has expired. Request a new one.');
      return;
    }

    setSubmitting(true);
    try {
      await resetPassword({
        token,
        password: values.password,
        confirmPassword: values.confirm,
      });
      setDone(true);
    } catch (error) {
      const fieldErrors = authFieldErrors(error);
      setErrors({ password: fieldErrors.password, confirm: fieldErrors.confirmPassword });
      setFormError(authErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  if (done) {
    return (
      <div className="section auth-page auth-page--narrow">
        <div className="auth-card stack" role="status">
          <p className="eyebrow">Password updated</p>
          <h1>Your password has been changed</h1>
          <p>Your password has been changed. Sign in again using your new password.</p>
          <p className="form-note">Do not share your new password. Never share passwords, reset links or full ID details in messages.</p>
          <Link className="btn btn--primary" to="/login">Back to log in</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="section auth-page auth-page--narrow">
      <div className="auth-card stack">
        <p className="eyebrow">Secure recovery</p>
        <h1>Set a new password</h1>
        <p>Set a new password for your RentSafe account.</p>

        <form className="stack" onSubmit={submit} noValidate>
          {formError && <p className="auth-card__notice" role="alert">{formError}</p>}
          <Field label="New password" htmlFor="reset-password" hint="Use at least 12 characters; avoid your name or phone number." error={errors.password}>
            <IconInput icon={LockKeyhole} reveal autoComplete="new-password" type="password" value={values.password} onChange={(event) => set('password', event.target.value)} />
          </Field>
          <Field label="Confirm password" htmlFor="reset-confirm" hint="Both passwords must match." error={errors.confirm}>
            <IconInput icon={LockKeyhole} reveal autoComplete="new-password" type="password" value={values.confirm} onChange={(event) => set('confirm', event.target.value)} />
          </Field>
          <Button type="submit" loading={submitting}>Save new password</Button>
          <p><Link to="/login">Back to log in</Link></p>
        </form>
      </div>
    </div>
  );
}
