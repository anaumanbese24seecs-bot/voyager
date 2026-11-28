import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Img from '../components/Img';
import { EmptyState, ErrorPanel, Loader, PageHeader } from '../components/UI';
import { useApi, useDebouncedValue } from '../hooks/useApi';
import { formatDate } from '../utils/format';

export default function Guides() {
  const [search, setSearch] = useState('');
  const [destination, setDestination] = useState('');
  const debounced = useDebouncedValue(search);
  const { data: destinations } = useApi('/destinations?limit=40');
  const url = useMemo(() => {
    const params = new URLSearchParams({ limit: '40' });
    if (debounced) params.set('q', debounced);
    if (destination) params.set('destination', destination);
    return `/guides?${params.toString()}`;
  }, [debounced, destination]);
  const { data: guides, loading, error, refetch } = useApi(url, [url]);

  return (
    <div className="page-shell guides-page">
      <div className="container">
        <PageHeader kicker="The Voyager Journal" title="Notes for the slow traveller">
          Packing lists, early walks, small tavernas and the things we wish someone had told us before
          we went.
        </PageHeader>

        <div className="filter-bar extended-filter-bar">
          <div className="filter-field">
            <label className="filter-label" htmlFor="guide-search">
              Search the journal
            </label>
            <input
              id="guide-search"
              className="filter-input"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Packing, food, walking…"
            />
          </div>
          <div className="filter-field">
            <label className="filter-label" htmlFor="guide-destination">
              Destination
            </label>
            <select
              id="guide-destination"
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
          <button
            className="btn btn-outline filter-clear"
            type="button"
            onClick={() => {
              setSearch('');
              setDestination('');
            }}
            disabled={!search && !destination}
          >
            Clear Filters
          </button>
        </div>

        {error ? (
          <ErrorPanel message={error.message} onRetry={refetch} />
        ) : loading ? (
          <Loader label="Opening the journal…" />
        ) : guides?.length ? (
          <div className="guides-grid guides-grid-wide">
            {guides.map((guide) => (
              <article className="guide-card" key={guide._id}>
                <Link to={`/guides/${guide.slug}`} className="guide-card-link">
                  <div className="guide-image">
                    <Img src={guide.coverImage} alt={guide.title} />
                  </div>
                  <div className="guide-content">
                    <span className="value-tag">
                      {guide.destination?.name || 'Journal'} · {guide.readMinutes} min read
                    </span>
                    <h3>{guide.title}</h3>
                    <p>{guide.excerpt}</p>
                    <div className="guide-footer">
                      <span className="muted small">{formatDate(guide.publishedAt)}</span>
                      <span className="view-destination">Read →</span>
                    </div>
                  </div>
                </Link>
              </article>
            ))}
          </div>
        ) : (
          <EmptyState title="No journal entries match that search">
            <p>Try a different destination or a broader word.</p>
          </EmptyState>
        )}
      </div>
    </div>
  );
}
