import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Img from '../components/Img';
import MapView from '../components/MapView';
import RatingStars from '../components/RatingStars';
import ReviewSection from '../components/ReviewSection';
import BookingDialog from '../components/BookingDialog';
import { ServiceCard } from '../components/Cards';
import { ErrorPanel, Loader, Notice } from '../components/UI';
import { useApi } from '../hooks/useApi';
import useAddToTrip from '../hooks/useAddToTrip';
import { formatPKR, to12Hour } from '../utils/format';

export default function ExperienceDetail({ serviceType = 'spa' }) {
  const { slug } = useParams();
  const endpoint = serviceType === 'spa' ? `/spa-services/${slug}` : `/activities/${slug}`;
  const { data, loading, error, refetch } = useApi(endpoint);
  const { addService, addingId } = useAddToTrip();
  const [bookingOpen, setBookingOpen] = useState(false);

  if (loading) {
    return (
      <div className="container page-shell">
        <Loader label="Opening the treatment book…" />
      </div>
    );
  }
  if (error || !data?.service) {
    return (
      <div className="container page-shell">
        <ErrorPanel message={error?.message || 'Experience not found.'} onRetry={refetch} />
        <Link to={serviceType === 'spa' ? '/spa' : '/activities'} className="btn btn-outline">
          Back to all experiences
        </Link>
      </div>
    );
  }

  const { service, related } = data;
  const latitude = service.coordinates?.lat;
  const longitude = service.coordinates?.lng;

  return (
    <div className="experience-detail page-shell">
      <div className="container">
        <Link to={serviceType === 'spa' ? '/spa' : '/activities'} className="back-link">
          ← All {serviceType === 'spa' ? 'spa & wellness' : 'activities'}
        </Link>

        <div className="experience-detail-grid">
          <div className="experience-detail-media">
            <Img src={service.image} alt={service.name} className="experience-main-image" />
            {service.gallery?.length > 1 && (
              <div className="experience-thumbs">
                {service.gallery.slice(0, 3).map((image, index) => (
                  <div className="experience-thumb" key={`${image}-${index}`}>
                    <Img src={image} alt={`${service.name} view ${index + 1}`} />
                  </div>
                ))}
              </div>
            )}
          </div>

          <aside className="booking-panel">
            <span className="kicker">{service.category}</span>
            <h1>{service.name}</h1>
            <RatingStars value={service.ratingAverage} count={service.ratingCount} />
            <p className="booking-panel-copy">{service.shortDescription || service.description}</p>
            <div className="booking-facts">
              <div>
                <span>Duration</span>
                <strong>{service.duration}</strong>
              </div>
              <div>
                <span>Where</span>
                <strong>{service.location}</strong>
              </div>
              <div>
                <span>From</span>
                <strong>{formatPKR(service.price)}</strong>
              </div>
            </div>
            {service.slotTimes?.length > 0 && (
              <div className="slot-preview">
                <span className="muted small">Usual slots</span>
                <div className="slot-inline">
                  {service.slotTimes.map((time) => (
                    <span className="quiet-chip" key={time}>
                      {to12Hour(time)}
                    </span>
                  ))}
                </div>
              </div>
            )}
            <button className="btn btn-primary booking-cta" type="button" onClick={() => setBookingOpen(true)}>
              Check availability<span>→</span>
            </button>
            <button
              className="btn btn-outline booking-cta"
              type="button"
              onClick={() => addService(service)}
              disabled={addingId === service._id}
            >
              {addingId === service._id ? 'Adding…' : 'Add to a trip'}
              {addingId !== service._id && <span>→</span>}
            </button>
            <p className="muted small">No payment is taken online. Booking requests are confirmed by the resort.</p>
          </aside>
        </div>

        <div className="detail-layout experience-copy-layout">
          <article className="detail-copy">
            <span className="kicker">The experience</span>
            <h2>{service.name}</h2>
            <p className="lead-copy">{service.description}</p>

            {service.benefits?.length > 0 && (
              <div className="detail-block">
                <h3>What it is good for</h3>
                <ul className="detail-list">
                  {service.benefits.map((benefit) => (
                    <li key={benefit}>{benefit}</li>
                  ))}
                </ul>
              </div>
            )}
            {service.includes?.length > 0 && (
              <div className="detail-block">
                <h3>What is included</h3>
                <ul className="detail-list">
                  {service.includes.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            )}
            {service.difficulty && service.difficulty !== 'Not applicable' && (
              <div className="detail-block">
                <h3>Difficulty</h3>
                <p>{service.difficulty}</p>
              </div>
            )}
            <Notice tone="info" title="Booking and availability">
              The slot list is live: availability is calculated from confirmed and pending Voyager
              bookings, then checked again by the server when you submit. A slot is never double-booked
              beyond its published capacity.
            </Notice>
          </article>

          <aside className="detail-sidebar">
            <div className="detail-card">
              <span className="kicker">Where you will be</span>
              <h3>{service.location}</h3>
              <p>{service.resort?.name || service.destination?.name || 'Voyager resort'}</p>
              {Number.isFinite(latitude) && Number.isFinite(longitude) ? (
                <MapView
                  center={{ lat: latitude, lng: longitude }}
                  zoom={13}
                  height={230}
                  markers={[
                    {
                      id: service._id,
                      lat: latitude,
                      lng: longitude,
                      name: service.name,
                      subtitle: service.location,
                    },
                  ]}
                />
              ) : (
                <div className="map-fallback">Map coordinates are not published for this experience.</div>
              )}
            </div>
            <div className="detail-card">
              <span className="kicker">Practical notes</span>
              <div className="detail-fact">
                <span>Duration</span>
                <strong>{service.duration}</strong>
              </div>
              <div className="detail-fact">
                <span>Price</span>
                <strong>{formatPKR(service.price)}</strong>
              </div>
              <div className="detail-fact">
                <span>Capacity per slot</span>
                <strong>{service.capacityPerSlot}</strong>
              </div>
              {service.resort?.slug && (
                <Link className="btn btn-outline btn-small" to={`/resorts/${service.resort.slug}`}>
                  View the resort<span>→</span>
                </Link>
              )}
            </div>
          </aside>
        </div>

        {related?.length > 0 && (
          <section className="detail-section">
            <div className="section-header section-header-left">
              <span className="kicker">You might also like</span>
              <h2>More from the journal</h2>
            </div>
            <div className="services-grid">
              {related.map((item) => (
                <ServiceCard key={item._id} service={item} onAdd={addService} adding={addingId === item._id} />
              ))}
            </div>
          </section>
        )}

        <ReviewSection
          targetType={serviceType === 'spa' ? 'SpaService' : 'Activity'}
          targetId={service._id}
          onReviewChange={refetch}
        />
      </div>

      <BookingDialog
        service={service}
        serviceType={serviceType}
        open={bookingOpen}
        onClose={() => setBookingOpen(false)}
      />
    </div>
  );
}
