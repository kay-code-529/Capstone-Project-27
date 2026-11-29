import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Button from '../../components/ui/Button.jsx';
import Field from '../../components/ui/Field.jsx';
import DemoRoleSwitcher from '../../components/auth/DemoRoleSwitcher.jsx';
import { DEMO_CREDENTIALS } from '../../data/seed.js';
import { useAuth } from '../../state/AuthProvider.jsx';

export default function LoginPage() {
  const { session, signIn } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState(DEMO_CREDENTIALS[session.role]?.email || '');
  const [password, setPassword] = useState('Password123!');
  const [remember, setRemember] = useState(false);

  useEffect(() => {
    setEmail(DEMO_CREDENTIALS[session.role]?.email || '');
  }, [session.role]);

  const submit = (event) => {
    event.preventDefault();
    const credentials = DEMO_CREDENTIALS[session.role] || DEMO_CREDENTIALS.renter;
    signIn({ email, role: session.role, name: credentials.name, remember });
    navigate('/browse');
  };

  return (
    <div className="container section auth-page">
      <div className="auth-card stack">
        <header className="stack">
          <p className="eyebrow">RentSafe Ghana</p>
          <h1>Sign in to access your verified rental account</h1>
          <p className="auth-card__notice"><strong>Prototype Environment</strong> — This is a prototype. No real accounts are created. Verified indicators represent simulated safety scoring.</p>
        </header>

        <form className="stack" onSubmit={submit}>
          <Field label="Email address" htmlFor="login-email">
            <input id="login-email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
          </Field>
          <Field label="Password" htmlFor="login-password">
            <input id="login-password" type="password" value={password} onChange={(event) => setPassword(event.target.value)} required />
          </Field>
          <div className="cluster auth-card__row">
            <label className="checkbox"><input type="checkbox" checked={remember} onChange={(event) => setRemember(event.target.checked)} /> Remember me</label>
            <Link to="/forgot-password">Forgot password?</Link>
          </div>
          <Button type="submit">Log in</Button>
          <p>Don&apos;t have an account? <Link to="/signup">Sign up</Link></p>
        </form>

        <DemoRoleSwitcher />
      </div>
    </div>
  );
}
