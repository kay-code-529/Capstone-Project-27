import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import Button from '../../components/ui/Button.jsx';
import Field from '../../components/ui/Field.jsx';
import DemoRoleSwitcher from '../../components/auth/DemoRoleSwitcher.jsx';
import { DEMO_CREDENTIALS } from '../../data/seed.js';
import { authErrorMessage, authFieldErrors, useAuth } from '../../features/auth/useAuth.js';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [role, setRole] = useState('renter');
  const [email, setEmail] = useState(DEMO_CREDENTIALS.renter.email);
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const selectRole = (nextRole) => {
    setRole(nextRole);
    setEmail(DEMO_CREDENTIALS[nextRole]?.email || '');
    setPassword('');
    setErrors({});
    setFormError('');
  };

  const submit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setErrors({});
    setFormError('');

    try {
      await login({ email, password });
      const from = location.state?.from;
      navigate(from && from !== '/login' ? from : '/browse', { replace: true });
    } catch (error) {
      const fieldErrors = authFieldErrors(error);
      setErrors({ email: fieldErrors.email, password: fieldErrors.password });
      setFormError(authErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container section auth-page">
      <div className="auth-card stack">
        <header className="stack">
          <p className="eyebrow">RentSafe Ghana</p>
          <h1>Sign in to access your verified rental account</h1>
          <p className="auth-card__notice"><strong>Prototype Environment</strong> — This is a prototype. No real accounts are created. Verified indicators represent simulated safety scoring.</p>
        </header>

        <form className="stack" onSubmit={submit} noValidate>
          {formError && <p className="auth-card__notice" role="alert">{formError}</p>}
          <Field label="Email address" htmlFor="login-email" error={errors.email}>
            <input id="login-email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
          </Field>
          <Field label="Password" htmlFor="login-password" error={errors.password}>
            <input id="login-password" type="password" value={password} onChange={(event) => setPassword(event.target.value)} required />
          </Field>
          <div className="cluster auth-card__row">
            <Link to="/forgot-password">Forgot password?</Link>
          </div>
          <Button type="submit" loading={submitting}>Log in</Button>
          <p>Don&apos;t have an account? <Link to="/signup">Sign up</Link></p>
        </form>

        <DemoRoleSwitcher role={role} onSelect={selectRole} />
      </div>
    </div>
  );
}
