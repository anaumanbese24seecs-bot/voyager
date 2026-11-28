import { Link } from 'react-router-dom';
import Img from './Img';
import { formatPKR } from '../utils/format';

export function ServiceCard({ service, onAdd, adding = false }) {
  const route = service.serviceType === 'spa' ? `/spa/${service.slug}` : `/activities/${service.slug}`;
  return (
    <article className="service-card">
      <Link to={route} className="service-card-link" aria-label={`View ${service.name}`}>
        <div className="service-image">
          <Img src={service.image} alt={service.name} />
        </div>
        <div className="service-content">
          <span className="service-category">{service.category}</span>
          <h3>{service.name}</h3>
          <div className="service-meta">
            <span>{service.duration}</span>
            <span>·</span>
            <span>{service.location}</span>
          </div>
          <span className="service-price">{service.priceFormatted || formatPKR(service.price)}</span>
        </div>
      </Link>
      <div className="service-actions">
        <button className="btn btn-primary" onClick={() => onAdd?.(service)} disabled={adding} type="button">
          {adding ? 'Adding…' : 'Add to Trip'}
          {!adding && <span>→</span>}
        </button>
      </div>
    </article>
  );
}

export function DestinationCard({ destination }) {
  return (
    <article className="destination-card">
      <Link to={`/destinations/${destination.slug}`} className="destination-card-link" aria-label={`Explore ${destination.name}`}>
        <div className="destination-image">
          <Img src={destination.heroImage} alt={destination.name} />
        </div>
        <div className="destination-content">
          <span className="destination-tag">{destination.country}</span>
          <h3>{destination.name}</h3>
          <p>{destination.tagline || destination.description}</p>
          <div className="destination-meta">
            <span>From {formatPKR(destination.fromPricePKR)}</span>
            <span className="view-destination">View →</span>
          </div>
        </div>
      </Link>
    </article>
  );
}

export function ExperienceCard({ service }) {
  const route = service.serviceType === 'spa' ? `/spa/${service.slug}` : `/activities/${service.slug}`;
  return (
    <article className="experience-card">
      <Link to={route} className="experience-card-link" aria-label={`View ${service.name}`}>
        <div className="experience-image">
          <Img src={service.image} alt={service.name} />
        </div>
        <div className="experience-content">
          <span className="experience-category">{service.category}</span>
          <h3>{service.name}</h3>
          <p>{service.shortDescription || service.description}</p>
          <span className="experience-price">{service.priceFormatted || formatPKR(service.price)}</span>
        </div>
      </Link>
    </article>
  );
}

export function ResortCard({ resort }) {
  return (
    <article className="resort-card">
      <Link to={`/resorts/${resort.slug}`} className="resort-card-link" aria-label={`View ${resort.name}`}>
        <div className="resort-image">
          <Img src={resort.images?.[0] || resort.heroImage} alt={resort.name} />
        </div>
        <div className="resort-content">
          <span className="destination-tag">
            {resort.destination?.name || 'Voyager resort'}
          </span>
          <h3>{resort.name}</h3>
          <p>{resort.shortDescription}</p>
          <div className="amenity-row">
            {(resort.amenities || []).slice(0, 3).map((amenity) => (
              <span className="quiet-chip" key={amenity}>
                {amenity}
              </span>
            ))}
          </div>
          <div className="destination-meta">
            <span>{formatPKR(resort.pricePerNight)} / night</span>
            <span className="view-destination">View →</span>
          </div>
        </div>
      </Link>
    </article>
  );
}
