import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getApiError } from '../api/client';
import { FieldError } from '../components/UI';
import { PASSWORD_HINT, passwordProblem } from '../utils/password';
import AuthLayout from '../components/voyages/AuthLayout';

// Development builds only; production builds leave these accounts out completely.
const DEMO_ACCOUNTS = import.meta.env.DEV
  ? [
      { label: 'Traveller', email: 'traveler@voyager.example', password: 'Traveler123!' },
      { label: 'Administrator', email: 'admin@voyager.example', password: 'Admin123!' },
    ]
  : [];

const resolveFrom = (state) => {
  const from = state?.from;
  if (!from) return null;
  if (typeof from === 'string') return from;
  return from.pathname ? `${from.pathname}${from.search || ''}` : null;
};

const contextMessage = (from, intent, mode) => {
  if (intent?.type === 'save') return 'Sign in to save places and destinations to My Voyages.';
  if (from?.startsWith('/my-voyages/new')) return 'Sign in to start planning your trip — we’ll bring you right back.';
  if (from?.startsWith('/my-voyages')) return 'Sign in to open your travel journal.';
  return mode === 'login'
    ? 'Browse freely — sign in when you’re ready to save places and plan trips.'
    : 'Create a free account to save destinations and build your own itineraries.';
};

export default function Auth({ mode = 'login' }) {
  const { login, register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', confirmPassword: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [accept, setAccept] = useState(false);

  const from = resolveFrom(location.state);
  const intent = location.state?.intent;
  const isLogin = mode === 'login';

  const update = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    if (errors[name]) setErrors((current) => ({ ...current, [name]: '' }));
    if (serverError) setServerError('');
  };

  const validate = () => {
    const next = {};
    if (!isLogin) {
      if (form.name.trim().length < 2) next.name = 'Enter your full name.';
      if (!form.phone.trim()) next.phone = 'Add a phone or WhatsApp number.';
      if (form.password !== form.confirmPassword) next.confirmPassword = 'Passwords do not match.';
      if (!accept) next.accept = 'Please accept the privacy note to continue.';
    }
    if (!form.email.trim()) next.email = 'Email address is required.';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) next.email = 'Enter a valid email address.';
    if (!form.password) next.password = 'Password is required.';
    else if (!isLogin && passwordProblem(form.password)) next.password = passwordProblem(form.password);
    return next;
  };

  const returnToIntendedPage = (user) => {
    const fallback = user.role === 'admin' && !from ? '/admin' : '/my-voyages';
    navigate(from || fallback, { replace: true, state: intent ? { intent } : undefined });
  };

  const submit = async (event) => {
    event.preventDefault();
    const validationErrors = validate();
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length) return;
    setSubmitting(true);
    setServerError('');
    try {
      if (isLogin) {
        const user = await login(form.email, form.password);
        showToast(`Welcome back, ${user.name.split(' ')[0]}.`);
        returnToIntendedPage(user);
      } else {
        const user = await register({ name: form.name, email: form.email, phone: form.phone, password: form.password });
        showToast('Your Voyager journal is ready.');
        returnToIntendedPage(user);
      }
    } catch (error) {
      const parsed = getApiError(error);
      setServerError(parsed.message);
      setErrors(parsed.fieldErrors);
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = ({ email, password }) => {
    setForm((current) => ({ ...current, email, password }));
    setServerError('');
    setErrors({});
  };

  return (
    <AuthLayout
      eyebrow={isLogin ? 'Sign in' : 'Create account'}
      title={isLogin ? 'Welcome back' : 'Begin your voyage'}
      intro={contextMessage(from, intent, mode)}
      image={isLogin ? '/images/amalfi-coast.jpg' : '/images/hunza-valley.jpg'}
      postcardSlug={isLogin ? 'amalfi-coast' : 'hunza'}
    >
      <form onSubmit={submit} className="vx-form" noValidate>
        {!isLogin && (
          <label className="vx-field">
            <span>Full name</span>
            <input name="name" value={form.name} onChange={update} placeholder="Sara Ahmed" autoComplete="name" />
            <FieldError>{errors.name}</FieldError>
          </label>
        )}
        <label className="vx-field">
          <span>Email address</span>
          <input
            name="email"
            type="email"
            value={form.email}
            onChange={update}
            placeholder="you@example.com"
            autoComplete="email"
          />
          <FieldError>{errors.email}</FieldError>
        </label>
        {!isLogin && (
          <label className="vx-field">
            <span>Phone / WhatsApp</span>
            <input
              name="phone"
              type="tel"
              value={form.phone}
              onChange={update}
              placeholder="+92 300 0000000"
              autoComplete="tel"
            />
            <FieldError>{errors.phone}</FieldError>
          </label>
        )}
        <div className="vx-field">
          <span className="vx-field-row">
            <label htmlFor="vx-password">Password</label>
            {isLogin && (
              <Link to="/forgot-password" className="vx-text-link">
                Forgot password?
              </Link>
            )}
          </span>
          <div className="vx-password">
            <input
              id="vx-password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              value={form.password}
              onChange={update}
              placeholder={isLogin ? 'Your password' : 'At least 10 characters'}
              autoComplete={isLogin ? 'current-password' : 'new-password'}
            />
            <button
              type="button"
              onClick={() => setShowPassword((current) => !current)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? 'Hide' : 'Show'}
            </button>
          </div>
          <FieldError>{errors.password}</FieldError>
          {!isLogin && !errors.password && <small className="vx-field-hint">{PASSWORD_HINT}</small>}
        </div>
        {!isLogin && (
          <>
            <label className="vx-field">
              <span>Confirm password</span>
              <input
                name="confirmPassword"
                type={showPassword ? 'text' : 'password'}
                value={form.confirmPassword}
                onChange={update}
                placeholder="Repeat your password"
                autoComplete="new-password"
              />
              <FieldError>{errors.confirmPassword}</FieldError>
            </label>
            <label className="vx-check">
              <input type="checkbox" checked={accept} onChange={(event) => setAccept(event.target.checked)} />
              <span>I understand Voyager stores my trips and travel preferences in my account.</span>
            </label>
            <FieldError>{errors.accept}</FieldError>
          </>
        )}
        {serverError && (
          <div className="vx-form-error" role="alert">
            {serverError}
          </div>
        )}
        <button className="vx-btn vx-btn-primary vx-btn-block" type="submit" disabled={submitting}>
          {submitting ? 'One moment…' : isLogin ? 'Sign In' : 'Create Account'}
        </button>
      </form>

      <p className="vx-auth-switch">
        {isLogin ? 'New to Voyager?' : 'Already have an account?'}{' '}
        <Link to={isLogin ? '/register' : '/login'} state={location.state}>
          {isLogin ? 'Create an account' : 'Sign in'}
        </Link>
      </p>

      {isLogin && DEMO_ACCOUNTS.length > 0 && (
        <details className="vx-demo">
          <summary>Local demo accounts</summary>
          <p>Available only when the seeded development database is running.</p>
          <div>
            {DEMO_ACCOUNTS.map((account) => (
              <button key={account.email} type="button" onClick={() => fillDemo(account)}>
                <strong>{account.label}</strong>
                <span>{account.email}</span>
              </button>
            ))}
          </div>
        </details>
      )}
    </AuthLayout>
  );
}
