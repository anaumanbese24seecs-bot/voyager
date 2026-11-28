import { useState } from 'react';
import { SERVICES } from '../data/services';

const IMAGE_FALLBACK = 'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22100%25%22 height=%22100%25%22%3E%3Crect width=%22100%25%22 height=%22100%25%22 fill=%22%23E9DCC7%22/%3E%3Ctext x=%2250%25%22 y=%2250%25%22 dominant-baseline=%22middle%22 text-anchor=%22middle%22 fill=%22%236B6B6B%22 font-family=%22Inter%2C sans-serif%22 font-size=%2214%22%3EImage%20unavailable%3C/text%3E%3C/svg%3E';

const FallbackImg = ({ src, alt, ...rest }) => (
  <img
    src={src}
    alt={alt}
    onError={(e) => {
      e.target.onerror = null;
      e.target.src = IMAGE_FALLBACK;
    }}
    {...rest}
  />
);

export default function ResortSpa() {
  const [filter, setFilter] = useState('');
  const [addedItem, setAddedItem] = useState(null);

  const filteredServices = SERVICES.filter((s) =>
    s.title.toLowerCase().includes(filter.toLowerCase()) ||
    s.category.toLowerCase().includes(filter.toLowerCase()) ||
    s.location.toLowerCase().includes(filter.toLowerCase())
  );

  const handleAddToTrip = (service) => {
    setAddedItem(service);
    setTimeout(() => setAddedItem(null), 3000);
  };

  return (
    <div className="resort-spa">
      <div className="container">
        <div className="page-header">
          <span className="kicker">Resort &amp; Spa</span>
          <h1>Wellness Services</h1>
          <p>
            Browse spa treatments, wellness activities, dining experiences, and
            coastal adventures — each designed for the solo traveler.
          </p>
        </div>

        <div className="filter-bar">
          <label htmlFor="category-filter" className="filter-label">
            Category
          </label>
          <select
            id="category-filter"
            className="filter-select"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            <option value="">All Services</option>
            <option value="Spa">Spa</option>
            <option value="Wellness">Wellness</option>
            <option value="Dining">Dining</option>
            <option value="Activity">Activity</option>
          </select>
          <button
            className="btn btn-outline"
            onClick={() => setFilter('')}
            disabled={!filter}
          >
            Clear Filters
          </button>
        </div>

        <div className="services-grid">
          {filteredServices.map((service) => (
            <article key={service.id} className="service-card">
              <div className="service-image">
                <FallbackImg src={service.image} alt={service.title} />
              </div>
              <div className="service-content">
                <span className="service-category">{service.category}</span>
                <h3>{service.title}</h3>
                <div className="service-meta">
                  <span>{service.duration}</span>
                  <span>·</span>
                  <span>{service.location}</span>
                </div>
                <span className="service-price">{service.price}</span>
              </div>
              <div className="service-actions">
                <button
                  className="btn btn-primary"
                  onClick={() => handleAddToTrip(service)}
                >
                  Add to Trip<span>→</span>
                </button>
              </div>
            </article>
          ))}
        </div>

        {addedItem && (
          <div className="confirmation">
            ✦ {addedItem.title} has been added to your itinerary.
          </div>
        )}
      </div>
    </div>
  );
}
