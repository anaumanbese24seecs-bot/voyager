import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate, useParams } from 'react-router-dom';
import Img from '../components/Img';
import MapView from '../components/MapView';
import { ResortCard, ServiceCard } from '../components/Cards';
import ReviewSection from '../components/ReviewSection';
import { Loader } from '../components/UI';
import DestinationPostcard from '../components/voyages/DestinationPostcard';
import VoyageDestinationCard from '../components/voyages/DestinationCard';
import PhotoFrame from '../components/voyages/PhotoFrame';
import { useApi } from '../hooks/useApi';
import useAddToTrip from '../hooks/useAddToTrip';
import useSavedPlaces, { destinationSaveKey, placeSaveKey } from '../hooks/useSavedPlaces';
import { useAuth } from '../context/AuthContext';
import {
  EXPERIENCE_CATEGORIES,
  fromCatalogueDestination,
  getDestinationByAlias,
  getDestinationBySlug,
  getSimilarDestinations,
} from '../data/destinations';
import { SKYSCANNER_URL, bookingSearchUrl } from '../utils/travel';

const SECTIONS = [
  ['about', 'About'],
  ['places', 'Places'],
  ['experiences', 'Experiences'],
  ['stay', 'Stay & travel'],
  ['itinerary', 'Itinerary'],
];

const durationLabel = (minutes) =>
  minutes >= 60 ? `${Math.floor(minutes / 60)} hr${minutes % 60 ? ` ${minutes % 60} min` : ''}` : `${minutes} minutes`;

function SaveButton({ saved, busy, onClick, label }) {
  return (
    <button
      type="button"
      className={`vx-save ${saved ? 'is-saved' : ''}`}
      onClick={onClick}
      disabled={busy}
      aria-pressed={saved}
      aria-label={`${saved ? 'Remove' : 'Save'} ${label}`}
    >
      <span aria-hidden="true">{saved ? '♥' : '♡'}</span>
      <span className="vx-save-text">{busy ? 'Saving…' : saved ? 'Saved' : 'Save'}</span>
    </button>
  );
}

function ChapterEmpty({ children }) {
  return (
    <div className="vx-chapter-empty">
      <span className="vx-hand">still writing this page…</span>
      <p>{children}</p>
    </div>
  );
}

