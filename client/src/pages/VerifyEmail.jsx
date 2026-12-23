import { useState } from 'react';
import { Link } from 'react-router-dom';
import AuthLayout from '../components/voyages/AuthLayout';
import { FieldError } from '../components/UI';
import api, { getApiError } from '../api/client';
import { useAuth } from '../context/AuthContext';
import useLinkToken from '../hooks/useLinkToken';

export default function VerifyEmail() {
  const token = useLinkToken();
  const { user, isAuthenticated, refreshUser } = useAuth();
  const [status, setStatus] = useState(token ? 'ready' : 'resend');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);

  // A click is needed because some mail scanners open links and would use up the token.
  const confirm = async () => {
    setBusy(true);
    setError('');
    try {
      await api.post('/auth/verify-email', { token });
      setStatus('done');
      if (isAuthenticated) refreshUser();
    } catch (requestError) {
      setError(getApiError(requestError).message);
      setStatus('resend');
    } finally {
      setBusy(false);
    }
  };

  const resend = async (event) => {
    event.preventDefault();
    const address = (email || user?.email || '').trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) {
      setError('Enter a valid email address.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const { data } = await api.post('/auth/resend-verification', { email: address });
      setMessage(data.message);
      setStatus('sent');
    } catch (requestError) {
      setError(getApiError(requestError).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout
      eyebrow="Your account"
      title={status === 'done' ? 'You’re all set' : 'Confirm your email'}
      intro={status === 'done' ? 'Your email address is confirmed.' : 'One quick step before your first booking.'}
      image="/images/hunza-valley.jpg"
      postcardSlug="hunza"
    >
      {status === 'ready' && (
        <button className="vx-btn vx-btn-primary vx-btn-block" type="button" onClick={confirm} disabled={busy}>
          {busy ? 'One moment…' : 'Confirm My Email'}
        </button>
      )}
      {status === 'done' && (
        <Link className="vx-btn vx-btn-primary vx-btn-block" to={isAuthenticated ? '/my-voyages' : '/login'}>
          {isAuthenticated ? 'Open My Voyages' : 'Sign In'}
        </Link>
      )}
      {status === 'sent' && (
        <div className="vx-notice-card" role="status">
          <strong>Check your inbox</strong>
          <p>{message} Look in your spam folder too.</p>
        </div>
      )}
      {status === 'resend' && (
        <form onSubmit={resend} className="vx-form" noValidate>
          <label className="vx-field">
            <span>Email address</span>
            <input
              type="email"
              value={email || user?.email || ''}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
            />
            <FieldError>{error}</FieldError>
          </label>
          <button className="vx-btn vx-btn-primary vx-btn-block" type="submit" disabled={busy}>
            {busy ? 'One moment…' : 'Send a New Link'}
          </button>
        </form>
      )}
    </AuthLayout>
  );
}
