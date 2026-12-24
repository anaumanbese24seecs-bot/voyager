import { useCallback, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import api, { getApiError } from '../api/client';
import { useAuth } from '../context/AuthContext';
import Modal from './Modal';

// Pages about signing in or following an emailed link, where a pop-up would get in the way.
const NO_POPUP = ['/login', '/register', '/verify-email', '/forgot-password', '/reset-password'];

const dismissKey = (user) => `voyager_verify_dismissed_${user._id}`;

/**
 * Asks a signed-in user to confirm their email: a strip on the profile page and a
 * pop-up everywhere else. Closing the pop-up hides it for the rest of the browser session.
 */
export default function VerifyEmailNotice() {
  const { user } = useAuth();
  if (!user?.verificationPending) return null;
  return <Notice key={user._id} user={user} />;
}

function Notice({ user }) {
  const { pathname } = useLocation();
  const [dismissed, setDismissed] = useState(() => Boolean(sessionStorage.getItem(dismissKey(user))));
  const [state, setState] = useState({ busy: false, sent: false, message: '' });

  const dismiss = useCallback(() => {
    sessionStorage.setItem(dismissKey(user), '1');
    setDismissed(true);
  }, [user]);

  const resend = async () => {
    setState({ busy: true, sent: false, message: '' });
    try {
      await api.post('/auth/resend-verification', { email: user.email });
      setState({ busy: false, sent: true, message: 'Requested. Check your inbox and spam folder in a minute.' });
    } catch (error) {
      setState({ busy: false, sent: false, message: getApiError(error).message });
    }
  };

  const sendLabel = state.busy ? 'Sending…' : 'Send a new link';

  if (pathname === '/profile') {
    return (
      <div className="verify-banner" role="status">
        <span>
          {state.message ||
            `Please confirm ${user.email}${user.verificationRequired ? ' before you request a booking' : ''}.`}
        </span>
        {!state.sent && (
          <button type="button" onClick={resend} disabled={state.busy}>
            {sendLabel}
          </button>
        )}
      </div>
    );
  }

  return (
    <Modal
      open={!dismissed && !NO_POPUP.includes(pathname)}
      title="Please confirm your email"
      onClose={dismiss}
      size="sm"
    >
      <p>
        We sent a confirmation link to <strong className="verify-address">{user.email}</strong>. Open it to confirm
        your address{user.verificationRequired ? ' before you request a booking' : ''}.
      </p>
      <p className="verify-status" role="status">
        {state.message}
      </p>
      <div className="modal-actions">
        <button className="btn btn-outline btn-small" type="button" onClick={dismiss}>
          {state.sent ? 'Close' : 'Cancel'}
        </button>
        <Link className="btn btn-outline btn-small" to="/profile" onClick={dismiss}>
          Go to profile
        </Link>
        {!state.sent && (
          <button className="btn btn-primary btn-small" type="button" onClick={resend} disabled={state.busy}>
            {sendLabel}
          </button>
        )}
      </div>
    </Modal>
  );
}
