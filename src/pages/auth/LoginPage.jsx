import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { LockKeyhole, Mail, ShieldCheck } from 'lucide-react';
import { DASHBOARD_PATH } from '../../components/layout/paths.js';
import Button from '../../components/ui/Button.jsx';
import Field from '../../components/ui/Field.jsx';
import IconInput from '../../components/ui/IconInput.jsx';
import { authErrorMessage, authFieldErrors, useAuth } from '../../features/auth/useAuth.js';

function homeFor(role) {
  const name = String(role || '').toLowerCase();
  return name === 'renter' ? '/browse' : DASHBOARD_PATH[name] || '/browse';
}

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setErrors({});
    setFormError('');

    try {
      const result = await login({ email, password });
      const from = location.state?.from;
      navigate(from && from !== '/login' ? from : homeFor(result?.user?.role), { replace: true });
    } catch (error) {
      const fieldErrors = authFieldErrors(error);
      setErrors({ email: fieldErrors.email, password: fieldErrors.password });
      setFormError(authErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="section auth-page auth-page--narrow">
      <div className="auth-card stack">
        <header className="auth-card__brand">
          <ShieldCheck size={40} aria-hidden="true" />
          <p className="eyebrow">RentSafe Ghana</p>
          <h1>Sign in to your account</h1>
        </header>

        <form className="stack" onSubmit={submit} noValidate>
          {formError && <p className="auth-card__notice" role="alert">{formError}</p>}
          <Field label="Email address" htmlFor="login-email" error={errors.email}>
            <IconInput icon={Mail} type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
          </Field>
          <Field label="Password" htmlFor="login-password" error={errors.password}>
            <IconInput icon={LockKeyhole} reveal type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required />
          </Field>
          <p className="auth-card__row"><Link to="/forgot-password">Forgot password?</Link></p>
          <Button type="submit" loading={submitting}>Log in</Button>
          <p>Don&apos;t have an account? <Link to="/signup">Sign up</Link></p>
        </form>
      </div>
    </div>
  );
}
