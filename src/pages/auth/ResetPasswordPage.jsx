import { useState } from 'react';
import { Link } from 'react-router-dom';
import Button from '../../components/ui/Button.jsx';
import Field from '../../components/ui/Field.jsx';
import { useAuth } from '../../state/AuthProvider.jsx';
import { validateResetPassword } from '../../utils/validation.js';

export default function ResetPasswordPage() {
  const { resetPassword } = useAuth();
  const [values, setValues] = useState({ password: '', confirm: '' });
  const [errors, setErrors] = useState({});
  const [done, setDone] = useState(false);

  const set = (key, value) => setValues((current) => ({ ...current, [key]: value }));

  const submit = (event) => {
    event.preventDefault();
    const result = validateResetPassword(values);
    setErrors(result.errors);
    if (!result.valid) return;
    resetPassword(values.password);
    setDone(true);
  };

  if (done) {
    return (
      <div className="container section auth-page">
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
    <div className="container section auth-page">
      <div className="auth-card stack">
        <p className="eyebrow">Secure recovery</p>
        <h1>Set a new password</h1>
        <p>Set a new password for your RentSafe account.</p>

        <form className="stack" onSubmit={submit} noValidate>
          <Field label="New password" htmlFor="reset-password" hint="Use at least 12 characters; avoid your name or phone number." error={errors.password}>
            <input id="reset-password" type="password" value={values.password} onChange={(event) => set('password', event.target.value)} />
          </Field>
          <Field label="Confirm password" htmlFor="reset-confirm" hint="Both passwords must match." error={errors.confirm}>
            <input id="reset-confirm" type="password" value={values.confirm} onChange={(event) => set('confirm', event.target.value)} />
          </Field>
          <Button type="submit">Save new password</Button>
          <p><Link to="/login">Back to log in</Link></p>
        </form>
      </div>
    </div>
  );
}
