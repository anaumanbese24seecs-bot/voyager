import Img from '../Img';

// Shows supplied photography, or a clearly labelled placeholder when none exists yet.
export default function PhotoFrame({ src, alt, label, className = '' }) {
  if (src) {
    return (
      <div className={`vx-photo ${className}`.trim()}>
        <Img src={src} alt={alt} />
      </div>
    );
  }
  return (
    <div className={`vx-photo vx-photo-placeholder ${className}`.trim()} role="img" aria-label={`${alt} — photograph coming soon`}>
      <span className="vx-photo-placeholder-sun" aria-hidden="true" />
      <span className="vx-photo-placeholder-waves" aria-hidden="true" />
      <span className="vx-photo-placeholder-label">{label || 'Photograph to come'}</span>
    </div>
  );
}
