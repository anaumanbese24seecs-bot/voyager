import { useMemo, useState } from 'react';
import { ResortCard } from '../components/Cards';
import { EmptyState, ErrorPanel, Loader, PageHeader } from '../components/UI';
import { useApi, useDebouncedValue } from '../hooks/useApi';

export default function Resorts() {
  const [search, setSearch] = useState('');
  const [destination, setDestination] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [amenity, setAmenity] = useState('');
  const [rating, setRating] = useState('');
  const [sort, setSort] = useState('');
  const debounced = useDebouncedValue(search);

  const { data: destinations } = useApi('/destinations?limit=40');
  const url = useMemo(() => {
    const params = new URLSearchParams({ limit: '40' });
    if (debounced) params.set('q', debounced);
    if (destination) params.set('destination', destination);
    if (maxPrice) params.set('maxPrice', maxPrice);
    if (amenity) params.set('amenity', amenity);
    if (rating) params.set('rating', rating);
    if (sort) params.set('sort', sort);
    return `/resorts?${params.toString()}`;
  }, [debounced, destination, maxPrice, amenity, rating, sort]);
  const { data: resorts, loading, error, refetch } = useApi(url, [url]);

  const clear = () => {
    setSearch('');
    setDestination('');
    setMaxPrice('');
    setAmenity('');
    setRating('');
    setSort('');
  };

  return (
    <div className="page-shell resorts-page">
      <div className="container">
        <PageHeader kicker="Resorts & Stays" title="Rooms with a point of view">
          Small retreats, garden lodges and cliffside houses where the spa, the kitchen and the view are
          part of the same idea.
        </PageHeader>

        <div className="filter-bar extended-filter-bar">
          <div className="filter-field">
            <label className="filter-label" htmlFor="resort-search">
              Search
            </label>
            <input
              id="resort-search"
              className="filter-input"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Resort, view or address"
            />
          </div>
          <div className="filter-field">
            <label className="filter-label" htmlFor="resort-destination">
              Destination
            </label>
            <select
              id="resort-destination"
              className="filter-select"
              value={destination}
              onChange={(event) => setDestination(event.target.value)}
            >
              <option value="">All destinations</option>
              {(destinations || []).map((item) => (
                <option key={item._id} value={item.slug}>
                  {item.name}
                </option>
              ))}
            </select>
          </div>
          <div className="filter-field filter-field-small">
            <label className="filter-label" htmlFor="resort-price">
              Max / night
            </label>
            <input
              id="resort-price"
              className="filter-input"
              type="number"
              min="0"
              step="500"
              value={maxPrice}
              onChange={(event) => setMaxPrice(event.target.value)}
              placeholder="Any"
            />
          </div>
          <div className="filter-field">
            <label className="filter-label" htmlFor="resort-amenity">
              Amenity
            </label>
            <select
              id="resort-amenity"
              className="filter-select"
              value={amenity}
              onChange={(event) => setAmenity(event.target.value)}
            >
              <option value="">Any amenity</option>
              {['Spa', 'Pool', 'Sea view', 'Mountain view', 'Breakfast', 'Garden', 'Fireplace'].map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </div>
          <div className="filter-field">
            <label className="filter-label" htmlFor="resort-rating">
              Rating
            </label>
            <select
              id="resort-rating"
              className="filter-select"
              value={rating}
              onChange={(event) => setRating(event.target.value)}
            >
              <option value="">Any rating</option>
              <option value="4">4+ stars</option>
              <option value="4.5">4.5+ stars</option>
            </select>
          </div>
          <div className="filter-field">
            <label className="filter-label" htmlFor="resort-sort">
              Sort
            </label>
            <select
              id="resort-sort"
              className="filter-select"
              value={sort}
              onChange={(event) => setSort(event.target.value)}
            >
              <option value="">Curated</option>
              <option value="price-asc">Price · low to high</option>
              <option value="price-desc">Price · high to low</option>
              <option value="rating">Rating</option>
            </select>
          </div>
          <button className="btn btn-outline filter-clear" type="button" onClick={clear}>
            Clear Filters
          </button>
        </div>

        {error ? (
          <ErrorPanel message={error.message} onRetry={refetch} />
        ) : loading ? (
          <Loader label="Checking the guest book…" />
        ) : resorts?.length ? (
          <>
            <p className="result-count">{resorts.length} places to stay</p>
            <div className="resort-grid">
              {resorts.map((resort) => (
                <ResortCard key={resort._id} resort={resort} />
              ))}
            </div>
          </>
        ) : (
          <EmptyState title="No resorts match those filters" actionLabel="Clear filters" onAction={clear}>
            <p>Try a higher nightly budget or a different destination.</p>
          </EmptyState>
        )}
      </div>
    </div>
  );
}
