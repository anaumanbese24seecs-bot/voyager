export default function RatingStars({ value = 0, count = null, showValue = true, className = '' }) {
  const rounded = Math.round(Number(value) || 0);
  return (
    <span className={`rating-stars ${className}`.trim()} aria-label={`${Number(value || 0).toFixed(1)} out of 5`}>
      <span className="rating-glyphs" aria-hidden="true">
        {[1, 2, 3, 4, 5].map((star) => (
          <span key={star} className={star <= rounded ? 'filled' : ''}>
            ★
          </span>
        ))}
      </span>
      {showValue && <span className="rating-number">{Number(value || 0).toFixed(1)}</span>}
      {count !== null && <span className="rating-count">({count || 0})</span>}
    </span>
  );
}
