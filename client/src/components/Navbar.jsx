import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';

const discoverLinks = [
  { to: '/about', label: 'About Voyager' },
  { to: '/destinations', label: 'Destinations' },
  { to: '/resorts', label: 'Resorts & Stays' },
  { to: '/spa', label: 'Spa & Wellness' },
  { to: '/activities', label: 'Activities' },
  { to: '/guides', label: 'Travel Guides' },
  { to: '/nearby', label: 'Explore Nearby' },
];

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const [discoverOpen, setDiscoverOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [unread, setUnread] = useState(0);
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const navRef = useRef(null);

  useEffect(() => {
    setIsOpen(false);
    setDiscoverOpen(false);
    setAccountOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!isAuthenticated) {
      setUnread(0);
      return;
    }
    let cancelled = false;
    api
      .get('/notifications/unread-count')
      .then(({ data }) => {
        if (!cancelled) setUnread(data.data?.unread || 0);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, location.pathname]);

  useEffect(() => {
    const handler = (event) => {
      if (navRef.current && !navRef.current.contains(event.target)) {
        setDiscoverOpen(false);
        setAccountOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const linkClass = ({ isActive }) => (isActive ? 'active' : '');

  return (
    <nav className={`navbar ${location.pathname === '/' ? 'navbar-home' : ''}`} ref={navRef}>
      <div className="container">
        <NavLink to="/" className="navbar-logo" end>
          VOYAGER
        </NavLink>

        <button
          className="navbar-toggle"
          onClick={() => setIsOpen(!isOpen)}
          aria-label="Toggle menu"
          aria-expanded={isOpen}
          type="button"
        >
          {isOpen ? '×' : '≡'}
        </button>

        <div className={`navbar-links ${isOpen ? 'mobile' : ''}`}>
          <NavLink to="/" end className={linkClass}>
            Home
          </NavLink>

          <div className={`nav-dropdown ${discoverOpen ? 'open' : ''}`}>
            <button
              type="button"
              className={`nav-dropdown-toggle ${
                discoverLinks.some((link) => location.pathname.startsWith(link.to)) ? 'active' : ''
              }`}
              onClick={() => {
                setDiscoverOpen((current) => !current);
                setAccountOpen(false);
              }}
              aria-expanded={discoverOpen}
            >
              Discover <span aria-hidden="true">⌄</span>
            </button>
            <div className="nav-dropdown-menu">
              {discoverLinks.map((link) => (
                <NavLink key={link.to} to={link.to} className={linkClass}>
                  {link.label}
                </NavLink>
              ))}
            </div>
          </div>

          <NavLink to="/resort-spa" className={linkClass}>
            Resort &amp; Spa
          </NavLink>
          <NavLink to="/itinerary" className={linkClass}>
            Itinerary
          </NavLink>
          <NavLink to="/contact" className={linkClass}>
            Contact
          </NavLink>

          {isAuthenticated ? (
            <div className={`account-menu ${accountOpen ? 'open' : ''}`}>
              <button
                className="navbar-auth account-toggle"
                type="button"
                onClick={() => {
                  setAccountOpen((current) => !current);
                  setDiscoverOpen(false);
                }}
                aria-expanded={accountOpen}
              >
                {user.name?.split(' ')[0] || 'My account'}
                <span aria-hidden="true">⌄</span>
                {unread > 0 && <span className="account-dot" aria-label={`${unread} unread notifications`} />}
              </button>
              <div className="account-menu-panel">
                <NavLink to="/profile">Profile &amp; preferences</NavLink>
                <NavLink to="/my-voyages">My Voyages</NavLink>
                <NavLink to="/bookings">Bookings</NavLink>
                <NavLink to="/nearby">Explore nearby</NavLink>
                <NavLink to="/notifications">
                  Notifications {unread > 0 && <span className="nav-badge">{unread}</span>}
                </NavLink>
                {isAdmin && <NavLink to="/admin">Admin dashboard</NavLink>}
                <button type="button" className="account-logout" onClick={handleLogout}>
                  Log out
                </button>
              </div>
            </div>
          ) : (
            <NavLink to="/login" className="navbar-auth auth-link">
              Sign up / Log in
            </NavLink>
          )}
        </div>
      </div>
    </nav>
  );
}
