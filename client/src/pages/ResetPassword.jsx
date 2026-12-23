import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AuthLayout from '../components/voyages/AuthLayout';
import { FieldError } from '../components/UI';
import api, { getApiError } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import useLinkToken from '../hooks/useLinkToken';
import { PASSWORD_HINT, passwordProblem } from '../utils/password';

export default function ResetPassword() {
  const token = useLinkToken();
  const navigate = useNavigate();
  const { clearSession } = useAuth();
  const { showToast } = useToast();
  const [form, setForm] = useState({ password: '', confirm: '' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const update = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: '' }));
  };

  const submit = async (event) => {
    event.preventDefault();
    const next = {};
    const problem = passwordProblem(form.password);
    if (problem) next.password = problem;
    if (form.password !== form.confirm) next.confirm = 'Passwords do not match.';
    setErrors(next);
    if (Object.keys(next).length) return;
    setSubmitting(true);
    setServerError('');
    try {
      const { data } = await api.post('/auth/reset-password', { token, password: form.password });
      // Every older session has ended, including one in this browser.
      clearSession();
      showToast(data.message);
      navigate('/login', { replace: true });
    } catch (error) {
      const parsed = getApiError(error);
      setServerError(parsed.message);
      setErrors(parsed.fieldErrors);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      eyebrow="Account help"
      title="Choose a new password"
      intro="You’ll be signed out on every device, then you can sign in with the new one."
      image="/images/greek-islands.jpg"
      postcardSlug="greek-islands"
    >
      {token ? (
        <form onSubmit={submit} className="vx-form" noValidate>
          <label className="vx-field">
            <span>New password</span>
            <input
              name="password"
              type="password"
              value={form.password}
              onChange={update}
              placeholder="At least 10 characters"
              autoComplete="new-password"
            />
            <FieldError>{errors.password}</FieldError>
            {!errors.password && <small className="vx-field-hint">{PASSWORD_HINT}</small>}
          </label>
          <label className="vx-field">
            <span>Confirm new password</span>
            <input
              name="confirm"
              type="password"
              value={form.confirm}
              onChange={update}
              placeholder="Repeat your new password"
              autoComplete="new-password"
            />
            <FieldError>{errors.confirm}</FieldError>
          </label>
          {serverError && (
            <div className="vx-form-error" role="alert">
              {serverError}
            </div>
          )}
          <button className="vx-btn vx-btn-primary vx-btn-block" type="submit" disabled={submitting}>
            {submitting ? 'One moment…' : 'Save New Password'}
          </button>
        </form>
      ) : (
        <div className="vx-notice-card" role="note">
          <strong>This link is incomplete</strong>
          <p>Open the link from your email again, or request a new one.</p>
        </div>
      )}
      <p className="vx-auth-switch">
        <Link to="/forgot-password">Request a new link</Link> · <Link to="/login">Back to sign in</Link>
      </p>
    </AuthLayout>
  );
}
