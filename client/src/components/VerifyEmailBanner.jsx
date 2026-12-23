import { useState } from 'react';
import api, { getApiError } from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function VerifyEmailBanner() {
  const { user } = useAuth();
  const [state, setState] = useState({ busy: false, message: '' });

  if (!user?.verificationPending) return null;

  const resend = async () => {
    setState({ busy: true, message: '' });
    try {
      await api.post('/auth/resend-verification', { email: user.email });
      setState({ busy: false, message: 'Requested. Check your inbox and spam folder in a minute.' });
    } catch (error) {
      setState({ busy: false, message: getApiError(error).message });
    }
  };

  return (
    <div className="verify-banner" role="status">
      <span>
        {state.message ||
          `Please confirm ${user.email}${user.verificationRequired ? ' before you request a booking' : ''}.`}
      </span>
      {!state.message && (
        <button type="button" onClick={resend} disabled={state.busy}>
          {state.busy ? 'Sending…' : 'Send a new link'}
        </button>
      )}
    </div>
  );
}