export default function DestinationDetail() {
  const { slug } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const savedPlaces = useSavedPlaces();
  const { addService, addingId } = useAddToTrip();
  const [experienceFilter, setExperienceFilter] = useState('All');
  const [activeSection, setActiveSection] = useState('about');

  const local = getDestinationBySlug(slug);
  const alias = local ? null : getDestinationByAlias(slug);
  const catalogueSlug = local ? local.backendSlug : alias ? null : slug;
  const { data: catalogue, loading: catalogueLoading } = useApi(
    catalogueSlug ? `/destinations/${catalogueSlug}` : '',
    [catalogueSlug],
    { skip: !catalogueSlug }
  );

  const destination = useMemo(
    () => local || (catalogue?.destination ? fromCatalogueDestination(catalogue.destination) : null),
    [local, catalogue]
  );
  const catalogueId = catalogue?.destination?._id || null;

  const payloads = useMemo(() => {
    if (!destination) return {};
    const base = { destination: catalogueId, coordinates: destination.coordinates };
    const map = {
      [destinationSaveKey(destination.slug)]: {
        ...base,
        externalId: destinationSaveKey(destination.slug),
        name: destination.name,
        category: 'other',
        image: destination.heroImage || '',
        address: [destination.region, destination.country].filter(Boolean).join(', '),
        description: `Saved destination · ${destination.country}`,
      },
    };
    destination.attractions.forEach((item) => {
      const key = placeSaveKey(destination.slug, 'place', item.id);
      map[key] = {
        ...base,
        externalId: key,
        name: item.name,
        category: 'attraction',
        coordinates: item.coordinates || destination.coordinates,
        image: item.image || '',
        address: `${item.location}, ${destination.name}`,
        description: `${item.category} · ${destination.name}`,
      };
    });
    destination.experiences.forEach((item) => {
      const key = placeSaveKey(destination.slug, 'experience', item.id);
      map[key] = {
        ...base,
        externalId: key,
        name: item.name,
        category: 'other',
        image: item.image || '',
        address: destination.name,
        description: `Experience · ${item.category} · ${destination.name}`,
      };
    });
    return map;
  }, [destination, catalogueId]);

  // Complete a save that was interrupted by sign-in.
  useEffect(() => {
    const intent = location.state?.intent;
    if (!intent || !isAuthenticated || !destination) return;
    navigate(`${location.pathname}${location.search}`, { replace: true, state: null });
    if (intent.type === 'save' && payloads[intent.key]) savedPlaces.save(payloads[intent.key]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.state, isAuthenticated, destination, payloads]);

  useEffect(() => {
    if (!destination) return undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((entry) => entry.isIntersecting);
        if (visible.length) setActiveSection(visible[0].target.id);
      },
      { rootMargin: '-35% 0px -55% 0px' }
    );
    SECTIONS.forEach(([id]) => {
      const element = document.getElementById(id);
      if (element) observer.observe(element);
    });
    return () => observer.disconnect();
  }, [destination]);

  if (alias) return <Navigate to={`/destinations/${alias.slug}`} replace />;

  if (!destination) {
    if (catalogueLoading) {
      return (
        <div className="container page-shell">
          <Loader label="Opening the destination journal…" />
        </div>
      );
    }
    return (
      <div className="vx-page vx-not-found">
        <span className="vx-hand">return to sender</span>
        <h1>We couldn’t find that postcard.</h1>
        <p>This destination isn’t in the Voyager atlas yet.</p>
        <Link className="vx-btn vx-btn-primary" to="/destinations">
          Explore destinations
        </Link>
      </div>
    );
  }

  const toggleSave = (key) => payloads[key] && savedPlaces.toggle(payloads[key]);
  const destinationKey = destinationSaveKey(destination.slug);
  const similar = local ? getSimilarDestinations(destination) : [];
  const experienceCategories = ['All', ...EXPERIENCE_CATEGORIES.filter((item) => destination.experiences.some((exp) => exp.category === item))];
  const experiences = destination.experiences.filter(
    (item) => experienceFilter === 'All' || item.category === experienceFilter
  );
  const catalogueExperiences = [...(catalogue?.spas || []), ...(catalogue?.activities || [])].map((service) => ({
    ...service,
    serviceType: catalogue?.spas?.some((spa) => spa._id === service._id) ? 'spa' : 'activity',
    priceFormatted: `PKR ${Number(service.price || 0).toLocaleString()}`,
    duration: durationLabel(service.durationMinutes || 0),
  }));
  const mappedPlaces = destination.attractions.filter((item) => item.coordinates);
  const markers = [
    { id: 'centre', lat: destination.coordinates.lat, lng: destination.coordinates.lng, name: destination.name, subtitle: destination.country },
    ...mappedPlaces.map((item) => ({
      id: item.id,
      lat: item.coordinates.lat,
      lng: item.coordinates.lng,
      name: item.name,
      subtitle: `${item.category} · approximate location`,
    })),
  ];
  const factRows = [
    ['Location', destination.facts.location],
    ['Best time to visit', destination.facts.bestTime],
    ['Suggested duration', destination.facts.duration],
    ['Climate & seasons', destination.facts.climate],
    ['Nearest major airport', destination.travel.airport || 'To be confirmed'],
  ];

  const scrollTo = (id) =>
    document.getElementById(id)?.scrollIntoView({
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
      block: 'start',
    });

  return (
    <div className="vx-page vx-destination">
      {/* 1 — Destination hero */}
      <section className="vx-dest-hero">
        <Img className="vx-dest-hero-image" src={destination.heroImage} alt={`${destination.name}, ${destination.country}`} />
        <div className="vx-dest-hero-shade" aria-hidden="true" />
        <Link to="/destinations" className="vx-dest-back">
          ← All destinations
        </Link>
        <div className="vx-dest-hero-copy">
          <span className="vx-eyebrow">
            {destination.region ? `${destination.region} · ` : ''}
            {destination.country}
          </span>
          <h1>{destination.name}</h1>
          <p>{destination.intro}</p>
          <div className="vx-dest-hero-actions">
            <Link className="vx-btn vx-btn-primary" to={`/my-voyages/new?destination=${destination.slug}`}>
              Add to My Trips
            </Link>
            <button type="button" className="vx-btn vx-btn-ghost" onClick={() => scrollTo('places')}>
              Explore Places ↓
            </button>
            <SaveButton
              saved={savedPlaces.isSaved(destinationKey)}
              busy={savedPlaces.busyKey === destinationKey}
              onClick={() => toggleSave(destinationKey)}
              label={destination.name}
            />
          </div>
        </div>
        <span className="vx-hand vx-dest-hero-hand">{destination.annotation}</span>
        {destination.photoNote && <span className="vx-photo-note">{destination.photoNote}</span>}
      </section>

      <nav className="vx-chapter-nav" aria-label="Destination sections">
        <span className="vx-chapter-nav-title">{destination.name}</span>
        {SECTIONS.map(([id, label], index) => (
          <button
            key={id}
            type="button"
            className={activeSection === id ? 'is-active' : ''}
            onClick={() => scrollTo(id)}
          >
            <small>{String(index + 2).padStart(2, '0')}</small> {label}
          </button>
        ))}
      </nav>

      {/* 2 — About */}
      <section id="about" className="vx-dest-section vx-dest-about">
        <div className="vx-dest-about-copy">
          <span className="vx-index">02</span>
          <h2>
            About <em>{destination.postcard.from}</em>
          </h2>
          {destination.overview.map((paragraph, index) => (
            <p key={index} className={index === 0 ? 'vx-lead' : ''}>
              {paragraph}
            </p>
          ))}
          <dl className="vx-facts">
            {factRows.map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd className={value === 'To be confirmed' ? 'is-pending' : ''}>{value}</dd>
              </div>
            ))}
          </dl>
          <p className="vx-draft-tag">Draft · practical details will be verified before publication</p>
        </div>
        <div className="vx-dest-about-visual">
          <PhotoFrame
            className="vx-about-photo"
            src={destination.gallery[0] || destination.heroImage}
            alt={`${destination.name} editorial photograph`}
          />
          <DestinationPostcard destination={destination} className="vx-about-postcard" />
        </div>
      </section>

      {/* 3 — Places worth visiting */}
      <section id="places" className="vx-dest-section vx-dest-places">
        <header className="vx-section-head">
          <span className="vx-index">03</span>
          <h2>Places worth visiting</h2>
          <p>Landmarks and corners to anchor your days.</p>
        </header>
        {destination.attractions.length ? (
          <div className="vx-places-layout">
            <div className="vx-place-grid">
              {destination.attractions.map((item) => {
                const key = placeSaveKey(destination.slug, 'place', item.id);
                return (
                  <article className="vx-place-card" key={item.id}>
                    <PhotoFrame src={item.image} alt={item.name} />
                    <div className="vx-place-card-body">
                      <div className="vx-place-card-meta">
                        <span className="vx-tag">{item.category}</span>
                        <SaveButton
                          saved={savedPlaces.isSaved(key)}
                          busy={savedPlaces.busyKey === key}
                          onClick={() => toggleSave(key)}
                          label={item.name}
                        />
                      </div>
                      <h3>{item.name}</h3>
                      <p>{item.description}</p>
                      <span className="vx-place-location">⌖ {item.location}</span>
                    </div>
                  </article>
                );
              })}
            </div>
            <aside className="vx-places-map">
              <MapView center={destination.coordinates} zoom={mappedPlaces.length ? 10 : 11} height={460} markers={markers} />
              <p>
                {mappedPlaces.length
                  ? 'Pins show approximate locations — confirm on arrival.'
                  : 'Individual place pins will be added once locations are verified.'}
              </p>
            </aside>
          </div>
        ) : (
          <ChapterEmpty>Places for {destination.name} haven’t been curated yet.</ChapterEmpty>
        )}
      </section>

      {/* 4 — Things to experience */}
      <section id="experiences" className="vx-dest-section vx-dest-experiences">
        <header className="vx-section-head">
          <span className="vx-index">04</span>
          <h2>Things to experience</h2>
          <p>Adventure, culture, food and quieter moments.</p>
        </header>
        {destination.experiences.length > 0 && (
          <div className="vx-chip-row" role="group" aria-label="Filter experiences">
            {experienceCategories.map((item) => (
              <button
                key={item}
                type="button"
                aria-pressed={experienceFilter === item}
                className={experienceFilter === item ? 'is-active' : ''}
                onClick={() => setExperienceFilter(item)}
              >
                {item}
              </button>
            ))}
          </div>
        )}
        {experiences.length ? (
          <div className="vx-experience-grid">
            {experiences.map((item, index) => {
              const key = placeSaveKey(destination.slug, 'experience', item.id);
              return (
                <article className={`vx-experience-card ${index % 3 === 1 ? 'is-offset' : ''}`} key={item.id}>
                  <PhotoFrame src={item.image} alt={item.name} />
                  <div className="vx-experience-card-body">
                    <span className="vx-tag vx-tag-olive">{item.category}</span>
                    <h3>{item.name}</h3>
                    <p>{item.description}</p>
                    <SaveButton
                      saved={savedPlaces.isSaved(key)}
                      busy={savedPlaces.busyKey === key}
                      onClick={() => toggleSave(key)}
                      label={item.name}
                    />
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <ChapterEmpty>Experiences for {destination.name} are on their way.</ChapterEmpty>
        )}
        {catalogueExperiences.length > 0 && (
          <div className="vx-catalogue-block">
            <h3>Bookable through the Voyager catalogue</h3>
            <div className="services-grid">
              {catalogueExperiences.map((service) => (
                <ServiceCard key={service._id} service={service} onAdd={addService} adding={addingId === service._id} />
              ))}
            </div>
          </div>
        )}
      </section>

      {/* 5 — Where to stay & getting there */}
      <section id="stay" className="vx-dest-section vx-dest-stay">
        <header className="vx-section-head">
          <span className="vx-index">05</span>
          <h2>Where to stay & getting there</h2>
          <p>Neighbourhoods to search, and how to arrive.</p>
        </header>
        <div className="vx-stay-layout">
          <div className="vx-stay-grid">
            {destination.stays.length ? (
              destination.stays.map((item) => (
                <article className="vx-stay-card" key={item.id}>
                  <PhotoFrame src={item.image} alt={`Stays in ${item.name}`} />
                  <div className="vx-stay-card-body">
                    <span className="vx-tag">{item.kind}</span>
                    <h3>{item.name}</h3>
                    <p>{item.description}</p>
                    <a href={bookingSearchUrl(item.bookingQuery)} target="_blank" rel="noopener noreferrer">
                      Search stays on Booking.com ↗
                    </a>
                  </div>
                </article>
              ))
            ) : (
              <ChapterEmpty>Stay recommendations are being written.</ChapterEmpty>
            )}
          </div>
          <aside className="vx-getting-there">
            <span className="vx-hand">getting there</span>
            <h3>Arriving in {destination.postcard.from}</h3>
            <p>{destination.travel.overview || 'Travel notes to be added.'}</p>
            <dl>
              <div>
                <dt>Nearest major airport</dt>
                <dd>{destination.travel.airport || 'To be confirmed'}</dd>
              </div>
            </dl>
            <a className="vx-btn vx-btn-primary" href={SKYSCANNER_URL} target="_blank" rel="noopener noreferrer">
              Find Flights on Skyscanner ↗
            </a>
            <a
              className="vx-btn vx-btn-outline"
              href={bookingSearchUrl(`${destination.name}, ${destination.country}`)}
              target="_blank"
              rel="noopener noreferrer"
            >
              Find Accommodation on Booking.com ↗
            </a>
            <small>Voyager doesn’t take bookings or payments. Prices and availability are shown by each provider.</small>
          </aside>
        </div>
        {catalogue?.resorts?.length > 0 && (
          <div className="vx-catalogue-block">
            <h3>In the Voyager resort collection</h3>
            <div className="resort-grid">
              {catalogue.resorts.map((resort) => (
                <ResortCard key={resort._id} resort={resort} />
              ))}
            </div>
          </div>
        )}
      </section>

      {/* 6 — Suggested itinerary */}
      <section id="itinerary" className="vx-dest-section vx-dest-itinerary">
        <header className="vx-section-head">
          <span className="vx-index">06</span>
          <h2>A suggested itinerary</h2>
          <p>A gentle starting point — make it yours in My Voyages.</p>
        </header>
        {destination.itinerary.length ? (
          <>
            <ol className="vx-sample-days">
              {destination.itinerary.map((day) => (
                <li key={day.day} className="vx-sample-day">
                  <div className="vx-sample-day-head">
                    <span className="vx-sample-day-number">{String(day.day).padStart(2, '0')}</span>
                    <div>
                      <small>Day {day.day}</small>
                      <h3>{day.title}</h3>
                    </div>
                    <PhotoFrame src={day.image} alt={`Day ${day.day} in ${destination.name}`} />
                  </div>
                  <ul className="vx-sample-stops">
                    {day.stops.map((stopItem, index) => (
                      <li key={`${stopItem.place}-${index}`}>
                        <time>{stopItem.time}</time>
                        <div>
                          <strong>{stopItem.place}</strong>
                          <span>{stopItem.activity}</span>
                          <p>{stopItem.description}</p>
                          <small>Duration: {stopItem.duration || 'to be confirmed'}</small>
                        </div>
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ol>
            <div className="vx-itinerary-cta">
              <p>
                Start a trip with these {destination.itinerary.length} days already in place, then rearrange,
                remove and add your own.
              </p>
              <Link
                className="vx-btn vx-btn-primary"
                to={`/my-voyages/new?destination=${destination.slug}&template=suggested`}
              >
                Add This Itinerary to My Trips
              </Link>
            </div>
          </>
        ) : (
          <ChapterEmpty>A suggested itinerary for {destination.name} is coming soon.</ChapterEmpty>
        )}
      </section>

      {catalogue?.guides?.length > 0 && (
        <section className="vx-dest-section">
          <header className="vx-section-head">
            <span className="vx-index">✦</span>
            <h2>Read before you go</h2>
          </header>
          <div className="guides-grid">
            {catalogue.guides.map((guide) => (
              <article className="guide-card" key={guide._id}>
                <Link to={`/guides/${guide.slug}`} className="guide-card-link">
                  <div className="guide-image">
                    <Img src={guide.coverImage} alt={guide.title} />
                  </div>
                  <div className="guide-content">
                    <span className="value-tag">{guide.readMinutes} min read</span>
                    <h3>{guide.title}</h3>
                    <p>{guide.excerpt}</p>
                  </div>
                </Link>
              </article>
            ))}
          </div>
        </section>
      )}

      {similar.length > 0 && (
        <section className="vx-dest-section vx-similar">
          <header className="vx-section-head">
            <span className="vx-index">✦</span>
            <h2>If you love {destination.postcard.from}</h2>
            <p>Similar destinations to explore next.</p>
          </header>
          <div className="vx-card-row">
            {similar.map((item, index) => (
              <VoyageDestinationCard key={item.slug} destination={item} tilt={index % 2 ? 1 : -1} />
            ))}
          </div>
        </section>
      )}

      {catalogueId && (
        <div className="vx-dest-section">
          <ReviewSection targetType="Destination" targetId={catalogueId} />
        </div>
      )}

      <p className="vx-content-note">
        Prototype content: descriptions are placeholder copy, practical details are marked “To be confirmed”, and
        photography is editorial sample imagery that may not show the exact place.
      </p>
    </div>
  );
}
