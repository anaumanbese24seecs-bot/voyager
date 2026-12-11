import { Link } from 'react-router-dom';
import PhotoFrame from './PhotoFrame';

export default function VoyageDestinationCard({ destination, size = 'default', tilt = 0 }) {
  const from = destination.postcard?.from || destination.name;
  return (
    <Link
      to={`/destinations/${destination.slug}`}
      className={`vx-dest-card vx-dest-card-${size}`}
      style={{ '--vx-tilt': `${tilt}deg` }}
      aria-label={`Open ${destination.name}, ${destination.country}`}
    >
      <div className="vx-dest-card-photo">
        <PhotoFrame src={destination.heroImage} alt={`${destination.name}, ${destination.country}`} />
        <span className="vx-dest-card-stamp" aria-hidden="true">
          <small>Postcard from</small>
          <strong>{from}</strong>
        </span>
      </div>
      <div className="vx-dest-card-body">
        <span className="vx-dest-card-country">
          {destination.country}
          {destination.region && destination.region !== destination.country ? ` · ${destination.region}` : ''}
        </span>
        <h3>{destination.name}</h3>
        {size !== 'compact' && <p>{destination.tagline}</p>}
        <div className="vx-dest-card-foot">
          <span className="vx-dest-card-tags">
            {(destination.styles.length ? destination.styles : destination.categories).slice(0, 2).join(' · ')}
          </span>
          <span className="vx-dest-card-cta" aria-hidden="true">
            Open ↗
          </span>
        </div>
      </div>
    </Link>
  );
}
