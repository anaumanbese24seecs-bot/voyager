import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="page-shell v-empty-page">
      <div className="container">
        <div className="v-empty">
          <span className="v-empty-mark">✦</span>
          <span className="kicker">404</span>
          <h1>This page took a different path.</h1>
          <p>The journal entry you were looking for has moved, or never existed.</p>
          <div className="empty-actions">
            <Link to="/" className="btn btn-primary">
              Back to the beginning<span>→</span>
            </Link>
            <Link to="/destinations" className="btn btn-outline">
              Explore destinations<span>→</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
