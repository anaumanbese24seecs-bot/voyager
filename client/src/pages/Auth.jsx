import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getApiError } from '../api/client';
import { FieldError } from '../components/UI';

const asideCopy = {
  login: {
    kicker: 'Welcome back',
    title: 'Your journal is where you left it.',
    text: 'Pick up the itinerary, the room request and the small reminders that make a trip feel calm.',
  },
  register: {
    kicker: 'Begin a journey',
    title: 'A softer way to plan the days.',
    text: 'Create one place for the resort, the spa diary, the table nearby and the flight home.',
  },
};

export default function Auth({ mode = 'login' }) {
  const { login, register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [accept, setAccept] = useState(false);

  const from = location.state?.from || '/itinerary';

  const update = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    if (errors[name]) setErrors((current) => ({ ...current, [name]: '' }));
    if (serverError) setServerError('');
  };

  const validate = () => {
    const next = {};
    if (mode === 'register') {
      if (!form.name.trim() || form.name.trim().length < 2) next.name = 'Enter your full name.';
      if (!form.phone.trim()) next.phone = 'Add a phone or WhatsApp number.';
      if (form.password !== form.confirmPassword) next.confirmPassword = 'Passwords do not match.';
      if (!accept) next.accept = 'Please accept the privacy note to continue.';
    }
    if (!form.email.trim()) next.email = 'Email address is required.';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) next.email = 'Enter a valid email address.';
    if (!form.password) next.password = 'Password is required.';
    else if (mode === 'register' && form.password.length < 8)
      next.password = 'Use at least 8 characters, including a letter and a number.';
    return next;
  };

  const submit = async (event) => {
    event.preventDefault();
    const validationErrors = validate();
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;
    setSubmitting(true);
    setServerError('');
    try {
      if (mode === 'login') {
        const user = await login(form.email, form.password);
        showToast(`Welcome back, ${user.name.split(' ')[0]}.`);
        navigate(user.role === 'admin' ? '/admin' : from, { replace: true });
      } else {
        await register({
          name: form.name,
          email: form.email,
          phone: form.phone,
          password: form.password,
        });
        showToast('Your Voyager account is ready. Start with a destination.');
        navigate('/trips?new=1', { replace: true });
      }
    } catch (error) {
      const parsed = getApiError(error);
      setServerError(parsed.message);
      setErrors(parsed.fieldErrors);
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (kind) => {
    setForm((current) => ({
      ...current,
      email: kind === 'admin' ? 'admin@voyager.example' : 'traveler@voyager.example',
      password: kind === 'admin' ? 'Admin123!' : 'Traveler123!',
    }));
    setServerError('');
    setErrors({});
  };

  const copy = asideCopy[mode];

  return (
    <div className="auth-page page-shell">
      <div className="container">
        <div className="auth-shell">
          <aside className="auth-media">
            <div className="auth-media-overlay">
              <span className="kicker">{copy.kicker}</span>
              <h2>{copy.title}</h2>
              <p>{copy.text}</p>
              <span className="handwritten auth-hand">one quiet plan</span>
            </div>
          </aside>

          <div className="auth-card">
            <div className="auth-card-head">
              <span className="kicker">{mode === 'login' ? 'Log in' : 'Create an account'}</span>
              <h1>{mode === 'login' ? 'Welcome back' : 'Join Voyager'}</h1>
              <p>
                {mode === 'login'
                  ? 'Your trips, bookings and reminders live here.'
                  : 'Save trips, request rooms and keep the whole journey in one journal.'}
              </p>
            </div>

            <form onSubmit={submit} className="stack-form" noValidate>
              {mode === 'register' && (
                <div className="form-group">
                  <label htmlFor="auth-name">Full name</label>
                  <input
                    id="auth-name"
                    name="name"
                    value={form.name}
                    onChange={update}
                    placeholder="Sara Ahmed"
                    autoComplete="name"
                  />
                  <FieldError>{errors.name}</FieldError>
                </div>
              )}

              <div className="form-group">
                <label htmlFor="auth-email">Email address</label>
                <input
                  id="auth-email"
                  name="email"
                  type="email"
                  value={form.email}
                  onChange={update}
                  placeholder="you@example.com"
                  autoComplete="email"
                />
                <FieldError>{errors.email}</FieldError>
              </div>

              {mode === 'register' && (
                <div className="form-group">
                  <label htmlFor="auth-phone">Phone / WhatsApp</label>
                  <input
                    id="auth-phone"
                    name="phone"
                    type="tel"
                    value={form.phone}
                    onChange={update}
                    placeholder="+92 300 0000000"
                    autoComplete="tel"
                  />
                  <FieldError>{errors.phone}</FieldError>
                </div>
              )}

              <div className="form-group">
                <label htmlFor="auth-password">Password</label>
                <div className="password-field">
                  <input
                    id="auth-password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    value={form.password}
                    onChange={update}
                    placeholder="At least 8 characters"
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  />
                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() => setShowPassword((current) => !current)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? 'Hide' : 'Show'}
                  </button>
                </div>
                <FieldError>{errors.password}</FieldError>
              </div>

              {mode === 'register' && (
                <>
                  <div className="form-group">
                    <label htmlFor="auth-confirm">Confirm password</label>
                    <input
                      id="auth-confirm"
                      name="confirmPassword"
                      type={showPassword ? 'text' : 'password'}
                      value={form.confirmPassword}
                      onChange={update}
                      placeholder="Repeat your password"
                      autoComplete="new-password"
                    />
                    <FieldError>{errors.confirmPassword}</FieldError>
                  </div>
                  <label className="check-line">
                    <input
                      type="checkbox"
                      checked={accept}
                      onChange={(event) => setAccept(event.target.checked)}
                    />
                    <span>
                      I understand Voyager stores my travel preferences to personalise reminders. I can
                      change them any time in my profile.
                    </span>
                  </label>
                  <FieldError>{errors.accept}</FieldError>
                </>
              )}

              {serverError && <div className="v-error-inline">{serverError}</div>}

              <button className="btn btn-submit" type="submit" disabled={submitting}>
                {submitting ? 'One moment…' : mode === 'login' ? 'Log In' : 'Create Account'}
                {!submitting && <span>→</span>}
              </button>
            </form>

            {mode === 'login' ? (
              <>
                <div className="demo-accounts">
                  <span className="kicker">Demo accounts</span>
                  <p className="muted small">
                    Sample data is seeded locally. Use a demo account to explore the full app.
                  </p>
                  <div className="demo-account-row">
                    <button type="button" className="demo-account" onClick={() => fillDemo('traveller')}>
                      <strong>Traveller</strong>
                      <span>traveler@voyager.example</span>
                      <span>Traveler123!</span>
                    </button>
                    <button type="button" className="demo-account" onClick={() => fillDemo('admin')}>
                      <strong>Administrator</strong>
                      <span>admin@voyager.example</span>
                      <span>Admin123!</span>
                    </button>
                  </div>
                </div>
                <p className="auth-switch">
                  New to Voyager? <Link to="/register">Create an account</Link>
                </p>
              </>
            ) : (
              <p className="auth-switch">
                Already have a journal? <Link to="/login">Log in</Link>
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
