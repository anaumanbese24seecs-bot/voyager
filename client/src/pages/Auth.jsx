import { useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getApiError } from '../api/client';
import { PASSWORD_HINT } from '../utils/password';
import { emailProblem, SIGNUP_FIELDS, signupProblem } from '../utils/signup';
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

function FieldAlert({ name, children }) {
  return children ? (
    <div className="vx-field-alert" id={`vx-${name}-error`} role="alert">
      {children}
    </div>
  ) : null;
}

export default function Auth({ mode = 'login' }) {
  const { login, register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', confirmPassword: '', accept: false });
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const formRef = useRef(null);

  const from = resolveFrom(location.state);
  const intent = location.state?.intent;
  const isLogin = mode === 'login';

  const update = (event) => {
    const { name, type, checked, value } = event.target;
    const next = { ...form, [name]: type === 'checkbox' ? checked : value };
    setForm(next);
    setErrors((current) => {
      const updated = { ...current };
      // An alert stays until the value is fixed. Changing the password also rechecks its confirmation.
      const recheck = name === 'password' ? ['password', 'confirmPassword'] : [name];
      recheck.filter((field) => current[field]).forEach((field) => {
        updated[field] = isLogin ? '' : signupProblem(field, next);
      });
      return updated;
    });
    if (serverError) setServerError('');
  };

  // Check a sign-up field when the visitor leaves it, but not one they only tabbed past.
  const check = (event) => {
    const { name } = event.target;
    if (isLogin || !form[name]) return;
    setErrors((current) => ({ ...current, [name]: signupProblem(name, form) }));
  };

  const validate = () => {
    const problems = isLogin
      ? [['email', emailProblem(form.email)], ['password', form.password ? '' : 'Password is required.']]
      : SIGNUP_FIELDS.map((field) => [field, signupProblem(field, form)]);
    return Object.fromEntries(problems.filter(([, problem]) => problem));
  };

  const focusFirst = (problems) => {
    const first = SIGNUP_FIELDS.find((field) => problems[field]);
    if (first) formRef.current?.elements[first]?.focus();
  };

  const fieldProps = (name) => ({
    id: `vx-${name}`,
    name,
    onChange: update,
    onBlur: check,
    'aria-invalid': Boolean(errors[name]),
    'aria-describedby': errors[name] ? `vx-${name}-error` : undefined,
  });

  const returnToIntendedPage = (user) => {
    const fallback = user.role === 'admin' && !from ? '/admin' : '/my-voyages';
    navigate(from || fallback, { replace: true, state: intent ? { intent } : undefined });
  };

  const submit = async (event) => {
    event.preventDefault();
    const validationErrors = validate();
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length) {
      focusFirst(validationErrors);
      return;
    }
    setSubmitting(true);
    setServerError('');
    try {
      if (isLogin) {
        const user = await login(form.email.trim(), form.password);
        showToast(`Welcome back, ${user.name.split(' ')[0]}.`);
        returnToIntendedPage(user);
      } else {
        const user = await register({
          name: form.name.trim(),
          email: form.email.trim(),
          phone: form.phone.trim(),
          password: form.password,
        });
        showToast('Your Voyager journal is ready.');
        returnToIntendedPage(user);
      }
    } catch (error) {
      const parsed = getApiError(error);
      setServerError(parsed.message);
      setErrors(parsed.fieldErrors);
      focusFirst(parsed.fieldErrors);
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = ({ email, password }) => {
    setForm((current) => ({ ...current, email, password }));
    setServerError('');
    setErrors({});
  };

  const problemCount = isLogin ? 0 : SIGNUP_FIELDS.filter((field) => errors[field]).length;

  return (
    <AuthLayout
      eyebrow={isLogin ? 'Sign in' : 'Create account'}
      title={isLogin ? 'Welcome back' : 'Begin your voyage'}
      intro={contextMessage(from, intent, mode)}
      image={isLogin ? '/images/amalfi-coast.jpg' : '/images/hunza-valley.jpg'}
      postcardSlug={isLogin ? 'amalfi-coast' : 'hunza'}
    >
      <form ref={formRef} onSubmit={submit} className="vx-form" noValidate>
        {!isLogin && (
          <div className="vx-field">
            <span>
              <label htmlFor="vx-name">Full name</label>
            </span>
            <input
              {...fieldProps('name')}
              value={form.name}
              placeholder="Sara Ahmed"
              autoComplete="name"
            />
            <FieldAlert name="name">{errors.name}</FieldAlert>
          </div>
        )}
        <div className="vx-field">
          <span>
            <label htmlFor="vx-email">Email address</label>
          </span>
          <input
            {...fieldProps('email')}
            type="email"
            value={form.email}
            placeholder="you@example.com"
            autoComplete="email"
          />
          <FieldAlert name="email">{errors.email}</FieldAlert>
        </div>
        {!isLogin && (
          <div className="vx-field">
            <span>
              <label htmlFor="vx-phone">Phone / WhatsApp</label>
            </span>
            <input
              {...fieldProps('phone')}
              type="tel"
              value={form.phone}
              placeholder="+92 300 0000000"
              autoComplete="tel"
            />
            <FieldAlert name="phone">{errors.phone}</FieldAlert>
          </div>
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
              {...fieldProps('password')}
              type={showPassword ? 'text' : 'password'}
              value={form.password}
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
          <FieldAlert name="password">{errors.password}</FieldAlert>
          {!isLogin && !errors.password && <small className="vx-field-hint">{PASSWORD_HINT}</small>}
        </div>
        {!isLogin && (
          <>
            <div className="vx-field">
              <span>
                <label htmlFor="vx-confirmPassword">Confirm password</label>
              </span>
              <input
                {...fieldProps('confirmPassword')}
                type={showPassword ? 'text' : 'password'}
                value={form.confirmPassword}
                placeholder="Repeat your password"
                autoComplete="new-password"
              />
              <FieldAlert name="confirmPassword">{errors.confirmPassword}</FieldAlert>
            </div>
            <div className="vx-field">
              <label className="vx-check">
                <input {...fieldProps('accept')} type="checkbox" checked={form.accept} />
                <span>I understand Voyager stores my trips and travel preferences in my account.</span>
              </label>
              <FieldAlert name="accept">{errors.accept}</FieldAlert>
            </div>
          </>
        )}
        {problemCount > 0 && !serverError && (
          <div className="vx-form-error" role="alert">
            {problemCount === 1 ? 'Please fix the highlighted field.' : `Please fix the ${problemCount} highlighted fields.`}
          </div>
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
