import { useState } from 'react';
import { Link } from 'react-router-dom';
import Button from '../../components/ui/Button.jsx';
import Field from '../../components/ui/Field.jsx';

export default function SignupPage() {
  const [submitted, setSubmitted] = useState(false);
  const [values, setValues] = useState({
    accountType: 'Renter',
    name: '',
    email: '',
    phone: '',
    password: '',
    confirm: '',
    terms: false,
  });

  const set = (key, value) => setValues((current) => ({ ...current, [key]: value }));

  if (submitted) {
    return (
      <div className="container section auth-page">
        <div className="auth-card stack" role="status">
          <p className="eyebrow">Account ready</p>
          <h1>Welcome, Ama</h1>
          <p>Your demo renter account has been created. You can now sign in.</p>
          <Link className="btn btn--primary" to="/login">Sign in</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="container section auth-page">
      <div className="auth-card stack">
        <header className="stack">
          <p className="eyebrow">Create your account</p>
          <h1>Sign in to manage your verified rental journey.</h1>
          <p className="form-note">Identity checks happen separately. Signing up does not create a verified badge.</p>
        </header>

        <form className="stack" onSubmit={(event) => { event.preventDefault(); setSubmitted(true); }}>
          <Field label="Account type" htmlFor="signup-type">
            <select id="signup-type" value={values.accountType} onChange={(event) => set('accountType', event.target.value)}>
              <option>Renter</option>
              <option>Landlord</option>
            </select>
          </Field>
          <Field label="Full name" htmlFor="signup-name"><input id="signup-name" value={values.name} onChange={(event) => set('name', event.target.value)} required /></Field>
          <Field label="Email address" htmlFor="signup-email"><input id="signup-email" type="email" value={values.email} onChange={(event) => set('email', event.target.value)} required /></Field>
          <Field label="Phone number" htmlFor="signup-phone"><input id="signup-phone" value={values.phone} onChange={(event) => set('phone', event.target.value)} /></Field>
          <Field label="Password" htmlFor="signup-password"><input id="signup-password" type="password" value={values.password} onChange={(event) => set('password', event.target.value)} required /></Field>
          <Field label="Confirm password" htmlFor="signup-confirm"><input id="signup-confirm" type="password" value={values.confirm} onChange={(event) => set('confirm', event.target.value)} required /></Field>
          <label className="checkbox"><input type="checkbox" checked={values.terms} onChange={(event) => set('terms', event.target.checked)} required /> By creating an account, you agree to the Terms and Privacy Policy.</label>
          <Button type="submit">Create account</Button>
          <p>Already have an account? <Link to="/login">Sign in</Link></p>
        </form>
      </div>
    </div>
  );
}
