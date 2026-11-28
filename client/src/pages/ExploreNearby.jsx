import { useEffect, useMemo, useState } from 'react';
import Img from '../components/Img';
import MapView from '../components/MapView';
import Modal from '../components/Modal';
import RatingStars from '../components/RatingStars';
import { EmptyState, ErrorPanel, Loader, Notice, PageHeader } from '../components/UI';
import { useApi, useDebouncedValue } from '../hooks/useApi';
import useAddToTrip from '../hooks/useAddToTrip';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import api, { getApiError } from '../api/client';
import { formatPKR } from '../utils/format';

const CATEGORIES = [
  ['restaurant', 'Restaurants'],
  ['cafe', 'Cafés'],
  ['attraction', 'Attractions'],
  ['park', 'Parks & gardens'],
  ['hiking', 'Walks & viewpoints'],
  ['amusement', 'Amusement'],
];

const DIETARY = ['Halal', 'Vegetarian', 'Vegan', 'Gluten free'];

const CATEGORY_IMAGE = {
  restaurant: '/images/dining.jpg',
  cafe: '/images/guide-amalfi.jpg',
  attraction: '/images/guide-hunza.jpg',
  park: '/images/bali-ubud.jpg',
  hiking: '/images/hiking.jpg',
  amusement: '/images/kayak.jpg',
};

const placeImage = (place) => place.image || CATEGORY_IMAGE[place.category] || '/images/hunza-valley.jpg';

