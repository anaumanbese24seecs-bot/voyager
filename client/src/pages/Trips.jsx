import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import Img from '../components/Img';
import Modal from '../components/Modal';
import { EmptyState, ErrorPanel, FieldError, Loader, PageHeader, StatusBadge } from '../components/UI';
import { useApi } from '../hooks/useApi';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import api, { getApiError } from '../api/client';
import { formatDateRange, formatPKR, isoDate } from '../utils/format';

const addDays = (days) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return isoDate(date);
};

const emptyTrip = {
  title: '',
  destination: '',
  startDate: addDays(7),
  endDate: addDays(10),
  totalBudget: '100000',
  accommodationName: '',
  resortId: '',
  notes: '',
};

export default function Trips() {
  const { data: trips, loading, error, refetch } = useApi('/trips');
  const { data: destinations } = useApi('/destinations?limit=40');
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [dialogOpen, setDialogOpen] = useState(searchParams.get('new') === '1');
  const [form, setForm] = useState(() => ({
    ...emptyTrip,
    totalBudget: String(user?.budgetPreference?.max || emptyTrip.totalBudget),
  }));
  const [resorts, setResorts] = useState([]);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  useEffect(() => {
    if (searchParams.get('new') === '1') setDialogOpen(true);
  }, [searchParams]);

  useEffect(() => {
    if (!destinations?.length || form.destination) return;
    const slug = searchParams.get('destination');
    const match = slug ? destinations.find((item) => item.slug === slug) : destinations[0];
    if (match) {
      setForm((current) => ({ ...current, destination: match._id }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [destinations, searchParams]);

  const selectedDestination = useMemo(
    () => (destinations || []).find((item) => item._id === form.destination),
    [destinations, form.destination]
  );

  useEffect(() => {
    if (!selectedDestination?.slug) {
      setResorts([]);
      return;
    }
    let cancelled = false;
    api
      .get(`/resorts?destination=${selectedDestination.slug}&limit=40`)
      .then(({ data }) => {
        if (!cancelled) setResorts(data.data || []);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [selectedDestination?.slug]);

  const update = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    if (errors[name]) setErrors((current) => ({ ...current, [name]: '' }));
    if (serverError) setServerError('');
  };

  const closeDialog = () => {
    setDialogOpen(false);
    setErrors({});
    setServerError('');
    if (searchParams.get('new')) {
      searchParams.delete('new');
      searchParams.delete('destination');
      setSearchParams(searchParams, { replace: true });
    }
  };

  const createTrip = async (event) => {
    event.preventDefault();
    setSaving(true);
    setErrors({});
    setServerError('');
    try {
      const selectedResort = resorts.find((resort) => resort._id === form.resortId);
      const { data } = await api.post('/trips', {
        title: form.title,
        destination: form.destination,
        startDate: form.startDate,
        endDate: form.endDate,
        totalBudget: Number(form.totalBudget),
        accommodation: {
          name: form.accommodationName || selectedResort?.name || '',
          address: selectedResort?.address || '',
          resort: form.resortId || undefined,
          coordinates: selectedResort?.coordinates,
        },
        notes: form.notes,
      });
      showToast('Trip created. Your travel journal is ready.');
      setDialogOpen(false);
      setForm({
        ...emptyTrip,
        totalBudget: String(user?.budgetPreference?.max || emptyTrip.totalBudget),
      });
      await refetch();
      navigate(`/trips/${data.data._id}`);
    } catch (error) {
      const parsed = getApiError(error);
      setErrors(parsed.fieldErrors);
      setServerError(parsed.message);
    } finally {
      setSaving(false);
    }
  };

  const deleteTrip = async (trip) => {
    if (
      !window.confirm(
        `Delete “${trip.title}”? Linked bookings will be cancelled and itinerary items removed. This cannot be undone.`
      )
    )
      return;
    setDeletingId(trip._id);
    try {
      await api.delete(`/trips/${trip._id}`);
      showToast('Trip deleted.');
      await refetch();
    } catch (error) {
      showToast(getApiError(error).message, 'error');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="page-shell trips-page">
      <div className="container">
        <PageHeader kicker="My trips" title="Travel journals">
          Every trip keeps its own timeline, budget, bookings and saved places. Start a new one whenever
          the next idea arrives.
        </PageHeader>

        <div className="page-toolbar">
          <span className="muted">
            {trips?.length ? `${trips.length} ${trips.length === 1 ? 'journal' : 'journals'}` : 'No trips yet'}
          </span>
          <button className="btn btn-primary" type="button" onClick={() => setDialogOpen(true)}>
            + New Trip<span>→</span>
          </button>
        </div>

        {error ? (
          <ErrorPanel message={error.message} onRetry={refetch} />
        ) : loading ? (
          <Loader label="Opening your journals…" />
        ) : trips?.length ? (
          <div className="trip-card-grid">
            {trips.map((trip) => {
              const budget = trip.budget || { spent: 0, remaining: trip.totalBudget, percentUsed: 0, byCategory: {} };
              return (
                <article className="trip-card" key={trip._id}>
                  <Link to={`/trips/${trip._id}`} className="trip-card-image">
                    <Img src={trip.coverImage || trip.destination?.heroImage} alt={trip.title} />
                    <span className={`trip-card-status status-badge ${trip.status === 'active' ? 'status-active' : trip.status === 'completed' ? 'status-confirmed' : 'status-pending'}`}>
                      {trip.status}
                    </span>
                  </Link>
                  <div className="trip-card-body">
                    <span className="kicker">{trip.destination?.name || 'Voyager trip'}</span>
                    <h3>
                      <Link to={`/trips/${trip._id}`}>{trip.title}</Link>
                    </h3>
                    <p className="muted small">{formatDateRange(trip.startDate, trip.endDate)}</p>
                    <div className="trip-card-stats">
                      <span>{trip.days || 0} days</span>
                      <span>·</span>
                      <span>{trip.itemCount || 0} activities</span>
                      <span>·</span>
                      <StatusBadge status={trip.status} />
                    </div>
                    <div className="trip-budget-mini">
                      <div className="trip-budget-mini-row">
                        <span>{formatPKR(budget.spent)} spent</span>
                        <span>of {formatPKR(trip.totalBudget)}</span>
                      </div>
                      <div className="budget-progress">
                        <div
                          className="budget-progress-fill"
                          style={{ width: `${Math.min(budget.percentUsed || 0, 100)}%` }}
                        />
                      </div>
                    </div>
                    <div className="trip-card-actions">
                      <Link to={`/trips/${trip._id}`} className="btn btn-primary btn-small">
                        Open journal<span>→</span>
                      </Link>
                      <button
                        className="btn btn-text danger-text"
                        type="button"
                        onClick={() => deleteTrip(trip)}
                        disabled={deletingId === trip._id}
                      >
                        {deletingId === trip._id ? 'Deleting…' : 'Delete'}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <EmptyState title="Your first journal is waiting" actionLabel="Create a trip" onAction={() => setDialogOpen(true)}>
            <p>Choose a destination, set the dates and budget, and we will build the rest around you.</p>
          </EmptyState>
        )}
      </div>

      <Modal open={dialogOpen} title="Begin a new trip" onClose={closeDialog} size="md">
        <form className="stack-form" onSubmit={createTrip}>
          <div className="form-group">
            <label htmlFor="trip-title">Trip title</label>
            <input
              id="trip-title"
              name="title"
              value={form.title}
              onChange={update}
              placeholder="Pakistan Wellness Retreat"
              required
            />
            <FieldError>{errors.title}</FieldError>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="trip-destination">Destination</label>
              <select
                id="trip-destination"
                name="destination"
                value={form.destination}
                onChange={update}
                required
              >
                <option value="">Choose a destination</option>
                {(destinations || []).map((destination) => (
                  <option key={destination._id} value={destination._id}>
                    {destination.name}, {destination.country}
                  </option>
                ))}
              </select>
              <FieldError>{errors.destination}</FieldError>
            </div>
            <div className="form-group">
              <label htmlFor="trip-budget">Total budget (PKR)</label>
              <input
                id="trip-budget"
                name="totalBudget"
                type="number"
                min="0"
                step="500"
                value={form.totalBudget}
                onChange={update}
                required
              />
              <FieldError>{errors.totalBudget}</FieldError>
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="trip-start">Start date</label>
              <input
                id="trip-start"
                name="startDate"
                type="date"
                value={form.startDate}
                onChange={update}
                required
              />
              <FieldError>{errors.startDate}</FieldError>
            </div>
            <div className="form-group">
              <label htmlFor="trip-end">End date</label>
              <input
                id="trip-end"
                name="endDate"
                type="date"
                min={form.startDate}
                value={form.endDate}
                onChange={update}
                required
              />
              <FieldError>{errors.endDate}</FieldError>
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="trip-resort">Stay (optional)</label>
              <select id="trip-resort" name="resortId" value={form.resortId} onChange={update}>
                <option value="">No resort selected yet</option>
                {resorts.map((resort) => (
                  <option key={resort._id} value={resort._id}>
                    {resort.name} · {formatPKR(resort.pricePerNight)}/night
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label htmlFor="trip-accommodation">Accommodation name</label>
              <input
                id="trip-accommodation"
                name="accommodationName"
                value={form.accommodationName}
                onChange={update}
                placeholder="Hunza Serenity Lodge"
              />
            </div>
          </div>
          <div className="form-group">
            <label htmlFor="trip-notes">Notes to self</label>
            <textarea
              id="trip-notes"
              name="notes"
              rows={3}
              value={form.notes}
              onChange={update}
              placeholder="Slow mornings. Keep one afternoon free."
            />
          </div>
          {serverError && <div className="v-error-inline">{serverError}</div>}
          <div className="modal-actions">
            <button className="btn btn-text" type="button" onClick={closeDialog}>
              Cancel<span>→</span>
            </button>
            <button className="btn btn-primary" type="submit" disabled={saving}>
              {saving ? 'Creating…' : 'Create Trip'}
              {!saving && <span>→</span>}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
