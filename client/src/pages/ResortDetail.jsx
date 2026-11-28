import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Img from '../components/Img';
import MapView from '../components/MapView';
import RatingStars from '../components/RatingStars';
import ReviewSection from '../components/ReviewSection';
import ResortBookingDialog from '../components/ResortBookingDialog';
import { ServiceCard } from '../components/Cards';
import { ErrorPanel, Loader, SectionHeader } from '../components/UI';
import { useApi } from '../hooks/useApi';
import useAddToTrip from '../hooks/useAddToTrip';
import { formatPKR } from '../utils/format';

export default function ResortDetail() {
  const { slug } = useParams();
  const { data, loading, error, refetch } = useApi(`/resorts/${slug}`);
  const { addService, addResort, addingId } = useAddToTrip();
  const [bookingOpen, setBookingOpen] = useState(false);

  if (loading) {
    return (
      <div className="container page-shell">
        <Loader label="Opening the guest book…" />
      </div>
    );
  }
  if (error || !data?.resort) {
    return (
      <div className="container page-shell">
        <ErrorPanel message={error?.message || 'Resort not found.'} onRetry={refetch} />
        <Link to="/resorts" className="btn btn-outline">
          Back to resorts
        </Link>
      </div>
    );
  }

  const { resort, spas, activities } = data;
  const experiences = [
    ...(spas || []).map((item) => ({
      ...item,
      serviceType: 'spa',
      priceFormatted: formatPKR(item.price),
      duration:
        item.durationMinutes >= 60
          ? `${Math.floor(item.durationMinutes / 60)} hr${item.durationMinutes % 60 ? ` ${item.durationMinutes % 60} min` : ''}`
          : `${item.durationMinutes} minutes`,
    })),
    ...(activities || []).map((item) => ({
      ...item,
      serviceType: 'activity',
      priceFormatted: formatPKR(item.price),
      duration:
        item.durationMinutes >= 60
          ? `${Math.floor(item.durationMinutes / 60)} hr${item.durationMinutes % 60 ? ` ${item.durationMinutes % 60} min` : ''}`
          : `${item.durationMinutes} minutes`,
    })),
  ];

  return (
    <div className="resort-detail page-shell">
      <div className="container">
        <Link to="/resorts" className="back-link">
          ← All resorts
        </Link>
        <div className="resort-hero">
          <div className="resort-hero-main">
            <Img src={resort.images?.[0]} alt={resort.name} />
          </div>
          <div className="resort-hero-side">
            {(resort.images || []).slice(1, 3).map((image, index) => (
              <div className="resort-hero-cell" key={`${image}-${index}`}>
                <Img src={image} alt={`${resort.name} view ${index + 2}`} />
              </div>
            ))}
          </div>
        </div>

        <div className="resort-title-row">
          <div>
            <span className="kicker">
              {resort.destination?.country || 'Voyager'} · {resort.destination?.name || 'Retreat'}
            </span>
            <h1>{resort.name}</h1>
            <RatingStars value={resort.ratingAverage} count={resort.ratingCount} />
            <p className="resort-address">{resort.address}</p>
          </div>
          <div className="resort-title-actions">
            <span className="resort-rate">{formatPKR(resort.pricePerNight)} <small>/ night</small></span>
            <button className="btn btn-primary" type="button" onClick={() => setBookingOpen(true)}>
              Check rooms<span>→</span>
            </button>
            <button
              className="btn btn-outline"
              type="button"
              onClick={() => addResort(resort)}
              disabled={addingId === resort._id}
            >
              {addingId === resort._id ? 'Adding…' : 'Add to a trip'}
            </button>
          </div>
        </div>

        <div className="detail-layout">
          <article className="detail-copy">
            <span className="kicker">The house</span>
            <h2>{resort.shortDescription}</h2>
            <p className="lead-copy">{resort.description}</p>
            <div className="amenities-block">
              <h3>Amenities</h3>
              <div className="amenity-grid">
                {(resort.amenities || []).map((amenity) => (
                  <span className="amenity-chip" key={amenity}>
                    <span aria-hidden="true">✦</span> {amenity}
                  </span>
                ))}
              </div>
            </div>
            <div className="detail-fact-row">
              <div className="detail-fact">
                <span>Check-in</span>
                <strong>{resort.checkInTime}</strong>
              </div>
              <div className="detail-fact">
                <span>Check-out</span>
                <strong>{resort.checkOutTime}</strong>
              </div>
              <div className="detail-fact">
                <span>Rooms</span>
                <strong>{resort.roomsAvailable}</strong>
              </div>
              <div className="detail-fact">
                <span>Max guests</span>
                <strong>{resort.maxGuests}</strong>
              </div>
            </div>
          </article>
          <aside className="detail-sidebar">
            <div className="detail-card">
              <span className="kicker">Find the house</span>
              <h3>{resort.destination?.name || 'Voyager resort'}</h3>
              <MapView
                center={resort.coordinates}
                zoom={12}
                height={260}
                markers={[
                  {
                    id: resort._id,
                    lat: resort.coordinates.lat,
                    lng: resort.coordinates.lng,
                    name: resort.name,
                    subtitle: resort.address,
                  },
                ]}
              />
            </div>
            {resort.destination?.slug && (
              <div className="detail-card">
                <span className="kicker">The destination</span>
                <h3>{resort.destination.name}</h3>
                <p>Plan the days around your stay.</p>
                <Link to={`/destinations/${resort.destination.slug}`} className="btn btn-outline btn-small">
                  Open destination<span>→</span>
                </Link>
              </div>
            )}
          </aside>
        </div>

        {experiences.length > 0 && (
          <section className="detail-section">
            <SectionHeader kicker="At the house" title="Spa rituals & days out" />
            <div className="services-grid">
              {experiences.map((service) => (
                <ServiceCard
                  key={service._id}
                  service={service}
                  onAdd={addService}
                  adding={addingId === service._id}
                />
              ))}
            </div>
          </section>
        )}

        <ReviewSection targetType="Resort" targetId={resort._id} onReviewChange={refetch} />
      </div>

      <ResortBookingDialog resort={resort} open={bookingOpen} onClose={() => setBookingOpen(false)} />
    </div>
  );
}
