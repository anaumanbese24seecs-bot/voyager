import { useMemo, useState } from 'react';
import { DestinationCard } from '../components/Cards';
import { EmptyState, ErrorPanel, Loader, PageHeader } from '../components/UI';
import { useApi, useDebouncedValue } from '../hooks/useApi';

export default function Destinations() {
  const [search, setSearch] = useState('');
  const [country, setCountry] = useState('');
  const [sort, setSort] = useState('');
  const debounced = useDebouncedValue(search);
  const query = useMemo(() => {
    const params = new URLSearchParams({ limit: '40' });
    if (debounced) params.set('q', debounced);
    if (country) params.set('country', country);
    if (sort) params.set('sort', sort);
    return `/destinations?${params.toString()}`;
  }, [debounced, country, sort]);
  const { data: destinations, loading, error, refetch } = useApi(query, [query]);

  const clear = () => {
    setSearch('');
    setCountry('');
    setSort('');
  };

  return (
    <div className="page-shell destinations-page">
      <div className="container">
        <PageHeader kicker="Destination Discovery" title="Places to exhale">
          Coastal escapes, mountain retreats and island mornings — hand-picked for solo travellers who
          would rather notice than rush.
        </PageHeader>

        <div className="filter-bar extended-filter-bar">
          <div className="filter-field">
            <label className="filter-label" htmlFor="destination-search">
              Search
            </label>
            <input
              id="destination-search"
              className="filter-input"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Country, region or feeling"
            />
          </div>
          <div className="filter-field">
            <label className="filter-label" htmlFor="destination-country">
              Country
            </label>
            <select
              id="destination-country"
              className="filter-select"
              value={country}
              onChange={(event) => setCountry(event.target.value)}
            >
              <option value="">All countries</option>
              <option>Italy</option>
              <option>Pakistan</option>
              <option>Greece</option>
              <option>Indonesia</option>
            </select>
          </div>
          <div className="filter-field">
            <label className="filter-label" htmlFor="destination-sort">
              Sort
            </label>
            <select
              id="destination-sort"
              className="filter-select"
              value={sort}
              onChange={(event) => setSort(event.target.value)}
            >
              <option value="">Editor’s choice</option>
              <option value="price-asc">Price · low to high</option>
              <option value="price-desc">Price · high to low</option>
            </select>
          </div>
          <button className="btn btn-outline filter-clear" type="button" onClick={clear} disabled={!search && !country && !sort}>
            Clear Filters
          </button>
        </div>

        {error ? (
          <ErrorPanel message={error.message} onRetry={refetch} />
        ) : loading ? (
          <Loader label="Opening the atlas…" />
        ) : destinations?.length ? (
          <>
            <p className="result-count">{destinations.length} destinations in the journal</p>
            <div className="destinations-grid">
              {destinations.map((destination) => (
                <DestinationCard key={destination._id} destination={destination} />
              ))}
            </div>
          </>
        ) : (
          <EmptyState title="No destinations match that search" actionLabel="Clear filters" onAction={clear}>
            <p>Try a broader region or a different country.</p>
          </EmptyState>
        )}
      </div>
    </div>
  );
}
