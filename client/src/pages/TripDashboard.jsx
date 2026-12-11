import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Img from '../components/Img';
import Modal from '../components/Modal';
import ReviewSection from '../components/ReviewSection';
import { ErrorPanel, FieldError, Loader, StatusBadge } from '../components/UI';
import { useApi } from '../hooks/useApi';
import { useToast } from '../context/ToastContext';
import api, { downloadIcs, getApiError } from '../api/client';
import {
  capitalize,
  dayLabel,
  formatDate,
  formatDateRange,
  formatPKR,
  isoDate,
  to12Hour,
} from '../utils/format';

const CATEGORY_LABELS = {
  accommodation: 'Accommodation',
  spa: 'Spa & wellness',
  activity: 'Activities',
  restaurant: 'Food & drink',
  transportation: 'Transport',
  other: 'Other',
};

const TYPE_OPTIONS = [
  ['activity', 'Activity'],
  ['spa', 'Spa / wellness'],
  ['restaurant', 'Restaurant'],
  ['resort', 'Resort / stay'],
  ['place', 'Place'],
  ['transport', 'Transport'],
  ['external', 'External booking'],
  ['note', 'Note'],
];

const STATUS_OPTIONS = [
  ['planned', 'Planned'],
  ['pending', 'Pending'],
  ['confirmed', 'Confirmed'],
  ['completed', 'Completed'],
];

const CATEGORY_OPTIONS = [
  ['accommodation', 'Accommodation'],
  ['spa', 'Spa & wellness'],
  ['activity', 'Activities'],
  ['restaurant', 'Food & drink'],
  ['transportation', 'Transport'],
  ['other', 'Other'],
];

const dateForTrip = (trip) => {
  const today = isoDate();
  const start = isoDate(trip.startDate);
  const end = isoDate(trip.endDate);
  if (today > end) return end;
  if (today < start) return start;
  return today;
};

const baseForm = (trip) => ({
  date: trip ? dateForTrip(trip) : isoDate(),
  startTime: '09:00',
  endTime: '',
  title: '',
  type: 'activity',
  locationName: '',
  estimatedCost: '',
  expenseCategory: 'activity',
  status: 'planned',
  notes: '',
});

