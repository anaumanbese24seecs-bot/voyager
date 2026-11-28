import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer>
      <div className="footer-container">
        <div className="footer-copyright">
          © 2026 Voyager Wellness Travel — A summer somewhere.
        </div>
        <div className="footer-links">
          <Link to="/about">About</Link>
          <Link to="/destinations">Destinations</Link>
          <Link to="/resorts">Resorts</Link>
          <Link to="/spa">Spa</Link>
          <Link to="/guides">Guides</Link>
          <Link to="/contact">Contact</Link>
          <Link to="/privacy">Privacy</Link>
          <Link to="/terms">Terms</Link>
        </div>
      </div>
    </footer>
  );
}
