import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Img from '../components/Img';
import Modal from '../components/Modal';
import { ErrorPanel, FieldError, Loader } from '../components/UI';
import { useApi } from '../hooks/useApi';
import { useToast } from '../context/ToastContext';
import api, { downloadIcs, getApiError } from '../api/client';
import { getDestinationForCatalogue } from '../data/destinations';
import { capitalize, formatDateRange, formatPKR, isoDate, to12Hour } from '../utils/format';
import { STATUS_LABELS, applySuggestedItinerary, longDay, shortDay, tripDays } from '../utils/itinerary';
import { googleCalendarUrl } from '../utils/travel';

const TYPE_OPTIONS = [
  ['activity', 'Activity'],
  ['place', 'Place to visit'],
  ['restaurant', 'Food & drink'],
  ['spa', 'Wellness'],
  ['resort', 'Stay'],
  ['transport', 'Transport'],
  ['external', 'External booking / expense'],
];

const CATEGORY_OPTIONS = [
  ['accommodation', 'Accommodation'],
  ['activity', 'Activities'],
  ['restaurant', 'Food & drink'],
  ['spa', 'Wellness'],
  ['transportation', 'Transport'],
  ['other', 'Other'],
];
const CATEGORY_LABELS = Object.fromEntries(CATEGORY_OPTIONS);

const TYPE_MARKS = {
  activity: '✦',
  place: '⌖',
  restaurant: '☕',
  spa: '❀',
  resort: '⌂',
  transport: '✈',
  external: '↗',
  note: '✎',
};

const minutesOf = (time) => {
  const [hours, minutes] = String(time || '00:00').split(':').map(Number);
  return hours * 60 + (minutes || 0);
};
const timeOf = (minutes) => {
  const clamped = Math.min(Math.max(minutes, 0), 23 * 60 + 59);
  return `${String(Math.floor(clamped / 60)).padStart(2, '0')}:${String(clamped % 60).padStart(2, '0')}`;
};
// Keeps an item's duration when it moves to a new start time.
const shiftedEnd = (item, newStart) =>
  item.endTime ? timeOf(minutesOf(newStart) + (minutesOf(item.endTime) - minutesOf(item.startTime))) : '';

