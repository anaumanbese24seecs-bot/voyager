import { Link } from 'react-router-dom';
import { statusClass, capitalize } from '../utils/format';

export function Loader({ label = 'Turning the page…' }) {
  return (
    <div className="v-loader" role="status" aria-live="polite">
      <span className="v-loader-mark">✦</span>
      <span>{label}</span>
    </div>
  );
}

export function ErrorPanel({ message = 'Something went wrong.', onRetry }) {
  return (
    <div className="v-error" role="alert">
      <span className="v-error-mark">!</span>
      <div>
        <strong>We could not load this page.</strong>
        <p>{message}</p>
        {onRetry && (
          <button className="btn btn-outline btn-small" onClick={onRetry} type="button">
            Try again
          </button>
        )}
      </div>
    </div>
  );
}

export function EmptyState({ title, children, actionLabel, actionTo, onAction }) {
  return (
    <div className="v-empty">
      <span className="v-empty-mark">✦</span>
      <h3>{title}</h3>
      <div className="v-empty-copy">{children}</div>
      {actionTo && (
        <Link to={actionTo} className="btn btn-primary btn-small">
          {actionLabel || 'Continue'}
        </Link>
      )}
      {onAction && !actionTo && (
        <button className="btn btn-primary btn-small" type="button" onClick={onAction}>
          {actionLabel || 'Continue'}
        </button>
      )}
    </div>
  );
}

export function PageHeader({ kicker, title, children, className = '' }) {
  return (
    <div className={`page-header ${className}`.trim()}>
      {kicker && <span className="kicker">{kicker}</span>}
      <h1>{title}</h1>
      {children && <div className="page-header-copy">{children}</div>}
    </div>
  );
}

export function SectionHeader({ kicker, title, children, align = 'center' }) {
  return (
    <div className={`section-header ${align === 'left' ? 'section-header-left' : ''}`.trim()}>
      {kicker && <span className="kicker">{kicker}</span>}
      <h2>{title}</h2>
      {children && <p>{children}</p>}
    </div>
  );
}

export function StatusBadge({ status }) {
  return <span className={`status-badge ${statusClass(status)}`}>{capitalize(status || 'planned')}</span>;
}

export function InfoPill({ children, tone = 'neutral' }) {
  return <span className={`info-pill info-pill-${tone}`}>{children}</span>;
}

export function FieldError({ children }) {
  return children ? <span className="error-text">{children}</span> : null;
}

export function Notice({ children, tone = 'info', title }) {
  return (
    <div className={`v-notice v-notice-${tone}`} role="note">
      {title && <strong>{title}</strong>}
      <div>{children}</div>
    </div>
  );
}
