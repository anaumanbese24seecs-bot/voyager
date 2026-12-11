import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Img from '../components/Img';
import { ErrorPanel, Loader } from '../components/UI';
import PhotoFrame from '../components/voyages/PhotoFrame';
import { useApi } from '../hooks/useApi';
import useSavedPlaces, { DESTINATION_KEY_PREFIX } from '../hooks/useSavedPlaces';
import { useAuth } from '../context/AuthContext';
import { getDestinationBySlug, getDestinationForCatalogue } from '../data/destinations';
import { formatDateRange, isoDate } from '../utils/format';
import { STATUS_LABELS, tripPhase } from '../utils/itinerary';
import { SKYSCANNER_URL, bookingSearchUrl } from '../utils/travel';

const pad = (value) => String(value).padStart(2, '0');
const WEEKDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

const tripCover = (trip) =>
  trip.coverImage || getDestinationForCatalogue(trip.destination)?.heroImage || trip.destination?.heroImage;

function TripCard({ trip, muted = false }) {
  return (
    <article className={`vx-trip-card ${muted ? 'is-muted' : ''}`}>
      <Link to={`/my-voyages/trips/${trip._id}`} className="vx-trip-card-photo" tabIndex={-1} aria-hidden="true">
        <Img src={tripCover(trip)} alt="" />
        <span className={`vx-status vx-status-${trip.status}`}>{STATUS_LABELS[trip.status] || trip.status}</span>
      </Link>
      <div className="vx-trip-card-body">
        <span className="vx-trip-card-place">
          {trip.destination?.name}
          {trip.destination?.country ? `, ${trip.destination.country}` : ''}
        </span>
        <h3>{trip.title}</h3>
        <p>{formatDateRange(trip.startDate, trip.endDate)}</p>
        <div className="vx-trip-card-foot">
          <span>
            {trip.itemCount || 0} {trip.itemCount === 1 ? 'plan' : 'plans'}
          </span>
          <Link to={`/my-voyages/trips/${trip._id}`} className="vx-text-link">
            View Trip →
          </Link>
        </div>
      </div>
    </article>
  );
}

function MiniCalendar({ trips }) {
  const [cursor, setCursor] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });
  const today = isoDate();
  const ranges = trips
    .filter((trip) => trip.status !== 'cancelled')
    .map((trip) => ({ start: isoDate(trip.startDate), end: isoDate(trip.endDate), title: trip.title }));
  const first = new Date(Date.UTC(cursor.year, cursor.month, 1));
  const offset = (first.getUTCDay() + 6) % 7;
  const daysInMonth = new Date(Date.UTC(cursor.year, cursor.month + 1, 0)).getUTCDate();
  const cells = [...Array(offset).fill(null), ...Array.from({ length: daysInMonth }, (_, index) => index + 1)];
  const shift = (delta) =>
    setCursor((current) => {
      const date = new Date(Date.UTC(current.year, current.month + delta, 1));
      return { year: date.getUTCFullYear(), month: date.getUTCMonth() };
    });

  return (
    <div className="vx-calendar">
      <div className="vx-calendar-head">
        <button type="button" onClick={() => shift(-1)} aria-label="Previous month">
          ‹
        </button>
        <strong>{first.toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' })}</strong>
        <button type="button" onClick={() => shift(1)} aria-label="Next month">
          ›
        </button>
      </div>
      <div className="vx-calendar-grid">
        {WEEKDAYS.map((day, index) => (
          <span key={`${day}-${index}`} className="vx-calendar-weekday">
            {day}
          </span>
        ))}
        {cells.map((day, index) => {
          if (!day) return <span key={`blank-${index}`} />;
          const iso = `${cursor.year}-${pad(cursor.month + 1)}-${pad(day)}`;
          const trip = ranges.find((range) => iso >= range.start && iso <= range.end);
          return (
            <span
              key={iso}
              className={`vx-calendar-day ${trip ? 'is-trip' : ''} ${iso === today ? 'is-today' : ''}`}
              title={trip ? trip.title : undefined}
            >
              {day}
            </span>
          );
        })}
      </div>
      <p className="vx-calendar-key">
        <span /> Travel days
      </p>
    </div>
  );
}

