import { Link, useParams } from 'react-router-dom';
import Img from '../components/Img';
import MapView from '../components/MapView';
import { ServiceCard, ResortCard } from '../components/Cards';
import RatingStars from '../components/RatingStars';
import ReviewSection from '../components/ReviewSection';
import { EmptyState, ErrorPanel, Loader, SectionHeader } from '../components/UI';
import useAddToTrip from '../hooks/useAddToTrip';
import { useApi } from '../hooks/useApi';
import { formatDate, formatPKR } from '../utils/format';

export default function DestinationDetail() {
  const { slug } = useParams();
  const { data, loading, error, refetch } = useApi(`/destinations/${slug}`);
  const { addService, addingId } = useAddToTrip();

  if (loading) {
    return (
      <div className="container page-shell">
        <Loader label="Opening the destination journal…" />
      </div>
    );
  }
  if (error || !data) {
    return (
      <div className="container page-shell">
        <ErrorPanel message={error?.message || 'Destination not found.'} onRetry={refetch} />
        <Link to="/destinations" className="btn btn-outline">
          Back to destinations
        </Link>
      </div>
    );
  }

  const { destination, resorts, spas, activities, guides } = data;
  const experiences = [...(spas || []), ...(activities || [])].map((service) => ({
    ...service,
    serviceType: spas?.some((spa) => spa._id === service._id) ? 'spa' : 'activity',
    priceFormatted: `PKR ${Number(service.price || 0).toLocaleString()}`,
    duration:
      service.durationMinutes >= 60
        ? `${Math.floor(service.durationMinutes / 60)} hr${service.durationMinutes % 60 ? ` ${service.durationMinutes % 60} min` : ''}`
        : `${service.durationMinutes} minutes`,
  }));

  return (
    <div className="destination-detail page-shell">
      <div className="container">
        <Link to="/destinations" className="back-link">
          ← All destinations
        </Link>
      </div>

      <div
        className="detail-hero"
        style={{ backgroundImage: `linear-gradient(180deg, rgba(52,40,32,.08), rgba(52,40,32,.72)), url(${destination.heroImage})` }}
      >
        <div className="container detail-hero-content">
          <span className="kicker detail-kicker">{destination.country}</span>
          <h1>{destination.name}</h1>
          <p>{destination.tagline}</p>
          <div className="detail-hero-meta">
            <RatingStars value={destination.ratingAverage} count={destination.ratingCount} />
            <span>From {formatPKR(destination.fromPricePKR)}</span>
            <span>{destination.bestSeason || 'Year-round'}</span>
          </div>
        </div>
      </div>

      <div className="container">
        <div className="detail-layout">
          <article className="detail-copy">
            <span className="kicker">The place</span>
            <h2>{destination.region ? `${destination.region}, ${destination.country}` : destination.country}</h2>
            <p className="lead-copy">{destination.description}</p>
            {(destination.longDescription || '').split('\n').filter(Boolean).map((paragraph, index) => (
              <p key={index}>{paragraph}</p>
            ))}
            {destination.tags?.length > 0 && (
              <div className="quiet-chip-row">
                {destination.tags.map((tag) => (
                  <span className="quiet-chip" key={tag}>
                    {tag}
                  </span>
                ))}
              </div>
            )}
          </article>

          <aside className="detail-sidebar">
            <div className="detail-card">
              <span className="kicker">Plan around this place</span>
              <h3>Make it a trip</h3>
              <p>Set your dates and budget, then add the resort, spa rituals and nearby tables that fit.</p>
              <Link className="btn btn-primary" to={`/trips?new=1&destination=${destination.slug}`}>
                Plan this destination<span>→</span>
              </Link>
              <div className="detail-fact">
                <span>Best season</span>
                <strong>{destination.bestSeason || 'Year-round'}</strong>
              </div>
              <div className="detail-fact">
                <span>Journeys from</span>
                <strong>{formatPKR(destination.fromPricePKR)}</strong>
              </div>
              <div className="detail-fact">
                <span>Resorts in this journal</span>
                <strong>{resorts?.length || 0}</strong>
              </div>
            </div>
            <div className="detail-card map-card">
              <span className="kicker">Find your bearings</span>
              <MapView
                center={destination.coordinates}
                zoom={10}
                height={240}
                markers={[
                  {
                    id: destination._id,
                    lat: destination.coordinates.lat,
                    lng: destination.coordinates.lng,
                    name: destination.name,
                    subtitle: destination.country,
                  },
                  ...(resorts || []).map((resort) => ({
                    id: resort._id,
                    lat: resort.coordinates.lat,
                    lng: resort.coordinates.lng,
                    name: resort.name,
                    subtitle: formatPKR(resort.pricePerNight),
                  })),
                ]}
              />
            </div>
          </aside>
        </div>

        {destination.gallery?.length > 1 && (
          <section className="detail-gallery">
            <SectionHeader kicker="Postcards" title="A few frames from the coast and hills" />
            <div className="gallery-grid">
              {destination.gallery.map((image, index) => (
                <div className={`gallery-cell gallery-cell-${(index % 3) + 1}`} key={`${image}-${index}`}>
                  <Img src={image} alt={`${destination.name} gallery ${index + 1}`} />
                </div>
              ))}
            </div>
          </section>
        )}

        <section className="detail-section">
          <SectionHeader kicker="Where to stay" title="Resorts & quiet retreats" />
          {resorts?.length ? (
            <div className="resort-grid">
              {resorts.map((resort) => (
                <ResortCard key={resort._id} resort={resort} />
              ))}
            </div>
          ) : (
            <EmptyState title="No resorts published yet">
              <p>Our team is still writing this part of the journal.</p>
            </EmptyState>
          )}
        </section>

        <section className="detail-section">
          <SectionHeader kicker="Things to do" title="Wellness, walks and long lunches" />
          {experiences.length ? (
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
          ) : (
            <EmptyState title="No experiences yet">
              <p>Check back soon for spa rituals and guided days.</p>
            </EmptyState>
          )}
        </section>

        {guides?.length > 0 && (
          <section className="detail-section">
            <SectionHeader kicker="From the journal" title="Read before you go" />
            <div className="guides-grid">
              {guides.map((guide) => (
                <article className="guide-card" key={guide._id}>
                  <Link to={`/guides/${guide.slug}`} className="guide-card-link">
                    <div className="guide-image">
                      <Img src={guide.coverImage} alt={guide.title} />
                    </div>
                    <div className="guide-content">
                      <span className="value-tag">{guide.readMinutes} min read</span>
                      <h3>{guide.title}</h3>
                      <p>{guide.excerpt}</p>
                      <span className="view-destination">Read →</span>
                    </div>
                  </Link>
                </article>
              ))}
            </div>
          </section>
        )}

        <ReviewSection targetType="Destination" targetId={destination._id} onReviewChange={refetch} />
        <div className="detail-footnote">
          <span className="handwritten">go slowly, stay longer</span>
          <span className="muted small">Destination photography is editorial sample imagery.</span>
        </div>
      </div>
    </div>
  );
}
