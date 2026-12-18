import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Modal from '../components/Modal';
import { EmptyState, ErrorPanel, FieldError, Loader, PageHeader, StatusBadge } from '../components/UI';
import { useApi } from '../hooks/useApi';
import { useToast } from '../context/ToastContext';
import api, { getApiError, downloadIcs } from '../api/client';
import {
  capitalize,
  formatDate,
  formatDateRange,
  formatPKR,
  isoDate,
  to12Hour,
} from '../utils/format';

const FILTERS = [
  ['all', 'All'],
  ['upcoming', 'Upcoming'],
  ['pending', 'Pending'],
  ['confirmed', 'Confirmed'],
  ['cancelled', 'Cancelled'],
  ['completed', 'Completed'],
  ['external', 'External'],
];

const emptyExternal = {
  provider: 'Skyscanner',
  serviceName: '',
  date: isoDate(),
  endDate: '',
  startTime: '09:00',
  endTime: '',
  guests: 1,
  totalCost: '',
  referenceNumber: '',
  externalUrl: '',
  tripId: '',
  notes: '',
};

export default function Bookings() {
  const { data: bookings, loading, error, refetch } = useApi('/bookings?limit=100');
  const { data: trips } = useApi('/trips');
  const { data: providers } = useApi('/bookings/external-providers');
  const { showToast } = useToast();
  const [filter, setFilter] = useState('all');
  const [externalOpen, setExternalOpen] = useState(false);
  const [externalForm, setExternalForm] = useState(emptyExternal);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [saving, setSaving] = useState(false);
  const [cancellingId, setCancellingId] = useState(null);

  useEffect(() => {
    if (trips?.length && !externalForm.tripId) {
      setExternalForm((current) => ({ ...current, tripId: trips[0]._id }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trips]);

  const filtered = (bookings || []).filter((booking) => {
    if (filter === 'all') return true;
    if (filter === 'upcoming') {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      return new Date(booking.date) >= today && ['pending', 'confirmed'].includes(booking.status);
    }
    if (filter === 'external') return booking.type === 'external';
    return booking.status === filter;
  });

  const updateExternal = (event) => {
    const { name, value } = event.target;
    setExternalForm((current) => ({ ...current, [name]: value }));
    if (errors[name]) setErrors((current) => ({ ...current, [name]: '' }));
    if (serverError) setServerError('');
  };

  const submitExternal = async (event) => {
    event.preventDefault();
    setSaving(true);
    setErrors({});
    setServerError('');
    try {
      await api.post('/bookings', {
        type: 'external',
        provider: externalForm.provider,
        serviceName: externalForm.serviceName,
        date: externalForm.date,
        endDate: externalForm.endDate || undefined,
        startTime: externalForm.startTime || undefined,
        endTime: externalForm.endTime || undefined,
        guests: Number(externalForm.guests || 1),
        totalCost: Number(externalForm.totalCost || 0),
        referenceNumber: externalForm.referenceNumber,
        externalUrl: externalForm.externalUrl,
        tripId: externalForm.tripId || undefined,
        notes: externalForm.notes,
        status: 'confirmed',
      });
      await refetch();
      setExternalOpen(false);
      setExternalForm({ ...emptyExternal, tripId: trips?.[0]?._id || '' });
      showToast('External booking recorded in your journal.');
    } catch (err) {
      const parsed = getApiError(err);
      setErrors(parsed.fieldErrors);
      setServerError(parsed.message);
    } finally {
      setSaving(false);
    }
  };

  const cancelBooking = async (booking) => {
    if (!window.confirm(`Cancel the booking for “${booking.serviceName}”?`)) return;
    setCancellingId(booking._id);
    try {
      await api.patch(`/bookings/${booking._id}/cancel`, {
        reason: 'Cancelled by traveller from the bookings page.',
      });
      await refetch();
      showToast('Booking cancelled. The linked itinerary item was updated.');
    } catch (err) {
      showToast(getApiError(err).message, 'error');
    } finally {
      setCancellingId(null);
    }
  };

  const downloadAll = async () => {
    try {
      await downloadIcs('/notifications/calendar.ics', 'voyager-reminders.ics');
      showToast('Calendar file downloaded.');
    } catch (err) {
      showToast(getApiError(err).message, 'error');
    }
  };

  const canCancel = (booking) => {
    if (!['pending', 'confirmed'].includes(booking.status)) return false;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return new Date(booking.date) >= today;
  };

  return (
    <div className="page-shell bookings-page">
      <div className="container">
        <PageHeader kicker="Bookings" title="Requests & reservations">
          Every Voyager request and manually recorded external booking lives here. Nothing is presented as
          synchronised when it is not.
        </PageHeader>

        <div className="page-toolbar">
          <div className="filter-tabs">
            {FILTERS.map(([value, label]) => (
              <button
                key={value}
                type="button"
                className={`filter-tab ${filter === value ? 'active' : ''}`}
                onClick={() => setFilter(value)}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="toolbar-actions">
            <button className="btn btn-outline btn-small" type="button" onClick={downloadAll}>
              Calendar .ics
            </button>
            <button className="btn btn-primary btn-small" type="button" onClick={() => setExternalOpen(true)}>
              Record external booking
            </button>
          </div>
        </div>

        <section className="external-partners">
          <div>
            <span className="kicker">External partners</span>
            <p className="muted small">
              Book on the partner site, then record the reference here so it appears in your itinerary.
            </p>
          </div>
          <div className="partner-links">
            {(providers || []).map((provider) => (
              <a
                key={provider.name}
                href={provider.url}
                target="_blank"
                rel="noreferrer"
                className="partner-card"
              >
                <strong>{provider.name}</strong>
                <span>{provider.description}</span>
                <span className="view-destination">Open site ↗</span>
              </a>
            ))}
          </div>
        </section>

        {error ? (
          <ErrorPanel message={error.message} onRetry={refetch} />
        ) : loading ? (
          <Loader label="Reading your booking folder…" />
        ) : filtered.length ? (
          <div className="booking-list">
            {filtered.map((booking) => (
              <article className="booking-row" key={booking._id}>
                <div className="booking-date-block">
                  <span>{new Date(booking.date).toLocaleDateString('en-GB', { month: 'short' }).toUpperCase()}</span>
                  <strong>{new Date(booking.date).getUTCDate()}</strong>
                  <span>{new Date(booking.date).getUTCFullYear()}</span>
                </div>
                <div className="booking-main">
                  <div className="booking-heading">
                    <div>
                      <span className="kicker">
                        {capitalize(booking.type)} · {booking.provider}
                      </span>
                      <h3>{booking.serviceName}</h3>
                    </div>
                    <StatusBadge status={booking.status} />
                  </div>
                  <div className="booking-meta">
                    <span>
                      {booking.endDate
                        ? formatDateRange(booking.date, booking.endDate)
                        : formatDate(booking.date)}
                      {booking.startTime ? ` · ${to12Hour(booking.startTime)}` : ''}
                      {booking.endTime && !booking.endDate ? ` – ${to12Hour(booking.endTime)}` : ''}
                    </span>
                    <span>{booking.guests} guest{booking.guests > 1 ? 's' : ''}</span>
                    <span>{formatPKR(booking.totalCost)}</span>
                    {booking.trip && <span>Trip: {booking.trip.title}</span>}
                    {booking.referenceNumber && <span>Ref: {booking.referenceNumber}</span>}
                  </div>
                  {booking.notes && <p className="booking-notes">{booking.notes}</p>}
                  {booking.type === 'external' && (
                    <div className="booking-flags">
                      <span className="source-badge source-demo">Manually recorded · not synchronised</span>
                      {booking.externalUrl && (
                        <a href={booking.externalUrl} target="_blank" rel="noreferrer" className="muted small">
                          Partner listing ↗
                        </a>
                      )}
                    </div>
                  )}
                  <div className="booking-actions">
                    {booking.trip && (
                      <Link to={`/trips/${booking.trip._id}`} className="btn btn-text">
                        Open trip<span>→</span>
                      </Link>
                    )}
                    {canCancel(booking) && (
                      <button
                        className="btn btn-text danger-text"
                        type="button"
                        onClick={() => cancelBooking(booking)}
                        disabled={cancellingId === booking._id}
                      >
                        {cancellingId === booking._id ? 'Cancelling…' : 'Cancel booking'}
                        {cancellingId !== booking._id && <span>→</span>}
                      </button>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <EmptyState title="No bookings in this view" actionLabel="Find an activity" actionTo="/activities">
            <p>
              Request a treatment, a room or an activity — or record an external booking after you buy it
              elsewhere.
            </p>
          </EmptyState>
        )}
      </div>

      <Modal open={externalOpen} title="Record an external booking" onClose={() => setExternalOpen(false)} size="md">
        <form className="stack-form" onSubmit={submitExternal}>
          <div className="v-notice v-notice-info">
            Voyager does not connect to external booking systems. This record is for your own itinerary and
            is labelled as manually entered.
          </div>
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="external-provider">Provider</label>
              <select id="external-provider" name="provider" value={externalForm.provider} onChange={updateExternal}>
                {(providers || []).map((provider) => (
                  <option key={provider.name} value={provider.name}>
                    {provider.name}
                  </option>
                ))}
                <option value="Other">Other</option>
              </select>
            </div>
            <div className="form-group">
              <label htmlFor="external-trip">Attach to trip</label>
              <select id="external-trip" name="tripId" value={externalForm.tripId} onChange={updateExternal}>
                <option value="">Do not attach</option>
                {(trips || []).map((trip) => (
                  <option key={trip._id} value={trip._id}>
                    {trip.title}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="form-group">
            <label htmlFor="external-name">Booking / service name</label>
            <input
              id="external-name"
              name="serviceName"
              value={externalForm.serviceName}
              onChange={updateExternal}
              placeholder="Return flight — Islamabad to Gilgit"
              required
            />
            <FieldError>{errors.serviceName}</FieldError>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="external-date">Date</label>
              <input
                id="external-date"
                name="date"
                type="date"
                value={externalForm.date}
                onChange={updateExternal}
                required
              />
              <FieldError>{errors.date}</FieldError>
            </div>
            <div className="form-group">
              <label htmlFor="external-end">End date (optional)</label>
              <input
                id="external-end"
                name="endDate"
                type="date"
                min={externalForm.date}
                value={externalForm.endDate}
                onChange={updateExternal}
              />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="external-start">Start time</label>
              <input
                id="external-start"
                name="startTime"
                type="time"
                value={externalForm.startTime}
                onChange={updateExternal}
              />
            </div>
            <div className="form-group">
              <label htmlFor="external-endtime">End time</label>
              <input
                id="external-endtime"
                name="endTime"
                type="time"
                value={externalForm.endTime}
                onChange={updateExternal}
              />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="external-cost">Total cost (PKR)</label>
              <input
                id="external-cost"
                name="totalCost"
                type="number"
                min="0"
                step="100"
                value={externalForm.totalCost}
                onChange={updateExternal}
              />
            </div>
            <div className="form-group">
              <label htmlFor="external-ref">Reference number</label>
              <input
                id="external-ref"
                name="referenceNumber"
                value={externalForm.referenceNumber}
                onChange={updateExternal}
                placeholder="SKY-7842"
              />
            </div>
          </div>
          <div className="form-group">
            <label htmlFor="external-url">Partner URL (optional)</label>
            <input
              id="external-url"
              name="externalUrl"
              type="url"
              value={externalForm.externalUrl}
              onChange={updateExternal}
              placeholder="https://www.skyscanner.net/"
            />
          </div>
          <div className="form-group">
            <label htmlFor="external-notes">Notes</label>
            <textarea
              id="external-notes"
              name="notes"
              rows={3}
              value={externalForm.notes}
              onChange={updateExternal}
              placeholder="Flight times, ticket numbers, anything useful on the day."
            />
          </div>
          {serverError && <div className="v-error-inline">{serverError}</div>}
          <div className="modal-actions">
            <button className="btn btn-text" type="button" onClick={() => setExternalOpen(false)}>
              Cancel<span>→</span>
            </button>
            <button className="btn btn-primary" type="submit" disabled={saving}>
              {saving ? 'Recording…' : 'Record Booking'}
              {!saving && <span>→</span>}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
