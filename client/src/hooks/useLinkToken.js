import { useEffect, useState } from 'react';

// Reads the one-time token from an email link (after "#"), then clears it from the
// address bar so it does not stay in the browser history.
export default function useLinkToken() {
  const [token] = useState(() => new URLSearchParams(window.location.hash.slice(1)).get('token') || '');
  useEffect(() => {
    if (window.location.hash) {
      window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search);
    }
  }, []);
  return token;
}
