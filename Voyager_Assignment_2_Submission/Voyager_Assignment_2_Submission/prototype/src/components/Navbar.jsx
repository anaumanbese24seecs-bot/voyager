import { useState } from 'react';
import { NavLink } from 'react-router-dom';

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <nav className="navbar">
      <div className="container">
        <NavLink to="/" className="navbar-logo" end>
          VOYAGER
        </NavLink>

        <button
          className="navbar-toggle"
          onClick={() => setIsOpen(!isOpen)}
          aria-label="Toggle menu"
          aria-expanded={isOpen}
        >
          ≡
        </button>

        <div
          className={`navbar-links ${isOpen ? 'mobile' : ''}`}
        >
          <NavLink to="/" end className={({ isActive }) => isActive ? 'active' : ''}>
            Home
          </NavLink>
          <NavLink to="/resort-spa" className={({ isActive }) => isActive ? 'active' : ''}>
            Resort &amp; Spa
          </NavLink>
          <NavLink to="/itinerary" className={({ isActive }) => isActive ? 'active' : ''}>
            Itinerary
          </NavLink>
          <NavLink to="/contact" className={({ isActive }) => isActive ? 'active' : ''}>
            Contact
          </NavLink>
          <button className="navbar-auth" onClick={() => setIsOpen(false)}>
            Sign up / Log in
          </button>
        </div>
      </div>
    </nav>
  );
}
