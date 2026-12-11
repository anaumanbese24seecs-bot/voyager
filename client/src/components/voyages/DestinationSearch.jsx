import { useId, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { searchDestinations } from '../../data/destinations';

export default function DestinationSearch({ value, onChange, placeholder = 'Search a city, country or feeling' }) {
  const navigate = useNavigate();
  const listId = useId();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const results = useMemo(() => searchDestinations(value), [value]);
  const expanded = open && results.length > 0;

  const go = (destination) => {
    setOpen(false);
    navigate(`/destinations/${destination.slug}`);
  };

  const onKeyDown = (event) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setOpen(true);
      setActive((current) => Math.min(current + 1, results.length - 1));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActive((current) => Math.max(current - 1, 0));
    } else if (event.key === 'Enter' && results.length) {
      event.preventDefault();
      go(results[active] || results[0]);
    } else if (event.key === 'Escape') {
      setOpen(false);
    }
  };

  return (
    <div className="vx-search">
      <label className="vx-visually-hidden" htmlFor={`${listId}-input`}>
        Search destinations
      </label>
      <span className="vx-search-icon" aria-hidden="true">
        ⌕
      </span>
      <input
        id={`${listId}-input`}
        type="search"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={expanded}
        aria-controls={listId}
        aria-activedescendant={expanded ? `${listId}-${active}` : undefined}
        autoComplete="off"
        value={value}
        placeholder={placeholder}
        onChange={(event) => {
          onChange(event.target.value);
          setActive(0);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => window.setTimeout(() => setOpen(false), 120)}
        onKeyDown={onKeyDown}
      />
      {expanded && (
        <ul className="vx-search-results" id={listId} role="listbox">
          {results.map((destination, index) => (
            <li
              key={destination.slug}
              id={`${listId}-${index}`}
              role="option"
              aria-selected={index === active}
              className={index === active ? 'is-active' : ''}
              onMouseDown={(event) => {
                event.preventDefault();
                go(destination);
              }}
              onMouseEnter={() => setActive(index)}
            >
              <img src={destination.heroImage} alt="" />
              <span>
                <strong>{destination.name}</strong>
                <small>
                  {destination.region}, {destination.country}
                </small>
              </span>
              <em aria-hidden="true">↗</em>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
