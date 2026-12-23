import { useState } from 'react';
import { Link } from 'react-router-dom';
import AuthLayout from '../components/voyages/AuthLayout';
import { FieldError } from '../components/UI';
import api, { getApiError } from '../api/client';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [sent, setSent] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Enter a valid email address.');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const { data } = await api.post('/auth/forgot-password', { email: email.trim() });
      setSent(data.message);
    } catch (requestError) {
      setError(getApiError(requestError).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      eyebrow="Account help"
      title="Forgot your password?"
      intro="It happens to the best travellers. We’ll email you a link to choose a new one."
      image="/images/greek-islands.jpg"
      postcardSlug="greek-islands"
    >
      {sent ? (
        <div className="vx-notice-card" role="status">
          <strong>Check your inbox</strong>
          <p>{sent} Look in your spam folder too.</p>
        </div>
      ) : (
        <form onSubmit={submit} className="vx-form" noValidate>
          <label className="vx-field">
            <span>Email address</span>
            <input
              name="email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
            />
            <FieldError>{error}</FieldError>
          </label>
          <button className="vx-btn vx-btn-primary vx-btn-block" type="submit" disabled={submitting}>
            {submitting ? 'One moment…' : 'Send Reset Link'}
          </button>
        </form>
      )}
      <p className="vx-auth-switch">
        <Link to="/login">Back to sign in</Link> · <Link to="/contact">Contact us</Link>
      </p>
    </AuthLayout>
  );
}
