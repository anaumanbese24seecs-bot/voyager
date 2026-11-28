import { useMemo, useState } from 'react';
import { ServiceCard } from '../components/Cards';
import { EmptyState, ErrorPanel, Loader, PageHeader } from '../components/UI';
import useAddToTrip from '../hooks/useAddToTrip';
import { useApi, useDebouncedValue } from '../hooks/useApi';

export default function ServiceListing({ kicker, title, intro, endpoint = '/experiences', categories = [] }) {
  const [category, setCategory] = useState('');
  const [search, setSearch] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [sort, setSort] = useState('');
  const debounced = useDebouncedValue(search);
  const { addService, addingId } = useAddToTrip();

  const url = useMemo(() => {
    const params = new URLSearchParams({ limit: '100' });
    if (category) params.set('category', category);
    if (debounced) params.set('q', debounced);
    if (maxPrice) params.set('maxPrice', maxPrice);
    if (sort) params.set('sort', sort);
    return `${endpoint}?${params.toString()}`;
  }, [endpoint, category, debounced, maxPrice, sort]);

  const { data: services, loading, error, refetch } = useApi(url, [url]);

  const clear = () => {
    setCategory('');
    setSearch('');
    setMaxPrice('');
    setSort('');
  };

  return (
    <div className="resort-spa page-shell">
      <div className="container">
        <PageHeader kicker={kicker} title={title}>
          {intro}
        </PageHeader>

        <div className="filter-bar extended-filter-bar">
          <div className="filter-field">
            <label htmlFor="category-filter" className="filter-label">
              Category
            </label>
            <select
              id="category-filter"
              className="filter-select"
              value={category}
              onChange={(event) => setCategory(event.target.value)}
            >
              <option value="">All Services</option>
              {categories.map((option) => (
                <option value={option} key={option}>
                  {option}
                </option>
              ))}
            </select>
          </div>
          <div className="filter-field">
            <label htmlFor="service-search" className="filter-label">
              Search
            </label>
            <input
              id="service-search"
              className="filter-input"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Treatment, location or mood"
            />
          </div>
          <div className="filter-field filter-field-small">
            <label htmlFor="service-price" className="filter-label">
              Max price (PKR)
            </label>
            <input
              id="service-price"
              className="filter-input"
              type="number"
              min="0"
              step="100"
              value={maxPrice}
              onChange={(event) => setMaxPrice(event.target.value)}
              placeholder="Any"
            />
          </div>
          <div className="filter-field">
            <label htmlFor="service-sort" className="filter-label">
              Sort
            </label>
            <select
              id="service-sort"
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
          <button
            className="btn btn-outline filter-clear"
            onClick={clear}
            disabled={!category && !search && !maxPrice && !sort}
            type="button"
          >
            Clear Filters
          </button>
        </div>

        {error ? (
          <ErrorPanel message={error.message} onRetry={refetch} />
        ) : loading ? (
          <Loader label="Opening the service book…" />
        ) : services?.length ? (
          <>
            <p className="result-count">
              {services.length} {services.length === 1 ? 'experience' : 'experiences'} · prices in PKR
            </p>
            <div className="services-grid">
              {services.map((service) => (
                <ServiceCard
                  key={service._id}
                  service={service}
                  onAdd={addService}
                  adding={addingId === service._id}
                />
              ))}
            </div>
          </>
        ) : (
          <EmptyState title="No services match those filters" actionLabel="Clear filters" onAction={clear}>
            <p>Try another category, a higher price or a broader search.</p>
          </EmptyState>
        )}
      </div>
    </div>
  );
}
