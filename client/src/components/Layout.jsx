import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { useLenis } from 'lenis/react';
import Navbar from './Navbar';
import Footer from './Footer';
import VerifyEmailBanner from './VerifyEmailBanner';
import { useAuth } from '../context/AuthContext';
import useHeadingParallax from '../hooks/useHeadingParallax';
import api from '../api/client';

export default function Layout() {
  const { user, isAuthenticated } = useAuth();
  const location = useLocation();
  const lenis = useLenis();

  useHeadingParallax(location.pathname);

  useEffect(() => {
    // Reset scroll on route changes. Prefer Lenis when available so it stays
    // in sync with the smooth-scroll instance; fall back to native scroll.
    if (lenis) {
      lenis.scrollTo(0, { immediate: true, force: true, lock: false });
    } else {
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
  }, [location.pathname, lenis]);

  useEffect(() => {
    if (!isAuthenticated || !user) return;
    const key = `voyager_reminders_synced_${user._id}`;
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, '1');
    api.post('/notifications/sync').catch(() => {});
  }, [isAuthenticated, user]);

  return (
    <>
      <a className="skip-link" href="#main-content">
        Skip to main content
      </a>
      <Navbar />
      <main className="site-main" id="main-content" tabIndex={-1}>
        <VerifyEmailBanner />
        <Outlet />
      </main>
      <Footer />
    </>
  );
}
