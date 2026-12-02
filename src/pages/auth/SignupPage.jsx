import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Button from '../../components/ui/Button.jsx';
import Field from '../../components/ui/Field.jsx';
import { authErrorMessage, authFieldErrors, useAuth } from '../../features/auth/useAuth.js';

export default function SignupPage() {
  const { register } = useAuth();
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
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const set = (key, value) => setValues((current) => ({ ...current, [key]: value }));
  const apiRole = useMemo(
    () => (values.accountType === 'Landlord' ? 'LANDLORD' : 'RENTER'),
    [values.accountType],
  );

  const submit = async (event) => {
    event.preventDefault();
    setErrors({});
    setFormError('');

    if (!values.terms) {
      setFormError('TERMS_REQUIRED: Accept the Terms and Privacy Policy to continue.');
      return;
    }

    setSubmitting(true);

    try {
      await register({
        fullName: values.name,
        email: values.email,
        phone: values.phone || undefined,
        password: values.password,
        confirmPassword: values.confirm,
        role: apiRole,
      });
      setSubmitted(true);
    } catch (error) {
      const fieldErrors = authFieldErrors(error);
      setErrors({
        name: fieldErrors.fullName,
        email: fieldErrors.email,
        phone: fieldErrors.phone,
        password: fieldErrors.password,
        confirm: fieldErrors.confirmPassword,
      });
      setFormError(authErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="container section auth-page">
        <div className="auth-card stack" role="status">
          <p className="eyebrow">Account ready</p>
          <h1>Your account has been created</h1>
          <p>Sign in with your email and password to continue.</p>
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

        <form className="stack" onSubmit={submit} noValidate>
          {formError && <p className="auth-card__notice" role="alert">{formError}</p>}
          <Field label="Account type" htmlFor="signup-type">
            <select id="signup-type" value={values.accountType} onChange={(event) => set('accountType', event.target.value)}>
              <option>Renter</option>
              <option>Landlord</option>
            </select>
          </Field>
          <Field label="Full name" htmlFor="signup-name" error={errors.name}>
            <input id="signup-name" value={values.name} onChange={(event) => set('name', event.target.value)} required />
          </Field>
          <Field label="Email address" htmlFor="signup-email" error={errors.email}>
            <input id="signup-email" type="email" value={values.email} onChange={(event) => set('email', event.target.value)} required />
          </Field>
          <Field label="Phone number" htmlFor="signup-phone" error={errors.phone}>
            <input id="signup-phone" value={values.phone} onChange={(event) => set('phone', event.target.value)} />
          </Field>
          <Field label="Password" htmlFor="signup-password" error={errors.password} hint="Use 8–128 characters with at least one letter and one number.">
            <input id="signup-password" type="password" value={values.password} onChange={(event) => set('password', event.target.value)} required />
          </Field>
          <Field label="Confirm password" htmlFor="signup-confirm" error={errors.confirm}>
            <input id="signup-confirm" type="password" value={values.confirm} onChange={(event) => set('confirm', event.target.value)} required />
          </Field>
          <label className="checkbox"><input type="checkbox" checked={values.terms} onChange={(event) => set('terms', event.target.checked)} required /> By creating an account, you agree to the Terms and Privacy Policy.</label>
          <Button type="submit" loading={submitting}>Create account</Button>
          <p>Already have an account? <Link to="/login">Sign in</Link></p>
        </form>
      </div>
    </div>
  );
}