const emptyItem = (date) => ({
  date,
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

export default function TripPlanner() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { data, loading, error, refetch } = useApi(`/trips/${id}`, [id]);
  const { data: catalogue } = useApi('/experiences?limit=100');
  const [dialog, setDialog] = useState(null);
  const [dialogMode, setDialogMode] = useState('activity');
  const [editing, setEditing] = useState(null);
  const [itemForm, setItemForm] = useState(emptyItem(''));
  const [noteForm, setNoteForm] = useState({ date: '', startTime: '08:00', title: '', notes: '' });
  const [tripForm, setTripForm] = useState({ title: '', startDate: '', endDate: '', accommodationName: '' });
  const [tripNotes, setTripNotes] = useState('');
  const [budgetDraft, setBudgetDraft] = useState('');
  const [serviceId, setServiceId] = useState('');
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [weather, setWeather] = useState(null);

  const trip = data?.trip;
  const items = data?.items || [];
  const budget = data?.budget;
  const local = trip ? getDestinationForCatalogue(trip.destination) : null;
  const days = useMemo(() => (trip ? tripDays(trip.startDate, trip.endDate) : []), [trip?.startDate, trip?.endDate]);

  const itemsByDay = useMemo(() => {
    const map = {};
    items.forEach((item) => {
      const key = isoDate(item.date);
      if (!map[key]) map[key] = [];
      map[key].push(item);
    });
    Object.values(map).forEach((list) =>
      list.sort((a, b) => a.startTime.localeCompare(b.startTime) || (a.sortOrder || 0) - (b.sortOrder || 0))
    );
    return map;
  }, [items]);
  const outsideDates = items.filter((item) => !days.some((day) => day.date === isoDate(item.date)));
  const activeCount = items.filter((item) => item.status !== 'cancelled' && item.type !== 'note').length;

  useEffect(() => {
    if (!trip) return;
    setTripNotes(trip.notes || '');
    setBudgetDraft(String(trip.totalBudget || 0));
    setTripForm({
      title: trip.title,
      startDate: isoDate(trip.startDate),
      endDate: isoDate(trip.endDate),
      accommodationName: trip.accommodation?.name || '',
    });
  }, [trip?._id, trip?.notes, trip?.totalBudget, trip?.title, trip?.startDate, trip?.endDate]);

  useEffect(() => {
    if (!trip?._id) return undefined;
    let cancelled = false;
    api
      .get(`/trips/${trip._id}/weather`)
      .then(({ data: response }) => !cancelled && setWeather(response.data))
      .catch(() => !cancelled && setWeather(null));
    return () => {
      cancelled = true;
    };
  }, [trip?._id]);

  const resetFeedback = () => {
    setErrors({});
    setServerError('');
  };

  const closeDialog = () => {
    setDialog(null);
    setEditing(null);
    resetFeedback();
  };

  const run = async (task, success) => {
    setSaving(true);
    resetFeedback();
    try {
      await task();
      await refetch();
      if (success) showToast(success);
      return true;
    } catch (err) {
      const parsed = getApiError(err);
      setErrors(parsed.fieldErrors);
      setServerError(parsed.message);
      return false;
    } finally {
      setSaving(false);
    }
  };

  const openAddItem = (date, mode = 'activity') => {
    setEditing(null);
    setDialogMode(mode);
    setServiceId('');
    setItemForm({
      ...emptyItem(date || days[0]?.date || ''),
      ...(mode === 'expense' ? { type: 'external', expenseCategory: 'transportation' } : {}),
    });
    resetFeedback();
    setDialog('item');
  };

  const openEditItem = (item) => {
    setEditing(item);
    setDialogMode('activity');
    setServiceId('');
    setItemForm({
      date: isoDate(item.date),
      startTime: item.startTime,
      endTime: item.endTime || '',
      title: item.title,
      type: item.type,
      locationName: item.location?.name || '',
      estimatedCost: String(item.estimatedCost || ''),
      expenseCategory: item.expenseCategory || 'other',
      status: item.status || 'planned',
      notes: item.notes || '',
    });
    resetFeedback();
    setDialog(item.type === 'note' ? 'note-edit' : 'item');
  };

  const chooseService = (value) => {
    setServiceId(value);
    const service = (catalogue || []).find((row) => row._id === value);
    if (!service) return;
    setItemForm((current) => ({
      ...current,
      title: service.name,
      type: service.serviceType === 'spa' ? 'spa' : 'activity',
      locationName: service.location || '',
      estimatedCost: String(service.price || ''),
      expenseCategory: service.serviceType === 'spa' ? 'spa' : 'activity',
      startTime: service.slotTimes?.[0] || current.startTime,
    }));
  };

  const updateItemField = (name, value) => {
    setItemForm((current) => ({ ...current, [name]: value }));
    if (errors[name]) setErrors((current) => ({ ...current, [name]: '' }));
  };

  const submitItem = async (event) => {
    event.preventDefault();
    const payload = {
      date: itemForm.date,
      startTime: itemForm.startTime,
      endTime: itemForm.endTime || '',
      title: itemForm.title,
      type: itemForm.type,
      location: { name: itemForm.locationName },
      estimatedCost: Number(itemForm.estimatedCost || 0),
      expenseCategory: itemForm.expenseCategory,
      status: itemForm.status,
      notes: itemForm.notes,
    };
    const service = (catalogue || []).find((row) => row._id === serviceId);
    if (!editing && service) {
      payload.serviceType = service.serviceType;
      payload.serviceId = service._id;
    }
    const ok = await run(
      () =>
        editing
          ? api.put(`/trips/${trip._id}/items/${editing._id}`, payload)
          : api.post(`/trips/${trip._id}/items`, payload),
      editing ? 'Itinerary updated.' : dialogMode === 'expense' ? 'Expense added.' : 'Added to your itinerary.'
    );
    if (ok) closeDialog();
  };

  const openNote = (date) => {
    setEditing(null);
    setNoteForm({ date: date || days[0]?.date || '', startTime: '08:00', title: '', notes: '' });
    resetFeedback();
    setDialog('note');
  };

  const submitNote = async (event) => {
    event.preventDefault();
    const source = dialog === 'note-edit' ? itemForm : noteForm;
    const payload = {
      date: source.date,
      startTime: source.startTime,
      title: source.title.trim() || 'Personal note',
      type: 'note',
      notes: source.notes,
      estimatedCost: 0,
      expenseCategory: 'other',
    };
    const ok = await run(
      () =>
        dialog === 'note-edit'
          ? api.put(`/trips/${trip._id}/items/${editing._id}`, payload)
          : api.post(`/trips/${trip._id}/items`, payload),
      dialog === 'note-edit' ? 'Note updated.' : 'Note added to your journal.'
    );
    if (ok) closeDialog();
  };

  const removeItem = async (item) => {
    if (!window.confirm(`Remove “${item.title}” from this trip?${item.booking ? ' The linked booking will be cancelled.' : ''}`))
      return;
    setBusyId(item._id);
    try {
      if (item.booking && item.status !== 'cancelled') {
        try {
          await api.patch(`/bookings/${item.booking}/cancel`, { reason: 'Cancelled from the trip itinerary.' });
        } catch (err) {
          if (!/already cancelled/i.test(getApiError(err).message)) throw err;
        }
      }
      await api.delete(`/trips/${trip._id}/items/${item._id}`);
      await refetch();
      showToast('Removed from your itinerary.');
    } catch (err) {
      showToast(getApiError(err).message, 'error');
      await refetch();
    } finally {
      setBusyId(null);
    }
  };

  const moveItem = async (list, index, direction) => {
    const current = list[index];
    const neighbour = list[index + direction];
    if (!neighbour) return;
    setBusyId(current._id);
    try {
      if (current.startTime !== neighbour.startTime) {
        await Promise.all([
          api.put(`/trips/${trip._id}/items/${current._id}`, {
            startTime: neighbour.startTime,
            endTime: shiftedEnd(current, neighbour.startTime),
          }),
          api.put(`/trips/${trip._id}/items/${neighbour._id}`, {
            startTime: current.startTime,
            endTime: shiftedEnd(neighbour, current.startTime),
          }),
        ]);
      } else {
        await Promise.all([
          api.put(`/trips/${trip._id}/items/${current._id}`, { sortOrder: index + direction }),
          api.put(`/trips/${trip._id}/items/${neighbour._id}`, { sortOrder: index }),
        ]);
      }
      await refetch();
    } catch (err) {
      showToast(getApiError(err).message, 'error');
    } finally {
      setBusyId(null);
    }
  };

  const saveTripNotes = () => run(() => api.put(`/trips/${trip._id}`, { notes: tripNotes }), 'Trip notes saved.');

  const saveBudget = (event) => {
    event.preventDefault();
    return run(() => api.put(`/trips/${trip._id}`, { totalBudget: Number(budgetDraft || 0) }), 'Budget updated.');
  };

  const submitTrip = async (event) => {
    event.preventDefault();
    const ok = await run(
      () =>
        api.put(`/trips/${trip._id}`, {
          title: tripForm.title,
          startDate: tripForm.startDate,
          endDate: tripForm.endDate,
          accommodation: { name: tripForm.accommodationName },
        }),
      'Trip details updated.'
    );
    if (ok) closeDialog();
  };

  const deleteTrip = async () => {
    if (!window.confirm(`Delete “${trip.title}”? Its itinerary will be removed and linked bookings cancelled.`)) return;
    try {
      await api.delete(`/trips/${trip._id}`);
      showToast('Trip deleted.');
      navigate('/my-voyages', { replace: true });
    } catch (err) {
      showToast(getApiError(err).message, 'error');
    }
  };

  const exportIcs = async () => {
    try {
      await downloadIcs(`/trips/${trip._id}/calendar.ics`, `voyager-${trip.title.replace(/\s+/g, '-').toLowerCase()}.ics`);
      showToast('Calendar file downloaded — open it with your calendar app.');
    } catch (err) {
      showToast(getApiError(err).message, 'error');
    }
  };

  const applyTemplate = async () => {
    setSaving(true);
    try {
      const result = await applySuggestedItinerary(trip._id, days, local.itinerary);
      await refetch();
      showToast(
        result.skipped
          ? `${result.added} suggested stops added. ${result.skipped} didn’t fit your dates.`
          : `${result.added} suggested stops added.`
      );
    } finally {
      setSaving(false);
    }
  };

  const scrollTo = (elementId) => document.getElementById(elementId)?.scrollIntoView({ block: 'start' });

  if (loading && !data) {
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
        <Link to="/my-voyages" className="vx-btn vx-btn-outline">
          Back to My Voyages
        </Link>
      </div>
    );
  }

  const destinationName = trip.destination?.name || 'your destination';
  const percent = budget?.percentUsed || 0;
  const categories = Object.entries(budget?.byCategory || {}).filter(([, row]) => row.total > 0);
  const costItems = items.filter((item) => item.estimatedCost > 0 && item.status !== 'cancelled');

  const renderItem = (item, list, index) => {
    const cancelled = item.status === 'cancelled';
    const busy = busyId === item._id;
    const calendarLink = googleCalendarUrl({
      title: item.title,
      date: isoDate(item.date),
      startTime: item.startTime,
      endTime: item.endTime,
      details: `${trip.title}${item.notes ? ` — ${item.notes}` : ''}`,
      location: item.location?.name || destinationName,
    });
    if (item.type === 'note') {
      return (
        <li key={item._id} className="vx-plan-note">
          <span className="vx-plan-note-pin" aria-hidden="true" />
          <strong>{item.title}</strong>
          {item.notes && <p>{item.notes}</p>}
          <div className="vx-plan-actions">
            <button type="button" onClick={() => openEditItem(item)}>
              Edit
            </button>
            <button type="button" className="is-danger" onClick={() => removeItem(item)} disabled={busy}>
              Remove
            </button>
          </div>
        </li>
      );
    }
    return (
      <li key={item._id} className={`vx-plan-item ${cancelled ? 'is-cancelled' : ''}`}>
        <time>
          {to12Hour(item.startTime)}
          {item.endTime && <small>until {to12Hour(item.endTime)}</small>}
        </time>
        <div className="vx-plan-item-body">
          <span className="vx-plan-type">
            <span aria-hidden="true">{TYPE_MARKS[item.type] || '✦'}</span> {capitalize(item.type)}
            {cancelled && ' · Cancelled'}
          </span>
          <h4>{item.title}</h4>
          <div className="vx-plan-meta">
            {item.location?.name && item.location.name !== item.title && <span>⌖ {item.location.name}</span>}
            {item.estimatedCost > 0 && <span>{formatPKR(item.estimatedCost)}</span>}
            {item.booking && <span>Linked booking</span>}
          </div>
          {item.notes && <p>{item.notes}</p>}
          <div className="vx-plan-actions">
            {!cancelled && (
              <>
                <button type="button" onClick={() => moveItem(list, index, -1)} disabled={busy || index === 0} aria-label={`Move ${item.title} earlier`}>
                  ↑
                </button>
                <button
                  type="button"
                  onClick={() => moveItem(list, index, 1)}
                  disabled={busy || index === list.length - 1}
                  aria-label={`Move ${item.title} later`}
                >
                  ↓
                </button>
                <button type="button" onClick={() => openEditItem(item)}>
                  Edit
                </button>
                <a href={calendarLink} target="_blank" rel="noopener noreferrer">
                  Google Calendar ↗
                </a>
              </>
            )}
            <button type="button" className="is-danger" onClick={() => removeItem(item)} disabled={busy}>
              {busy ? '…' : 'Remove'}
            </button>
          </div>
        </div>
      </li>
    );
  };

  return (
    <div className="vx-page vx-planner">
      <header className="vx-planner-cover">
        <Img src={trip.coverImage || local?.heroImage || trip.destination?.heroImage} alt="" />
        <div className="vx-planner-cover-shade" aria-hidden="true" />
        <Link to="/my-voyages" className="vx-dest-back">
          ← My Voyages
        </Link>
        <div className="vx-planner-cover-copy">
          <span className="vx-eyebrow">
            {destinationName}
            {trip.destination?.country ? `, ${trip.destination.country}` : ''}
          </span>
          <h1>{trip.title}</h1>
          <p>
            {formatDateRange(trip.startDate, trip.endDate)} · {days.length} {days.length === 1 ? 'day' : 'days'} ·{' '}
            <span className={`vx-status vx-status-${trip.status}`}>{STATUS_LABELS[trip.status] || trip.status}</span>
          </p>
          <div className="vx-planner-cover-actions">
            <button type="button" className="vx-btn vx-btn-primary" onClick={() => openAddItem()}>
              + Add Activity
            </button>
            <button type="button" className="vx-btn vx-btn-ghost" onClick={() => openNote()}>
              Add Personal Note
            </button>
            <button type="button" className="vx-btn vx-btn-ghost" onClick={() => scrollTo('calendar')}>
              Add to Calendar
            </button>
            <button type="button" className="vx-btn vx-btn-ghost" onClick={() => setDialog('trip')}>
              Edit trip
            </button>
          </div>
        </div>
      </header>

      <div className="vx-planner-layout">
        <nav className="vx-day-index" aria-label="Trip days">
          <span className="vx-eyebrow">Your days</span>
          {days.map((day) => {
            const count = (itemsByDay[day.date] || []).filter((item) => item.status !== 'cancelled').length;
            return (
              <button type="button" key={day.date} onClick={() => scrollTo(`day-${day.number}`)}>
                <strong>{String(day.number).padStart(2, '0')}</strong>
                <span>{shortDay(day.date)}</span>
                <small>{count || '—'}</small>
              </button>
            );
          })}
          <button type="button" className="vx-day-index-extra" onClick={() => scrollTo('expenses')}>
            Expenses
          </button>
          <button type="button" className="vx-day-index-extra" onClick={() => scrollTo('calendar')}>
            Calendar
          </button>
        </nav>

        <div className="vx-planner-days">
          <div className="vx-planner-toolbar">
            <div>
              <span className="vx-index">✦</span>
              <h2>Daily itinerary</h2>
              <p>
                {activeCount} {activeCount === 1 ? 'plan' : 'plans'} across {days.length} days, ordered by time.
              </p>
            </div>
          </div>

          {items.length === 0 && (
            <div className="vx-empty vx-planner-empty">
              <span className="vx-hand">blank pages, endless options</span>
              <h3>No activities yet</h3>
              <p>Add your first plan, jot a note, or start from Voyager’s suggested days and make them your own.</p>
              <div className="vx-stack-actions vx-stack-actions-row">
                <button type="button" className="vx-btn vx-btn-primary" onClick={() => openAddItem()}>
                  Add the first activity
                </button>
                {local?.itinerary?.length > 0 && (
                  <button type="button" className="vx-btn vx-btn-outline" onClick={applyTemplate} disabled={saving}>
                    {saving ? 'Adding…' : `Use the suggested ${local.itinerary.length}-day itinerary`}
                  </button>
                )}
              </div>
            </div>
          )}

          {days.map((day) => {
            const list = itemsByDay[day.date] || [];
            return (
              <section className="vx-day" id={`day-${day.number}`} key={day.date} aria-labelledby={`day-${day.number}-title`}>
                <header className="vx-day-head">
                  <span className="vx-day-number">{String(day.number).padStart(2, '0')}</span>
                  <div>
                    <small>Day {day.number}</small>
                    <h3 id={`day-${day.number}-title`}>{longDay(day.date)}</h3>
                  </div>
                  <div className="vx-day-actions">
                    <button type="button" onClick={() => openAddItem(day.date)}>
                      + Activity
                    </button>
                    <button type="button" onClick={() => openNote(day.date)}>
                      + Note
                    </button>
                  </div>
                </header>
                {list.length ? (
                  <ol className="vx-plan-list">{list.map((item, index) => renderItem(item, list, index))}</ol>
                ) : (
                  <p className="vx-day-empty">Nothing planned yet — a free day is a plan too.</p>
                )}
              </section>
            );
          })}

          {outsideDates.length > 0 && (
            <section className="vx-day vx-day-outside">
              <header className="vx-day-head">
                <span className="vx-day-number">!</span>
                <div>
                  <small>Outside your dates</small>
                  <h3>These plans fall outside the current trip dates</h3>
                </div>
              </header>
              <ol className="vx-plan-list">
                {outsideDates.map((item, index) => renderItem(item, outsideDates, index))}
              </ol>
            </section>
          )}
        </div>

        <aside className="vx-planner-aside">
          <section className="vx-aside-card">
            <span className="vx-eyebrow">Trip notes</span>
            <textarea
              value={tripNotes}
              onChange={(event) => setTripNotes(event.target.value)}
              rows={5}
              maxLength={3000}
              placeholder="Packing reminders, people to message, things not to miss…"
              aria-label="Trip notes"
            />
            <button type="button" className="vx-btn vx-btn-outline vx-btn-small" onClick={saveTripNotes} disabled={saving || tripNotes === (trip.notes || '')}>
              Save notes
            </button>
          </section>

          <section className="vx-aside-card" id="expenses">
            <span className="vx-eyebrow">Estimated expenses</span>
            <strong className="vx-expense-total">{formatPKR(budget?.spent || 0)}</strong>
            <form className="vx-budget-form" onSubmit={saveBudget}>
              <label>
                <span>Budget (PKR)</span>
                <input type="number" min="0" step="500" value={budgetDraft} onChange={(event) => setBudgetDraft(event.target.value)} />
              </label>
              <button type="submit" className="vx-btn vx-btn-outline vx-btn-small" disabled={saving}>
                Save
              </button>
            </form>
            {Number(trip.totalBudget) > 0 && (
              <>
                <div className="vx-progress" aria-hidden="true">
                  <span style={{ width: `${Math.min(percent, 100)}%` }} className={percent > 100 ? 'is-over' : ''} />
                </div>
                <p className="vx-muted">
                  {percent}% of budget{budget?.overBudget ? ' · over budget' : ` · ${formatPKR(Math.max(budget?.remaining || 0, 0))} left`}
                </p>
              </>
            )}
            {categories.length > 0 && (
              <ul className="vx-expense-list">
                {categories.map(([category, row]) => (
                  <li key={category}>
                    <span>{CATEGORY_LABELS[category] || capitalize(category)}</span>
                    <strong>{formatPKR(row.total)}</strong>
                  </li>
                ))}
              </ul>
            )}
            {!costItems.length && <p className="vx-muted">Add a cost to any plan to see estimates here.</p>}
            <button type="button" className="vx-btn vx-btn-primary vx-btn-small" onClick={() => openAddItem(undefined, 'expense')}>
              + Add expense
            </button>
          </section>

          <section className="vx-aside-card" id="calendar">
            <span className="vx-eyebrow">Add to calendar</span>
            <button type="button" className="vx-btn vx-btn-primary vx-btn-small" onClick={exportIcs}>
              Download .ics file
            </button>
            <a
              className="vx-btn vx-btn-outline vx-btn-small"
              href={googleCalendarUrl({
                title: trip.title,
                date: isoDate(trip.startDate),
                endDate: isoDate(trip.endDate),
                details: `Voyager trip to ${destinationName}`,
                location: destinationName,
              })}
              target="_blank"
              rel="noopener noreferrer"
            >
              Add trip dates to Google Calendar ↗
            </a>
            <p className="vx-muted">
              The .ics file includes every planned activity. Google Calendar links open a pre-filled event for you to
              save — individual plans have their own link.
            </p>
            <span className="vx-coming-soon">Automatic Google Calendar sync — not connected yet</span>
          </section>

          {weather?.weather?.current && (
            <section className="vx-aside-card vx-weather">
              <span className="vx-eyebrow">Weather · {weather.location}</span>
              <strong>{Math.round(weather.weather.current.temperature)}°C</strong>
              <span>{weather.weather.current.description}</span>
              <small>{weather.weather.source === 'open-meteo' ? 'Live Open-Meteo forecast' : 'Demonstration forecast'}</small>
            </section>
          )}

          <button type="button" className="vx-delete-trip" onClick={deleteTrip}>
            Delete this trip
          </button>
        </aside>
      </div>

      <Modal
        open={dialog === 'item'}
        title={editing ? 'Edit plan' : dialogMode === 'expense' ? 'Add an estimated expense' : 'Add an activity'}
        onClose={closeDialog}
        size="md"
      >
        <form className="vx-form" onSubmit={submitItem}>
          {!editing && dialogMode === 'activity' && (catalogue || []).length > 0 && (
            <label className="vx-field">
              <span>Quick add from the Voyager catalogue (optional)</span>
              <select value={serviceId} onChange={(event) => chooseService(event.target.value)}>
                <option value="">Write your own</option>
                {catalogue.map((service) => (
                  <option key={service._id} value={service._id}>
                    {service.name}
                  </option>
                ))}
              </select>
            </label>
          )}
          <label className="vx-field">
            <span>{dialogMode === 'expense' ? 'What is it for?' : 'Title'}</span>
            <input
              value={itemForm.title}
              onChange={(event) => updateItemField('title', event.target.value)}
              placeholder={dialogMode === 'expense' ? 'Train tickets' : 'Morning at the fort'}
              required
            />
            <FieldError>{errors.title}</FieldError>
          </label>
          <div className="vx-field-grid vx-field-grid-3">
            <label className="vx-field">
              <span>Day</span>
              <select value={itemForm.date} onChange={(event) => updateItemField('date', event.target.value)}>
                {days.map((day) => (
                  <option key={day.date} value={day.date}>
                    Day {day.number} · {shortDay(day.date)}
                  </option>
                ))}
              </select>
              <FieldError>{errors.date}</FieldError>
            </label>
            <label className="vx-field">
              <span>Start</span>
              <input type="time" value={itemForm.startTime} onChange={(event) => updateItemField('startTime', event.target.value)} required />
              <FieldError>{errors.startTime}</FieldError>
            </label>
            <label className="vx-field">
              <span>End (optional)</span>
              <input type="time" value={itemForm.endTime} onChange={(event) => updateItemField('endTime', event.target.value)} />
            </label>
          </div>
          <div className="vx-field-grid">
            <label className="vx-field">
              <span>Type</span>
              <select value={itemForm.type} onChange={(event) => updateItemField('type', event.target.value)}>
                {TYPE_OPTIONS.map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <label className="vx-field">
              <span>Location</span>
              <input value={itemForm.locationName} onChange={(event) => updateItemField('locationName', event.target.value)} placeholder="Optional" />
            </label>
          </div>
          <div className="vx-field-grid">
            <label className="vx-field">
              <span>Estimated cost (PKR)</span>
              <input
                type="number"
                min="0"
                step="100"
                value={itemForm.estimatedCost}
                onChange={(event) => updateItemField('estimatedCost', event.target.value)}
                placeholder="0"
              />
              <FieldError>{errors.estimatedCost}</FieldError>
            </label>
            <label className="vx-field">
              <span>Expense category</span>
              <select value={itemForm.expenseCategory} onChange={(event) => updateItemField('expenseCategory', event.target.value)}>
                {CATEGORY_OPTIONS.map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label className="vx-field">
            <span>Notes</span>
            <textarea rows={3} value={itemForm.notes} onChange={(event) => updateItemField('notes', event.target.value)} />
          </label>
          {serverError && (
            <div className="vx-form-error" role="alert">
              {serverError}
            </div>
          )}
          <div className="vx-modal-actions">
            <button type="button" className="vx-btn vx-btn-outline" onClick={closeDialog}>
              Cancel
            </button>
            <button type="submit" className="vx-btn vx-btn-primary" disabled={saving}>
              {saving ? 'Saving…' : 'Save changes'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal open={dialog === 'note' || dialog === 'note-edit'} title={dialog === 'note-edit' ? 'Edit note' : 'Add a personal note'} onClose={closeDialog} size="md">
        <form className="vx-form" onSubmit={submitNote}>
          {(() => {
            const source = dialog === 'note-edit' ? itemForm : noteForm;
            const set = (name, value) =>
              dialog === 'note-edit'
                ? setItemForm((current) => ({ ...current, [name]: value }))
                : setNoteForm((current) => ({ ...current, [name]: value }));
            return (
              <>
                <div className="vx-field-grid">
                  <label className="vx-field">
                    <span>Day</span>
                    <select value={source.date} onChange={(event) => set('date', event.target.value)}>
                      {days.map((day) => (
                        <option key={day.date} value={day.date}>
                          Day {day.number} · {shortDay(day.date)}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="vx-field">
                    <span>Time</span>
                    <input type="time" value={source.startTime} onChange={(event) => set('startTime', event.target.value)} required />
                  </label>
                </div>
                <label className="vx-field">
                  <span>Heading</span>
                  <input value={source.title} onChange={(event) => set('title', event.target.value)} placeholder="Remember…" />
                </label>
                <label className="vx-field">
                  <span>Note</span>
                  <textarea rows={4} value={source.notes} onChange={(event) => set('notes', event.target.value)} placeholder="Bring cash for the bazaar." />
                </label>
              </>
            );
          })()}
          {serverError && (
            <div className="vx-form-error" role="alert">
              {serverError}
            </div>
          )}
          <div className="vx-modal-actions">
            <button type="button" className="vx-btn vx-btn-outline" onClick={closeDialog}>
              Cancel
            </button>
            <button type="submit" className="vx-btn vx-btn-primary" disabled={saving}>
              {saving ? 'Saving…' : 'Save note'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal open={dialog === 'trip'} title="Edit trip details" onClose={closeDialog} size="md">
        <form className="vx-form" onSubmit={submitTrip}>
          <label className="vx-field">
            <span>Trip name</span>
            <input value={tripForm.title} onChange={(event) => setTripForm((current) => ({ ...current, title: event.target.value }))} required />
            <FieldError>{errors.title}</FieldError>
          </label>
          <div className="vx-field-grid">
            <label className="vx-field">
              <span>Departure date</span>
              <input type="date" value={tripForm.startDate} onChange={(event) => setTripForm((current) => ({ ...current, startDate: event.target.value }))} required />
            </label>
            <label className="vx-field">
              <span>Return date</span>
              <input
                type="date"
                min={tripForm.startDate}
                value={tripForm.endDate}
                onChange={(event) => setTripForm((current) => ({ ...current, endDate: event.target.value }))}
                required
              />
            </label>
          </div>
          <label className="vx-field">
            <span>Where you’re staying (optional)</span>
            <input
              value={tripForm.accommodationName}
              onChange={(event) => setTripForm((current) => ({ ...current, accommodationName: event.target.value }))}
            />
          </label>
          {serverError && (
            <div className="vx-form-error" role="alert">
              {serverError}
            </div>
          )}
          <div className="vx-modal-actions">
            <button type="button" className="vx-btn vx-btn-outline" onClick={closeDialog}>
              Cancel
            </button>
            <button type="submit" className="vx-btn vx-btn-primary" disabled={saving}>
              {saving ? 'Saving…' : 'Save trip'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