export default function MyVoyages() {
  const { user } = useAuth();
  const { data: trips, loading, error, refetch } = useApi('/trips');
  const savedPlaces = useSavedPlaces();

  const { upcoming, past } = useMemo(() => {
    const list = trips || [];
    return {
      upcoming: list.filter((trip) => tripPhase(trip) === 'upcoming'),
      past: list.filter((trip) => tripPhase(trip) !== 'upcoming').reverse(),
    };
  }, [trips]);

  const savedDestinations = savedPlaces.saved.filter((place) => place.externalId?.startsWith(DESTINATION_KEY_PREFIX));
  const otherSaved = savedPlaces.saved.filter((place) => !place.externalId?.startsWith(DESTINATION_KEY_PREFIX));
  const nextTrip = upcoming.find((trip) => isoDate(trip.startDate) >= isoDate());
  const daysToGo = nextTrip
    ? Math.round((new Date(`${isoDate(nextTrip.startDate)}T00:00:00Z`) - new Date(`${isoDate()}T00:00:00Z`)) / 86400000)
    : null;
  const firstName = user?.name?.split(' ')[0] || 'traveller';

  return (
    <div className="vx-page vx-voyages">
      <header className="vx-voyages-hero">
        <div>
          <span className="vx-hand">welcome back, {firstName}</span>
          <h1>
            My <em>Voyages</em>
          </h1>
          <p>Your trips, saved places and itineraries — all in one travel journal.</p>
        </div>
        <div className="vx-voyages-hero-actions">
          <Link className="vx-btn vx-btn-primary" to="/my-voyages/new">
            + Create New Trip
          </Link>
          <Link className="vx-btn vx-btn-outline" to="/destinations">
            Find inspiration
          </Link>
        </div>
        <dl className="vx-voyages-stats">
          <div>
            <dt>Upcoming</dt>
            <dd>{upcoming.length}</dd>
          </div>
          <div>
            <dt>Past trips</dt>
            <dd>{past.length}</dd>
          </div>
          <div>
            <dt>Saved destinations</dt>
            <dd>{savedDestinations.length}</dd>
          </div>
          <div>
            <dt>Saved places</dt>
            <dd>{otherSaved.length}</dd>
          </div>
        </dl>
      </header>

      <div className="vx-voyages-layout">
        <div className="vx-voyages-main">
          <section className="vx-journal-section" aria-labelledby="upcoming-title">
            <header>
              <span className="vx-index">01</span>
              <h2 id="upcoming-title">Upcoming trips</h2>
            </header>
            {error ? (
              <ErrorPanel message={error.message} onRetry={refetch} />
            ) : loading ? (
              <Loader label="Opening your journals…" />
            ) : upcoming.length ? (
              <div className="vx-trip-grid">
                {upcoming.map((trip) => (
                  <TripCard key={trip._id} trip={trip} />
                ))}
                <Link to="/my-voyages/new" className="vx-trip-add">
                  <span>+</span>
                  New trip
                </Link>
              </div>
            ) : (
              <div className="vx-empty vx-empty-inline">
                <span className="vx-hand">a blank page…</span>
                <h3>No trips planned yet</h3>
                <p>Choose a destination, set your dates, and start shaping the days.</p>
                <Link className="vx-btn vx-btn-primary" to="/my-voyages/new">
                  Create your first trip
                </Link>
              </div>
            )}
          </section>

          {past.length > 0 && (
            <section className="vx-journal-section" aria-labelledby="past-title">
              <header>
                <span className="vx-index">02</span>
                <h2 id="past-title">Past trips</h2>
              </header>
              <div className="vx-trip-grid">
                {past.map((trip) => (
                  <TripCard key={trip._id} trip={trip} muted />
                ))}
              </div>
            </section>
          )}

          <section className="vx-journal-section" aria-labelledby="saved-destinations-title">
            <header>
              <span className="vx-index">03</span>
              <h2 id="saved-destinations-title">Saved destinations</h2>
            </header>
            {savedPlaces.error ? (
              <ErrorPanel message={savedPlaces.error.message} onRetry={savedPlaces.refetch} />
            ) : savedDestinations.length ? (
              <div className="vx-saved-destinations">
                {savedDestinations.map((place) => {
                  const slug = place.externalId.slice(DESTINATION_KEY_PREFIX.length);
                  const record = getDestinationBySlug(slug);
                  return (
                    <article className="vx-saved-postcard" key={place._id}>
                      <Link to={`/destinations/${slug}`}>
                        <PhotoFrame src={place.image || record?.heroImage} alt={place.name} />
                        <span>
                          <small>Postcard from</small>
                          <strong>{record?.postcard.from || place.name}</strong>
                        </span>
                      </Link>
                      <button
                        type="button"
                        onClick={() => savedPlaces.remove(place)}
                        disabled={savedPlaces.busyKey === place.externalId}
                        aria-label={`Remove ${place.name} from saved destinations`}
                      >
                        Remove
                      </button>
                    </article>
                  );
                })}
              </div>
            ) : (
              <p className="vx-muted">
                Tap ♡ on any destination to keep it here. <Link to="/destinations">Explore destinations →</Link>
              </p>
            )}
          </section>

          <section className="vx-journal-section" aria-labelledby="saved-places-title">
            <header>
              <span className="vx-index">04</span>
              <h2 id="saved-places-title">Saved places & experiences</h2>
            </header>
            {otherSaved.length ? (
              <ul className="vx-saved-list">
                {otherSaved.map((place) => {
                  const slug = place.externalId?.startsWith('voyager-') ? place.externalId.split(':')[1] : null;
                  const record = slug ? getDestinationBySlug(slug) : null;
                  return (
                    <li key={place._id}>
                      <PhotoFrame src={place.image} alt={place.name} />
                      <div>
                        <strong>{place.name}</strong>
                        <span>{place.description || place.address}</span>
                        {record ? (
                          <Link to={`/destinations/${record.slug}`}>{record.name} →</Link>
                        ) : (
                          place.destination?.name && <small>{place.destination.name}</small>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => savedPlaces.remove(place)}
                        disabled={savedPlaces.busyKey === (place.externalId || place._id)}
                        aria-label={`Remove ${place.name} from saved places`}
                      >
                        Remove
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="vx-muted">Saved attractions and experiences will appear here.</p>
            )}
          </section>
        </div>

        <aside className="vx-voyages-aside">
          <div className="vx-aside-card vx-countdown">
            {nextTrip ? (
              <>
                <span className="vx-eyebrow">Next departure</span>
                <strong>{daysToGo === 0 ? 'Today' : daysToGo}</strong>
                <span>{daysToGo === 0 ? 'Bon voyage!' : `${daysToGo === 1 ? 'day' : 'days'} until ${nextTrip.title}`}</span>
              </>
            ) : (
              <>
                <span className="vx-eyebrow">Next departure</span>
                <p>No departure on the calendar yet.</p>
              </>
            )}
          </div>
          <div className="vx-aside-card">
            <span className="vx-eyebrow">Travel calendar</span>
            <MiniCalendar trips={trips || []} />
          </div>
          <div className="vx-aside-card vx-quick-links">
            <span className="vx-eyebrow">Quick links</span>
            <a href={SKYSCANNER_URL} target="_blank" rel="noopener noreferrer">
              Find flights · Skyscanner ↗
            </a>
            <a href={bookingSearchUrl(nextTrip?.destination?.name || '')} target="_blank" rel="noopener noreferrer">
              Find stays · Booking.com ↗
            </a>
            <Link to="/destinations">Explore destinations →</Link>
            <Link to="/nearby">Explore nearby places →</Link>
          </div>
          <blockquote className="vx-quote">
            “Travel is the only thing you buy that makes you richer.”
          </blockquote>
        </aside>
      </div>
    </div>
  );
}