export default function ExploreNearby() {
  const { isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const { addPlace, addingId } = useAddToTrip();
  const { data: trips } = useApi('/trips', [], { skip: !isAuthenticated });
  const { data: destinations } = useApi('/destinations?limit=40');
  const [centerChoice, setCenterChoice] = useState('');
  const [categories, setCategories] = useState([]);
  const [radius, setRadius] = useState('8');
  const [maxCost, setMaxCost] = useState('');
  const [minRating, setMinRating] = useState('');
  const [cuisine, setCuisine] = useState('');
  const [dietary, setDietary] = useState([]);
  const [openNow, setOpenNow] = useState(false);
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('distance');
  const [activeId, setActiveId] = useState(null);
  const [selectedPlace, setSelectedPlace] = useState(null);
  const [savedKeys, setSavedKeys] = useState(new Set());
  const [savingId, setSavingId] = useState(null);
  const debouncedSearch = useDebouncedValue(search);

  useEffect(() => {
    if (centerChoice) return;
    if (trips?.length) {
      setCenterChoice(`trip:${trips[0]._id}`);
    } else if (destinations?.length) {
      const hunza = destinations.find((item) => item.slug === 'hunza-valley');
      setCenterChoice(`destination:${(hunza || destinations[0])._id}`);
    }
  }, [trips, destinations, centerChoice]);

  useEffect(() => {
    if (!isAuthenticated) {
      setSavedKeys(new Set());
      return;
    }
    api
      .get('/places/saved')
      .then(({ data }) => {
        const keys = new Set(
          (data.data || []).map((place) => place.externalId || place._id).filter(Boolean)
        );
        setSavedKeys(keys);
      })
      .catch(() => {});
  }, [isAuthenticated]);

  const centerInfo = useMemo(() => {
    if (!centerChoice) return null;
    const [kind, id] = centerChoice.split(':');
    if (kind === 'trip') {
      const trip = (trips || []).find((item) => item._id === id);
      if (!trip?.destination?.coordinates) return null;
      return {
        lat: trip.destination.coordinates.lat,
        lng: trip.destination.coordinates.lng,
        label: trip.destination.name,
        sublabel: trip.title,
        destinationId: trip.destination._id,
      };
    }
    const destination = (destinations || []).find((item) => item._id === id);
    if (!destination?.coordinates) return null;
    return {
      lat: destination.coordinates.lat,
      lng: destination.coordinates.lng,
      label: destination.name,
      sublabel: destination.country,
      destinationId: destination._id,
    };
  }, [centerChoice, trips, destinations]);

  const nearbyUrl = useMemo(() => {
    if (!centerInfo) return '';
    const params = new URLSearchParams({
      lat: String(centerInfo.lat),
      lng: String(centerInfo.lng),
      radiusKm: radius,
      sort,
      includeDemo: 'true',
    });
    if (categories.length) params.set('categories', categories.join(','));
    if (maxCost) params.set('maxCost', maxCost);
    if (minRating) params.set('minRating', minRating);
    if (cuisine) params.set('cuisine', cuisine);
    if (dietary.length) params.set('dietary', dietary.join(','));
    if (openNow) params.set('openNow', 'true');
    if (debouncedSearch) params.set('search', debouncedSearch);
    if (centerInfo.destinationId) params.set('destination', centerInfo.destinationId);
    return `/places/nearby?${params.toString()}`;
  }, [centerInfo, radius, sort, categories, maxCost, minRating, cuisine, dietary, openNow, debouncedSearch]);

  const { data: places, meta, loading, error, refetch } = useApi(nearbyUrl, [nearbyUrl], {
    skip: !nearbyUrl,
  });

  const activePlace = useMemo(
    () => (places || []).find((place) => (place._id || place.externalId) === activeId) || null,
    [places, activeId]
  );

  const toggleCategory = (value) => {
    setCategories((current) =>
      current.includes(value) ? current.filter((item) => item !== value) : [...current, value]
    );
  };

  const toggleDietary = (value) => {
    setDietary((current) =>
      current.includes(value) ? current.filter((item) => item !== value) : [...current, value]
    );
  };

  const clearFilters = () => {
    setCategories([]);
    setRadius('8');
    setMaxCost('');
    setMinRating('');
    setCuisine('');
    setDietary([]);
    setOpenNow(false);
    setSearch('');
    setSort('distance');
  };

  const savePlace = async (place) => {
    if (!isAuthenticated) {
      showToast('Log in to save places to your journal.', 'info');
      return;
    }
    setSavingId(place._id || place.externalId);
    try {
      if (place._id) await api.post(`/places/${place._id}/save`);
      else await api.post('/places/save', { place });
      setSavedKeys((current) => {
        const next = new Set(current);
        next.add(place.externalId || place._id);
        return next;
      });
      showToast(`${place.name} saved to your journal.`);
    } catch (err) {
      showToast(getApiError(err).message, 'error');
    } finally {
      setSavingId(null);
    }
  };

  const isSaved = (place) => savedKeys.has(place.externalId || place._id);

  const markers = (places || []).map((place) => ({
    id: place._id || place.externalId,
    lat: place.coordinates.lat,
    lng: place.coordinates.lng,
    name: place.name,
    subtitle: `${place.category}${place.distanceKm !== undefined ? ` · ${place.distanceKm.toFixed(1)} km` : ''}`,
    active: (place._id || place.externalId) === activeId,
  }));

  const liveCount = meta?.liveCount || 0;
  const demoCount = meta?.demoCount || 0;

  return (
    <div className="page-shell nearby-page">
      <div className="container">
        <PageHeader kicker="Explore nearby" title="Around the corner">
          Live places from OpenStreetMap, filtered against your budget, diet and how far you feel like
          walking. Demonstration records are always labelled.
        </PageHeader>

        <div className="filter-bar nearby-filter-bar">
          <div className="filter-field">
            <label className="filter-label" htmlFor="nearby-around">
              Around
            </label>
            <select
              id="nearby-around"
              className="filter-select"
              value={centerChoice}
              onChange={(event) => setCenterChoice(event.target.value)}
            >
              {trips?.length > 0 && (
                <optgroup label="My trips">
                  {trips.map((trip) => (
                    <option key={trip._id} value={`trip:${trip._id}`}>
                      {trip.destination?.name || trip.title}
                    </option>
                  ))}
                </optgroup>
              )}
              <optgroup label="Destinations">
                {(destinations || []).map((destination) => (
                  <option key={destination._id} value={`destination:${destination._id}`}>
                    {destination.name}, {destination.country}
                  </option>
                ))}
              </optgroup>
            </select>
          </div>
          <div className="filter-field filter-field-small">
            <label className="filter-label" htmlFor="nearby-radius">
              Radius
            </label>
            <select
              id="nearby-radius"
              className="filter-select"
              value={radius}
              onChange={(event) => setRadius(event.target.value)}
            >
              {['2', '5', '8', '12', '20'].map((value) => (
                <option value={value} key={value}>
                  {value} km
                </option>
              ))}
            </select>
          </div>
          <div className="filter-field filter-field-small">
            <label className="filter-label" htmlFor="nearby-cost">
              Max cost (PKR)
            </label>
            <input
              id="nearby-cost"
              className="filter-input"
              type="number"
              min="0"
              step="100"
              value={maxCost}
              onChange={(event) => setMaxCost(event.target.value)}
              placeholder="Any"
            />
          </div>
          <div className="filter-field filter-field-small">
            <label className="filter-label" htmlFor="nearby-rating">
              Rating
            </label>
            <select
              id="nearby-rating"
              className="filter-select"
              value={minRating}
              onChange={(event) => setMinRating(event.target.value)}
            >
              <option value="">Any rating</option>
              <option value="4">4+</option>
              <option value="4.5">4.5+</option>
            </select>
          </div>
          <div className="filter-field">
            <label className="filter-label" htmlFor="nearby-cuisine">
              Cuisine
            </label>
            <input
              id="nearby-cuisine"
              className="filter-input"
              value={cuisine}
              onChange={(event) => setCuisine(event.target.value)}
              placeholder="Italian, cafe…"
            />
          </div>
          <div className="filter-field">
            <label className="filter-label" htmlFor="nearby-search">
              Search
            </label>
            <input
              id="nearby-search"
              className="filter-input"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Place name"
            />
          </div>
          <div className="filter-field">
            <label className="filter-label" htmlFor="nearby-sort">
              Sort
            </label>
            <select
              id="nearby-sort"
              className="filter-select"
              value={sort}
              onChange={(event) => setSort(event.target.value)}
            >
              <option value="distance">Nearest</option>
              <option value="rating">Best rated</option>
              <option value="price-asc">Cost · low to high</option>
              <option value="price-desc">Cost · high to low</option>
            </select>
          </div>
          <button className="btn btn-outline filter-clear" type="button" onClick={clearFilters}>
            Clear Filters
          </button>
        </div>

        <div className="nearby-chips">
          <div className="chip-row">
            <span className="chip-label">Categories</span>
            {CATEGORIES.map(([value, label]) => (
              <button
                key={value}
                type="button"
                className={`filter-chip ${categories.includes(value) ? 'active' : ''}`}
                onClick={() => toggleCategory(value)}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="chip-row">
            <span className="chip-label">Dietary</span>
            {DIETARY.map((value) => (
              <button
                key={value}
                type="button"
                className={`filter-chip ${dietary.includes(value) ? 'active' : ''}`}
                onClick={() => toggleDietary(value)}
              >
                {value}
              </button>
            ))}
            <label className="check-line inline-check">
              <input type="checkbox" checked={openNow} onChange={(event) => setOpenNow(event.target.checked)} />
              <span>Open now</span>
            </label>
          </div>
        </div>

        {!centerInfo ? (
          <Loader label="Finding a place to start…" />
        ) : (
          <>
            <div className="nearby-meta-row">
              <span className="muted small">
                Showing places near {centerInfo.label}
                {centerInfo.sublabel ? ` · ${centerInfo.sublabel}` : ''}
              </span>
              <span className="nearbyCounts">
                {liveCount > 0 && <span className="source-badge source-live">{liveCount} live OSM</span>}
                {demoCount > 0 && <span className="source-badge source-demo">{demoCount} demonstration</span>}
              </span>
            </div>

            {meta?.notice && (
              <Notice tone="warning" title="Live place data unavailable">
                {meta.notice}
              </Notice>
            )}

            <div className="nearby-layout">
              <div className="nearby-results">
                {error ? (
                  <ErrorPanel message={error.message} onRetry={refetch} />
                ) : loading ? (
                  <Loader label="Looking around the neighbourhood…" />
                ) : places?.length ? (
                  <div className="place-grid">
                    {places.map((place) => {
                      const key = place._id || place.externalId;
                      return (
                        <article
                          className={`place-card ${activeId === key ? 'place-card-active' : ''}`}
                          key={key}
                          onMouseEnter={() => setActiveId(key)}
                        >
                          <button
                            type="button"
                            className="place-image-button"
                            onClick={() => {
                              setActiveId(key);
                              setSelectedPlace(place);
                            }}
                            aria-label={`Open details for ${place.name}`}
                          >
                            <Img src={placeImage(place)} alt={place.name} />
                          </button>
                          <div className="place-content">
                            <div className="place-heading">
                              <span className={`source-badge ${place.source === 'openstreetmap' ? 'source-live' : 'source-demo'}`}>
                                {place.source === 'openstreetmap' ? 'Live · OpenStreetMap' : 'Demonstration record'}
                              </span>
                              {place.openNow !== null && place.openNow !== undefined && (
                                <span className={`open-badge ${place.openNow ? 'open' : 'closed'}`}>
                                  {place.openNow ? 'Open now' : 'Closed now'}
                                </span>
                              )}
                            </div>
                            <h3>{place.name}</h3>
                            <p className="place-address">{place.address || `${centerInfo.label} area`}</p>
                            <div className="place-meta-line">
                              <span className="place-category">{place.category}</span>
                              {place.distanceKm !== undefined && <span>{place.distanceKm.toFixed(1)} km away</span>}
                              {place.ratingValue ? (
                                <RatingStars value={place.ratingValue} count={place.ratingCount} />
                              ) : (
                                <span className="muted small">Not rated</span>
                              )}
                            </div>
                            <div className="place-meta-line">
                              <span>
                                {place.averageCost === null || place.averageCost === undefined
                                  ? 'Cost not published'
                                  : place.averageCost > 0
                                    ? `From ${formatPKR(place.averageCost)}`
                                    : 'Free entry'}
                              </span>
                              {place.cuisine?.length > 0 && <span>· {place.cuisine.join(' / ')}</span>}
                            </div>
                            {place.dietary?.length > 0 && (
                              <div className="quiet-chip-row">
                                {place.dietary.map((diet) => (
                                  <span className="quiet-chip" key={diet}>
                                    {diet}
                                  </span>
                                ))}
                              </div>
                            )}
                            <div className="place-actions">
                              <button
                                className="btn btn-outline btn-small"
                                type="button"
                                onClick={() => savePlace(place)}
                                disabled={savingId === (place._id || place.externalId) || isSaved(place)}
                              >
                                {isSaved(place) ? 'Saved' : savingId === (place._id || place.externalId) ? 'Saving…' : 'Save place'}
                              </button>
                              <button
                                className="btn btn-primary btn-small"
                                type="button"
                                onClick={() => addPlace(place)}
                                disabled={addingId === (place._id || place.externalId || place.name)}
                              >
                                Add to trip<span>→</span>
                              </button>
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                ) : (
                  <EmptyState title="Nothing matches those filters">
                    <p>Try a wider radius, a different category or a higher budget.</p>
                  </EmptyState>
                )}
              </div>

              <aside className="nearby-map-panel">
                <MapView
                  center={{ lat: centerInfo.lat, lng: centerInfo.lng }}
                  zoom={12}
                  height={520}
                  markers={markers}
                  onSelect={(marker) => {
                    setActiveId(marker.id);
                    const place = (places || []).find(
                      (item) => (item._id || item.externalId) === marker.id
                    );
                    if (place) setSelectedPlace(place);
                  }}
                />
                {activePlace && (
                  <div className="map-selected-card">
                    <strong>{activePlace.name}</strong>
                    <span className="muted small">{activePlace.address || activePlace.category}</span>
                    <button
                      className="btn btn-text"
                      type="button"
                      onClick={() => setSelectedPlace(activePlace)}
                    >
                      Details<span>→</span>
                    </button>
                  </div>
                )}
                <p className="muted small map-note">
                  Map © OpenStreetMap contributors. Live results depend on the public Overpass API; when it
                  is unavailable, Voyager labels demonstration records instead of inventing live data.
                </p>
              </aside>
            </div>
          </>
        )}
      </div>

      <Modal
        open={Boolean(selectedPlace)}
        title={selectedPlace?.name || 'Place details'}
        onClose={() => setSelectedPlace(null)}
        size="md"
      >
        {selectedPlace && (
          <div className="place-detail">
            <Img src={placeImage(selectedPlace)} alt={selectedPlace.name} className="place-detail-image" />
            <div className="place-detail-badges">
              <span
                className={`source-badge ${selectedPlace.source === 'openstreetmap' ? 'source-live' : 'source-demo'}`}
              >
                {selectedPlace.source === 'openstreetmap' ? 'Live OpenStreetMap data' : 'Demonstration record'}
              </span>
              {selectedPlace.openNow !== null && selectedPlace.openNow !== undefined && (
                <span className={`open-badge ${selectedPlace.openNow ? 'open' : 'closed'}`}>
                  {selectedPlace.openNow ? 'Open now' : 'Closed now'}
                </span>
              )}
            </div>
            <p>{selectedPlace.description || 'No description was published for this place.'}</p>
            <div className="place-detail-grid">
              <div>
                <span className="muted small">Address</span>
                <strong>{selectedPlace.address || 'Not published'}</strong>
              </div>
              <div>
                <span className="muted small">Category</span>
                <strong>{selectedPlace.category}</strong>
              </div>
              <div>
                <span className="muted small">Cost</span>
                <strong>
                  {selectedPlace.averageCost === null || selectedPlace.averageCost === undefined
                    ? 'Not published'
                    : selectedPlace.averageCost > 0
                      ? formatPKR(selectedPlace.averageCost)
                      : 'Free entry'}
                </strong>
              </div>
              <div>
                <span className="muted small">Hours</span>
                <strong>{selectedPlace.openingHours || 'Not published'}</strong>
              </div>
              {selectedPlace.phone && (
                <div>
                  <span className="muted small">Phone</span>
                  <strong>{selectedPlace.phone}</strong>
                </div>
              )}
              {selectedPlace.website && (
                <div>
                  <span className="muted small">Website</span>
                  <a href={selectedPlace.website} target="_blank" rel="noreferrer">
                    Open listing
                  </a>
                </div>
              )}
            </div>
            {selectedPlace.isDemo && (
              <Notice tone="warning" title="Sample data">
                Price, rating and opening hours on this record are fictional demonstration data. Use the
                live OpenStreetMap results or check with the venue before travelling.
              </Notice>
            )}
            <div className="modal-actions">
              <button
                className="btn btn-outline"
                type="button"
                onClick={() => savePlace(selectedPlace)}
                disabled={savingId === (selectedPlace._id || selectedPlace.externalId) || isSaved(selectedPlace)}
              >
                {isSaved(selectedPlace) ? 'Saved' : 'Save place'}
              </button>
              <button
                className="btn btn-primary"
                type="button"
                onClick={() => addPlace(selectedPlace)}
                disabled={addingId === (selectedPlace._id || selectedPlace.externalId || selectedPlace.name)}
              >
                Add to trip<span>→</span>
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
