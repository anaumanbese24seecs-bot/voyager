import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import VoyageDestinationCard from '../components/voyages/DestinationCard';
import DestinationPostcard from '../components/voyages/DestinationPostcard';
import DestinationSearch from '../components/voyages/DestinationSearch';
import { useApi } from '../hooks/useApi';
import {
  CATEGORIES,
  CONTINENTS,
  DESTINATIONS,
  TRAVEL_STYLES,
  fromCatalogueDestination,
  getDestinationForCatalogue,
  lorem,
} from '../data/destinations';

const matchesQuery = (destination, query) => {
  const term = query.trim().toLowerCase();
  if (!term) return true;
  return [destination.name, destination.country, destination.region, ...destination.categories, ...destination.styles]
    .join(' ')
    .toLowerCase()
    .includes(term);
};

export default function Destinations() {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [country, setCountry] = useState('');
  const [continent, setContinent] = useState('');
  const [styles, setStyles] = useState([]);

  // Destinations added through the admin catalogue appear automatically in the template.
  const { data: catalogue } = useApi('/destinations?limit=100');
  const allDestinations = useMemo(() => {
    const extra = (catalogue || [])
      .filter((record) => !getDestinationForCatalogue(record))
      .map(fromCatalogueDestination);
    return [...DESTINATIONS, ...extra];
  }, [catalogue]);

  const countries = useMemo(
    () => [...new Set(allDestinations.map((destination) => destination.country))].sort(),
    [allDestinations]
  );

  const filtersActive = Boolean(query.trim() || category !== 'All' || country || continent || styles.length);

  const results = useMemo(
    () =>
      allDestinations.filter(
        (destination) =>
          matchesQuery(destination, query) &&
          (category === 'All' || destination.categories.includes(category)) &&
          (!country || destination.country === country) &&
          (!continent || destination.continent === continent) &&
          styles.every((style) => destination.styles.includes(style))
      ),
    [allDestinations, query, category, country, continent, styles]
  );

  const featured = allDestinations.filter((destination) => destination.featured).slice(0, 4);
  const pakistan = allDestinations.filter((destination) => destination.country === 'Pakistan');
  const popular = allDestinations.filter((destination) => destination.popular);
  const [lead, ...supporting] = featured;

  const toggleStyle = (style) =>
    setStyles((current) => (current.includes(style) ? current.filter((item) => item !== style) : [...current, style]));

  const clearFilters = () => {
    setQuery('');
    setCategory('All');
    setCountry('');
    setContinent('');
    setStyles([]);
  };

  return (
    <div className="vx-page vx-explore">
      <section className="vx-explore-hero">
        <div className="vx-explore-hero-copy">
          <span className="vx-eyebrow">The Voyager atlas · {allDestinations.length} destinations</span>
          <h1>
            Explore <em>Destinations</em>
          </h1>
          <p>{lorem(2, 1)}</p>
          <DestinationSearch value={query} onChange={setQuery} />
          <span className="vx-hand vx-explore-hand">from Hunza to Kyoto ↘</span>
        </div>
        <div className="vx-explore-hero-postcards" aria-hidden="true">
          {['japan', 'hunza', 'amalfi-coast'].map((slug, index) => {
            const destination = DESTINATIONS.find((item) => item.slug === slug);
            return (
              <DestinationPostcard
                key={slug}
                destination={destination}
                compact
                className={`vx-floating-postcard vx-floating-postcard-${index + 1}`}
              />
            );
          })}
        </div>
      </section>

      <div className="vx-marquee" aria-hidden="true">
        <div>
          {[0, 1].map((copy) => (
            <span key={copy}>
              Postcards from somewhere ✦ Mountain air ✦ Long lunches ✦ Old stone streets ✦ Salt water ✦ Slow mornings ✦
            </span>
          ))}
        </div>
      </div>

      <section className="vx-explore-filters" aria-label="Filter destinations">
        <div className="vx-category-tabs" role="tablist" aria-label="Destination categories">
          {['All', ...CATEGORIES].map((item) => (
            <button
              key={item}
              type="button"
              role="tab"
              aria-selected={category === item}
              className={category === item ? 'is-active' : ''}
              onClick={() => setCategory(item)}
            >
              {item}
            </button>
          ))}
        </div>
        <div className="vx-filter-row">
          <label className="vx-select">
            <span>Country</span>
            <select value={country} onChange={(event) => setCountry(event.target.value)}>
              <option value="">All countries</option>
              {countries.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </label>
          <label className="vx-select">
            <span>Region</span>
            <select value={continent} onChange={(event) => setContinent(event.target.value)}>
              <option value="">All regions</option>
              {CONTINENTS.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </label>
          <div className="vx-style-chips" role="group" aria-label="Travel style">
            <span>Travel style</span>
            <div>
              {TRAVEL_STYLES.map((style) => (
                <button
                  key={style}
                  type="button"
                  aria-pressed={styles.includes(style)}
                  className={styles.includes(style) ? 'is-active' : ''}
                  onClick={() => toggleStyle(style)}
                >
                  {style}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {!filtersActive && lead && (
        <section className="vx-section vx-featured" aria-labelledby="featured-title">
          <header className="vx-section-head">
            <span className="vx-index">01</span>
            <h2 id="featured-title">Featured postcards</h2>
            <p>{lorem(1, 4)}</p>
          </header>
          <div className="vx-featured-grid">
            <VoyageDestinationCard destination={lead} size="large" />
            <div className="vx-featured-stack">
              {supporting.map((destination, index) => (
                <VoyageDestinationCard
                  key={destination.slug}
                  destination={destination}
                  size="compact"
                  tilt={index % 2 ? 1.2 : -1.2}
                />
              ))}
            </div>
          </div>
        </section>
      )}

      {!filtersActive && pakistan.length > 0 && (
        <section className="vx-section vx-home-country" aria-labelledby="pakistan-title">
          <header className="vx-section-head">
            <span className="vx-index">02</span>
            <h2 id="pakistan-title">Closer to home</h2>
            <p>Pakistan’s mountains, valleys and cities — {lorem(1, 2).toLowerCase()}</p>
          </header>
          <div className="vx-card-row">
            {pakistan.map((destination, index) => (
              <VoyageDestinationCard key={destination.slug} destination={destination} tilt={index % 2 ? 1 : -1} />
            ))}
          </div>
        </section>
      )}

      {!filtersActive && (
        <section className="vx-section" aria-labelledby="popular-title">
          <header className="vx-section-head">
            <span className="vx-index">03</span>
            <h2 id="popular-title">Popular right now</h2>
            <p>{lorem(1, 6)}</p>
          </header>
          <div className="vx-card-grid">
            {popular.map((destination) => (
              <VoyageDestinationCard key={destination.slug} destination={destination} />
            ))}
          </div>
        </section>
      )}

      <section className="vx-section" aria-labelledby="all-title">
        <header className="vx-section-head">
          <span className="vx-index">{filtersActive ? '✦' : '04'}</span>
          <h2 id="all-title">{filtersActive ? 'Your search' : 'Every destination'}</h2>
          <p aria-live="polite">
            {results.length} {results.length === 1 ? 'destination' : 'destinations'}
            {filtersActive && (
              <button type="button" className="vx-link-button" onClick={clearFilters}>
                Clear filters
              </button>
            )}
          </p>
        </header>
        {results.length ? (
          <div className="vx-card-grid">
            {results.map((destination) => (
              <VoyageDestinationCard key={destination.slug} destination={destination} />
            ))}
          </div>
        ) : (
          <div className="vx-empty">
            <span className="vx-hand">no postcards here…</span>
            <h3>Nothing matches those filters yet</h3>
            <p>Try a broader region, fewer travel styles, or another search.</p>
            <button type="button" className="vx-btn vx-btn-primary" onClick={clearFilters}>
              Clear filters
            </button>
          </div>
        )}
      </section>

      <section className="vx-explore-cta">
        <span className="vx-hand">a summer somewhere</span>
        <h2>Turn a postcard into a plan.</h2>
        <p>Save the places that catch your eye, then shape them into a day-by-day voyage.</p>
        <Link to="/my-voyages" className="vx-btn vx-btn-cream">
          Open My Voyages ↗
        </Link>
      </section>

      <p className="vx-content-note">
        Prototype content: descriptions are placeholder copy and practical details are marked “To be confirmed”.
      </p>
    </div>
  );
}