export default function TripDashboard() {
  const { id } = useParams();
  const { data, loading, error, refetch } = useApi(`/trips/${id}`);
  const { data: catalogue } = useApi('/experiences?limit=100');
  const { showToast } = useToast();
  const [addOpen, setAddOpen] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [addForm, setAddForm] = useState(baseForm(null));
  const [editForm, setEditForm] = useState(baseForm(null));
  const [settingsForm, setSettingsForm] = useState({
    title: '',
    startDate: '',
    endDate: '',
    totalBudget: '',
    notes: '',
    accommodationName: '',
  });
  const [selectedServiceId, setSelectedServiceId] = useState('');
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [weather, setWeather] = useState(null);
  const messageTimer = useRef(null);

  const trip = data?.trip;
  const items = data?.items || [];
  const budget = data?.budget;
  const bookings = data?.bookings || [];
  const plannedItems = items.filter((item) => item.status !== 'cancelled');

  useEffect(() => {
    if (!trip) return;
    setAddForm(baseForm(trip));
    setSettingsForm({
      title: trip.title,
      startDate: isoDate(trip.startDate),
      endDate: isoDate(trip.endDate),
      totalBudget: String(trip.totalBudget || 0),
      notes: trip.notes || '',
      accommodationName: trip.accommodation?.name || '',
    });
  }, [trip?._id]);

  useEffect(() => {
    if (!trip?._id) return;
    let cancelled = false;
    api
      .get(`/trips/${trip._id}/weather`)
      .then(({ data: response }) => {
        if (!cancelled) setWeather(response.data);
      })
      .catch(() => {
        if (!cancelled) setWeather(null);
      });
    return () => {
      cancelled = true;
    };
  }, [trip?._id]);

  useEffect(
    () => () => {
      if (messageTimer.current) clearTimeout(messageTimer.current);
    },
    []
  );

  const flash = (text) => {
    setMessage(text);
    if (messageTimer.current) clearTimeout(messageTimer.current);
    messageTimer.current = setTimeout(() => setMessage(''), 3600);
  };

  const dayNumber = (date) => {
    if (!trip) return 1;
    const start = new Date(trip.startDate);
    start.setUTCHours(0, 0, 0, 0);
    const current = new Date(date);
    current.setUTCHours(0, 0, 0, 0);
    return Math.floor((current - start) / 86400000) + 1;
  };

  const budgetCategories = useMemo(() => {
    if (!budget?.byCategory) return [];
    return Object.entries(budget.byCategory)
      .filter(([, row]) => row.total > 0)
      .sort((a, b) => b[1].total - a[1].total);
  }, [budget]);

  const selectedService = useMemo(
    () => (catalogue || []).find((service) => service._id === selectedServiceId),
    [catalogue, selectedServiceId]
  );

  const updateAdd = (event) => {
    const { name, value } = event.target;
    setAddForm((current) => ({ ...current, [name]: value }));
    if (errors[name]) setErrors((current) => ({ ...current, [name]: '' }));
    if (serverError) setServerError('');
  };

  const chooseService = (event) => {
    const serviceId = event.target.value;
    setSelectedServiceId(serviceId);
    const service = (catalogue || []).find((item) => item._id === serviceId);
    if (!service) return;
    setAddForm((current) => ({
      ...current,
      title: service.name,
      type: service.serviceType === 'spa' ? 'spa' : 'activity',
      locationName: service.location || '',
      estimatedCost: String(service.price || ''),
      expenseCategory: service.serviceType === 'spa' ? 'spa' : 'activity',
      startTime: service.slotTimes?.[0] || current.startTime,
      notes: current.notes || 'Added from the Voyager catalogue.',
    }));
  };

  const openAdd = () => {
    setAddForm(baseForm(trip));
    setSelectedServiceId('');
    setErrors({});
    setServerError('');
    setAddOpen(true);
  };

  const submitAdd = async (event) => {
    event.preventDefault();
    setSaving(true);
    setErrors({});
    setServerError('');
    try {
      const payload = {
        date: addForm.date,
        startTime: addForm.startTime,
        endTime: addForm.endTime || undefined,
        title: addForm.title,
        type: addForm.type,
        location: { name: addForm.locationName || addForm.title },
        estimatedCost: Number(addForm.estimatedCost || 0),
        expenseCategory: addForm.expenseCategory,
        status: addForm.status,
        notes: addForm.notes,
      };
      if (selectedService) {
        payload.serviceType = selectedService.serviceType;
        payload.serviceId = selectedService._id;
      }
      await api.post(`/trips/${trip._id}/items`, payload);
      await refetch();
      setAddOpen(false);
      showToast('Activity added to your itinerary.');
      flash('Activity added to your itinerary.');
    } catch (err) {
      const parsed = getApiError(err);
      setErrors(parsed.fieldErrors);
      setServerError(parsed.message);
    } finally {
      setSaving(false);
    }
  };

  const openEdit = (item) => {
    setEditItem(item);
    setEditForm({
      date: isoDate(item.date),
      startTime: item.startTime || '09:00',
      endTime: item.endTime || '',
      title: item.title,
      type: item.type || 'activity',
      locationName: item.location?.name || '',
      estimatedCost: String(item.estimatedCost || ''),
      expenseCategory: item.expenseCategory || 'other',
      status: item.status || 'planned',
      notes: item.notes || '',
    });
    setErrors({});
    setServerError('');
  };

  const submitEdit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setErrors({});
    setServerError('');
    try {
      await api.put(`/trips/${trip._id}/items/${editItem._id}`, {
        date: editForm.date,
        startTime: editForm.startTime,
        endTime: editForm.endTime || '',
        title: editForm.title,
        type: editForm.type,
        location: { name: editForm.locationName || editForm.title },
        estimatedCost: Number(editForm.estimatedCost || 0),
        expenseCategory: editForm.expenseCategory,
        status: editForm.status,
        notes: editForm.notes,
      });
      await refetch();
      setEditItem(null);
      showToast('Itinerary item updated.');
      flash('Itinerary item updated.');
    } catch (err) {
      const parsed = getApiError(err);
      setErrors(parsed.fieldErrors);
      setServerError(parsed.message);
    } finally {
      setSaving(false);
    }
  };

  const cancelItem = async (item) => {
    if (!window.confirm(`Cancel “${item.title}”?${item.booking ? ' The linked booking will also be cancelled.' : ''}`))
      return;
    try {
      if (item.booking) {
        await api.patch(`/bookings/${item.booking}/cancel`, {
          reason: 'Cancelled from the trip itinerary.',
        });
      } else {
        await api.delete(`/trips/${trip._id}/items/${item._id}`);
      }
      await refetch();
      showToast('Item cancelled.');
      flash('Item cancelled. Availability has been released.');
    } catch (err) {
      const parsed = getApiError(err);
      if (item.booking && /already cancelled/i.test(parsed.message)) {
        try {
          await api.delete(`/trips/${trip._id}/items/${item._id}`);
          await refetch();
          flash('Cancelled item removed from the timeline.');
          return;
        } catch {
          // fall through to the toast
        }
      }
      showToast(parsed.message, 'error');
    }
  };

  const removeCancelled = async (item) => {
    try {
      await api.delete(`/trips/${trip._id}/items/${item._id}`);
      await refetch();
      showToast('Cancelled item removed.');
    } catch (err) {
      showToast(getApiError(err).message, 'error');
    }
  };

  const saveSettings = async (event) => {
    event.preventDefault();
    setSaving(true);
    setErrors({});
    setServerError('');
    try {
      await api.put(`/trips/${trip._id}`, {
        title: settingsForm.title,
        startDate: settingsForm.startDate,
        endDate: settingsForm.endDate,
        totalBudget: Number(settingsForm.totalBudget || 0),
        notes: settingsForm.notes,
        accommodation: { name: settingsForm.accommodationName },
      });
      await refetch();
      setSettingsOpen(false);
      showToast('Trip details updated.');
      flash('Trip details updated.');
    } catch (err) {
      const parsed = getApiError(err);
      setErrors(parsed.fieldErrors);
      setServerError(parsed.message);
    } finally {
      setSaving(false);
    }
  };

  const exportCalendar = async () => {
    try {
      await downloadIcs(`/trips/${trip._id}/calendar.ics`, `voyager-${trip.title.replace(/\s+/g, '-').toLowerCase()}.ics`);
      showToast('Calendar file downloaded. Open it in your calendar app.');
    } catch (err) {
      showToast(getApiError(err).message, 'error');
    }
  };

  if (loading) {
    return (
      <div className="container page-shell">
        <Loader label="Opening your travel journal…" />
      </div>
    );
  }

  if (error || !trip) {
    return (
      <div className="container page-shell">
        <ErrorPanel message={error?.message || 'Trip not found.'} onRetry={refetch} />
        <Link to="/trips" className="btn btn-outline">
          Back to my trips
        </Link>
      </div>
    );
  }

  const percent = budget?.percentUsed || 0;
  const minDate = isoDate(trip.startDate);
  const maxDate = isoDate(trip.endDate);

  return (
    <div className="itinerary page-shell">
      <div className="container">
        <div className="itinerary-header">
          <span className="kicker">My Itinerary</span>
          <h1>Your Travel Journal</h1>
          <p>
            A personalised timeline of your wellness trip — bookings, activities, reminders, and budget,
            all in one place.
          </p>
        </div>

        <div className="trip-cover">
          <Img src={trip.coverImage || trip.destination?.heroImage} alt={trip.title} />
          <div className="trip-cover-overlay">
            <span className="trip-cover-dates">{formatDateRange(trip.startDate, trip.endDate)}</span>
            <h3>{trip.title}</h3>
            <span className="trip-cover-place">
              {trip.destination?.name}
              {trip.destination?.country ? `, ${trip.destination.country}` : ''}
            </span>
          </div>
          <div className="trip-cover-actions">
            <button className="btn btn-cover" type="button" onClick={() => setSettingsOpen(true)}>
              Edit trip
            </button>
            <button className="btn btn-cover" type="button" onClick={exportCalendar}>
              Calendar .ics
            </button>
            <Link className="btn btn-cover" to="/bookings">
              Bookings
            </Link>
          </div>
        </div>

        <div className="dashboard-grid">
          <div className="trip-summary">
            <h3>Trip Overview</h3>
            <p>{trip.title}</p>
            <p>
              {formatDateRange(trip.startDate, trip.endDate)} · {plannedItems.length} activities planned
            </p>
            <p className="muted small">
              {trip.accommodation?.name || 'No accommodation set'} · {trip.destination?.name}
            </p>
            {trip.notes && <p className="trip-summary-note">“{trip.notes}”</p>}
            <div className="trip-summary-tags">
              <StatusBadge status={trip.status} />
              <span className="quiet-chip">{bookings.length} bookings</span>
              <span className="quiet-chip">{formatPKR(trip.totalBudget)} budget</span>
            </div>
            {weather?.weather?.current && (
              <div className="weather-mini">
                <span className="kicker">Weather at {weather.location}</span>
                <strong>{Math.round(weather.weather.current.temperature)}°C</strong>
                <span>{weather.weather.current.description}</span>
                <small className="muted">
                  {weather.weather.source === 'open-meteo'
                    ? 'Live Open-Meteo forecast'
                    : 'Demonstration forecast'}
                </small>
              </div>
            )}
            <div className="trip-summary-actions">
              <button className="btn btn-text" type="button" onClick={() => setSettingsOpen(true)}>
                Edit dates & budget<span>→</span>
              </button>
            </div>
          </div>

          <div className="budget-card">
            <h3>Budget Tracker</h3>
            <div className="budget-amount">
              {formatPKR(budget?.spent || 0)} / {formatPKR(trip.totalBudget || 0)}
            </div>
            <div className="budget-progress">
              <div
                className="budget-progress-fill"
                style={{ width: `${Math.min(percent, 100)}%`, background: percent > 100 ? '#D94B3F' : undefined }}
              />
            </div>
            <div className="budget-text">
              {percent}% of budget used
              {budget?.overBudget ? ' · over budget' : ` · ${formatPKR(Math.max(budget?.remaining || 0, 0))} left`}
            </div>
            {budgetCategories.length > 0 && (
              <div className="budget-breakdown">
                {budgetCategories.map(([category, row]) => (
                  <div className="budget-row" key={category}>
                    <span>{CATEGORY_LABELS[category] || capitalize(category)}</span>
                    <strong>{formatPKR(row.total)}</strong>
                  </div>
                ))}
              </div>
            )}
          </div>

          <aside className="aside-actions">
            <button className="btn btn-add-activity" type="button" onClick={openAdd}>
              + Add Activity<span>→</span>
            </button>
            <div className="alerts-card">
              <h3>Smart Reminders</h3>
              <p>
                Traffic- and weather-adjusted departure alerts via in-app, calendar, and WhatsApp.
              </p>
              <Link className="btn btn-accent" to="/notifications">
                Alert Settings<span>→</span>
              </Link>
              <button className="btn btn-outline btn-small alerts-secondary" type="button" onClick={exportCalendar}>
                Download calendar<span>→</span>
              </button>
            </div>
          </aside>
        </div>

        {message && (
          <div className="confirmation">
            ✦ {message}
          </div>
        )}

        <section className="itinerary-timeline">
          <div className="timeline-heading">
            <h3>Trip Timeline</h3>
            <span className="muted small">
              {plannedItems.length} planned · {items.filter((item) => item.status === 'cancelled').length} cancelled
            </span>
          </div>
          {items.length ? (
            <div className="timeline">
              {items.map((item) => {
                const cancelled = item.status === 'cancelled';
                return (
                  <article key={item._id} className={`timeline-item ${cancelled ? 'timeline-item-cancelled' : ''}`}>
                    <span className={`timeline-marker ${cancelled ? 'cancelled' : ''}`} />
                    <span className="timeline-time">
                      {to12Hour(item.startTime)}
                      {item.endTime ? ` – ${to12Hour(item.endTime)}` : ''}
                    </span>
                    <h4>{item.title}</h4>
                    <p>
                      Day {dayNumber(item.date)} · {dayLabel(item.date)} {formatDate(item.date)}
                    </p>
                    <span className={`timeline-status status-badge ${cancelled ? 'status-cancelled' : item.status === 'confirmed' ? 'status-confirmed' : item.status === 'pending' ? 'status-pending' : 'status-neutral'}`}>
                      {capitalize(item.status)}
                    </span>
                    <div className="timeline-meta">
                      {item.location?.name && <span>{item.location.name}</span>}
                      <span>{formatPKR(item.estimatedCost)}</span>
                      {item.booking && <span className="quiet-chip">Booked</span>}
                      {item.isExternal && <span className="quiet-chip">External</span>}
                    </div>
                    {item.notes && <p className="timeline-note">{item.notes}</p>}
                    <div className="timeline-actions">
                      {!cancelled ? (
                        <>
                          <button className="btn btn-text" type="button" onClick={() => openEdit(item)}>
                            Edit<span>→</span>
                          </button>
                          <button className="btn btn-text danger-text" type="button" onClick={() => cancelItem(item)}>
                            Cancel<span>→</span>
                          </button>
                        </>
                      ) : (
                        <button className="btn btn-text" type="button" onClick={() => removeCancelled(item)}>
                          Remove from timeline<span>→</span>
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="v-empty">
              <span className="v-empty-mark">✦</span>
              <h3>No activities yet</h3>
              <p>Add a spa ritual, a walk or a long lunch to begin the timeline.</p>
              <button className="btn btn-primary btn-small" type="button" onClick={openAdd}>
                Add the first activity
              </button>
            </div>
          )}
        </section>

        <ReviewSection targetType="Trip" targetId={trip._id} onReviewChange={refetch} />
      </div>

      <Modal open={addOpen} title="Add to your itinerary" onClose={() => setAddOpen(false)} size="md">
        <form className="stack-form" onSubmit={submitAdd}>
          <div className="form-group">
            <label htmlFor="catalogue-service">Quick add from the catalogue (optional)</label>
            <select id="catalogue-service" value={selectedServiceId} onChange={chooseService}>
              <option value="">Write a custom activity</option>
              {(catalogue || []).map((service) => (
                <option value={service._id} key={service._id}>
                  {service.name} · {formatPKR(service.price)}
                </option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label htmlFor="item-title">Title</label>
            <input
              id="item-title"
              name="title"
              value={addForm.title}
              onChange={updateAdd}
              placeholder="Sunrise yoga on the terrace"
              required
            />
            <FieldError>{errors.title}</FieldError>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="item-date">Date</label>
              <input
                id="item-date"
                name="date"
                type="date"
                min={minDate}
                max={maxDate}
                value={addForm.date}
                onChange={updateAdd}
                required
              />
              <FieldError>{errors.date}</FieldError>
            </div>
            <div className="form-group">
              <label htmlFor="item-start">Start time</label>
              <input
                id="item-start"
                name="startTime"
                type="time"
                value={addForm.startTime}
                onChange={updateAdd}
                required
              />
              <FieldError>{errors.startTime}</FieldError>
            </div>
            <div className="form-group">
              <label htmlFor="item-end">End time (optional)</label>
              <input id="item-end" name="endTime" type="time" value={addForm.endTime} onChange={updateAdd} />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="item-type">Type</label>
              <select id="item-type" name="type" value={addForm.type} onChange={updateAdd}>
                {TYPE_OPTIONS.map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label htmlFor="item-status">Status</label>
              <select id="item-status" name="status" value={addForm.status} onChange={updateAdd}>
                {STATUS_OPTIONS.map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="item-cost">Estimated cost (PKR)</label>
              <input
                id="item-cost"
                name="estimatedCost"
                type="number"
                min="0"
                step="100"
                value={addForm.estimatedCost}
                onChange={updateAdd}
              />
            </div>
            <div className="form-group">
              <label htmlFor="item-category">Budget category</label>
              <select id="item-category" name="expenseCategory" value={addForm.expenseCategory} onChange={updateAdd}>
                {CATEGORY_OPTIONS.map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="form-group">
            <label htmlFor="item-location">Location</label>
            <input
              id="item-location"
              name="locationName"
              value={addForm.locationName}
              onChange={updateAdd}
              placeholder="Garden Terrace"
            />
          </div>
          <div className="form-group">
            <label htmlFor="item-notes">Notes</label>
            <textarea
              id="item-notes"
              name="notes"
              rows={3}
              value={addForm.notes}
              onChange={updateAdd}
              placeholder="Anything to remember on the day."
            />
          </div>
          {serverError && <div className="v-error-inline">{serverError}</div>}
          <div className="modal-actions">
            <button className="btn btn-text" type="button" onClick={() => setAddOpen(false)}>
              Cancel<span>→</span>
            </button>
            <button className="btn btn-primary" type="submit" disabled={saving}>
              {saving ? 'Adding…' : 'Add Activity'}
              {!saving && <span>→</span>}
            </button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(editItem)} title="Edit itinerary item" onClose={() => setEditItem(null)} size="md">
        <form className="stack-form" onSubmit={submitEdit}>
          <div className="form-group">
            <label htmlFor="edit-title">Title</label>
            <input
              id="edit-title"
              value={editForm.title}
              onChange={(event) => setEditForm((current) => ({ ...current, title: event.target.value }))}
              required
            />
            <FieldError>{errors.title}</FieldError>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="edit-date">Date</label>
              <input
                id="edit-date"
                type="date"
                min={minDate}
                max={maxDate}
                value={editForm.date}
                onChange={(event) => setEditForm((current) => ({ ...current, date: event.target.value }))}
                required
              />
              <FieldError>{errors.date}</FieldError>
            </div>
            <div className="form-group">
              <label htmlFor="edit-start">Start time</label>
              <input
                id="edit-start"
                type="time"
                value={editForm.startTime}
                onChange={(event) =>
                  setEditForm((current) => ({ ...current, startTime: event.target.value }))
                }
                required
              />
              <FieldError>{errors.startTime}</FieldError>
            </div>
            <div className="form-group">
              <label htmlFor="edit-end">End time</label>
              <input
                id="edit-end"
                type="time"
                value={editForm.endTime}
                onChange={(event) => setEditForm((current) => ({ ...current, endTime: event.target.value }))}
              />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="edit-type">Type</label>
              <select
                id="edit-type"
                value={editForm.type}
                onChange={(event) => setEditForm((current) => ({ ...current, type: event.target.value }))}
              >
                {TYPE_OPTIONS.map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label htmlFor="edit-status">Status</label>
              <select
                id="edit-status"
                value={editForm.status}
                onChange={(event) => setEditForm((current) => ({ ...current, status: event.target.value }))}
              >
                {[...STATUS_OPTIONS, ['cancelled', 'Cancelled']].map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="edit-cost">Estimated cost (PKR)</label>
              <input
                id="edit-cost"
                type="number"
                min="0"
                step="100"
                value={editForm.estimatedCost}
                onChange={(event) =>
                  setEditForm((current) => ({ ...current, estimatedCost: event.target.value }))
                }
              />
            </div>
            <div className="form-group">
              <label htmlFor="edit-category">Budget category</label>
              <select
                id="edit-category"
                value={editForm.expenseCategory}
                onChange={(event) =>
                  setEditForm((current) => ({ ...current, expenseCategory: event.target.value }))
                }
              >
                {CATEGORY_OPTIONS.map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="form-group">
            <label htmlFor="edit-location">Location</label>
            <input
              id="edit-location"
              value={editForm.locationName}
              onChange={(event) =>
                setEditForm((current) => ({ ...current, locationName: event.target.value }))
              }
            />
          </div>
          <div className="form-group">
            <label htmlFor="edit-notes">Notes</label>
            <textarea
              id="edit-notes"
              rows={3}
              value={editForm.notes}
              onChange={(event) => setEditForm((current) => ({ ...current, notes: event.target.value }))}
            />
          </div>
          {serverError && <div className="v-error-inline">{serverError}</div>}
          <div className="modal-actions">
            <button className="btn btn-text" type="button" onClick={() => setEditItem(null)}>
              Cancel<span>→</span>
            </button>
            <button className="btn btn-primary" type="submit" disabled={saving}>
              {saving ? 'Saving…' : 'Save Changes'}
              {!saving && <span>→</span>}
            </button>
          </div>
        </form>
      </Modal>

      <Modal open={settingsOpen} title="Edit trip details" onClose={() => setSettingsOpen(false)} size="md">
        <form className="stack-form" onSubmit={saveSettings}>
          <div className="form-group">
            <label htmlFor="settings-title">Trip title</label>
            <input
              id="settings-title"
              value={settingsForm.title}
              onChange={(event) => setSettingsForm((current) => ({ ...current, title: event.target.value }))}
              required
            />
            <FieldError>{errors.title}</FieldError>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="settings-start">Start date</label>
              <input
                id="settings-start"
                type="date"
                value={settingsForm.startDate}
                onChange={(event) =>
                  setSettingsForm((current) => ({ ...current, startDate: event.target.value }))
                }
                required
              />
              <FieldError>{errors.startDate}</FieldError>
            </div>
            <div className="form-group">
              <label htmlFor="settings-end">End date</label>
              <input
                id="settings-end"
                type="date"
                min={settingsForm.startDate}
                value={settingsForm.endDate}
                onChange={(event) => setSettingsForm((current) => ({ ...current, endDate: event.target.value }))}
                required
              />
              <FieldError>{errors.endDate}</FieldError>
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="settings-budget">Total budget (PKR)</label>
              <input
                id="settings-budget"
                type="number"
                min="0"
                step="500"
                value={settingsForm.totalBudget}
                onChange={(event) =>
                  setSettingsForm((current) => ({ ...current, totalBudget: event.target.value }))
                }
                required
              />
              <FieldError>{errors.totalBudget}</FieldError>
            </div>
            <div className="form-group">
              <label htmlFor="settings-accommodation">Accommodation name</label>
              <input
                id="settings-accommodation"
                value={settingsForm.accommodationName}
                onChange={(event) =>
                  setSettingsForm((current) => ({ ...current, accommodationName: event.target.value }))
                }
              />
            </div>
          </div>
          <div className="form-group">
            <label htmlFor="settings-notes">Notes</label>
            <textarea
              id="settings-notes"
              rows={3}
              value={settingsForm.notes}
              onChange={(event) => setSettingsForm((current) => ({ ...current, notes: event.target.value }))}
            />
          </div>
          {serverError && <div className="v-error-inline">{serverError}</div>}
          <div className="modal-actions">
            <button className="btn btn-text" type="button" onClick={() => setSettingsOpen(false)}>
              Cancel<span>→</span>
            </button>
            <button className="btn btn-primary" type="submit" disabled={saving}>
              {saving ? 'Saving…' : 'Save Trip'}
              {!saving && <span>→</span>}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
