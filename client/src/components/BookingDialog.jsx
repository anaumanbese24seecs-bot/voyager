import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useDialogScroll } from '../hooks/useDialogScroll';
import api, { getApiError } from '../api/client';
import { formatDate, formatPKR, to12Hour } from '../utils/format';
import { FieldError } from './UI';

export default function BookingDialog({ service, serviceType, open, onClose }) {
  const { isAuthenticated, user } = useAuth();
  const { showToast } = useToast();
  const [date, setDate] = useState('');
  const [slot, setSlot] = useState('');
  const [guests, setGuests] = useState(1);
  const [notes, setNotes] = useState('');
  const [tripId, setTripId] = useState('');
  const [trips, setTrips] = useState([]);
  const [availability, setAvailability] = useState(null);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [confirmed, setConfirmed] = useState(null);
  const bodyRef = useDialogScroll(Boolean(open && service));

  if (!open || !service) return null;

  const availabilityUrl =
    serviceType === 'activity'
      ? `/activities/${service._id}/availability`
      : `/spa-services/${service._id}/availability`;

  const loadTrips = async () => {
    if (trips.length || !isAuthenticated) return;
    try {
      const { data } = await api.get('/trips');
      setTrips(data.data || []);
      if (data.data?.[0]) setTripId(data.data[0]._id);
    } catch {
      // The user can still book without attaching to a trip.
    }
  };

  const loadAvailability = async (nextDate) => {
    setDate(nextDate);
    setSlot('');
    setAvailability(null);
    if (!nextDate) return;
    setLoadingSlots(true);
    setError('');
    try {
      const { data } = await api.get(availabilityUrl, { params: { date: nextDate } });
      setAvailability(data.data);
    } catch (err) {
      setError(getApiError(err).message);
    } finally {
      setLoadingSlots(false);
    }
  };

  const submit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setError('');
    setFieldErrors({});
    try {
      if (!isAuthenticated) {
        setError('Please log in to request a booking.');
        return;
      }
      if (!date || !slot) {
        setError('Choose a date and an available time slot.');
        return;
      }
      const { data } = await api.post('/bookings', {
        type: serviceType === 'activity' ? 'activity' : 'spa',
        serviceId: service._id,
        date,
        startTime: slot,
        guests: Number(guests),
        notes,
        tripId: tripId || undefined,
      });
      setConfirmed(data.data.booking);
      showToast('Booking request submitted. You can follow its status in Bookings.');
      setTrips([]);
    } catch (err) {
      const parsed = getApiError(err);
      setError(parsed.message);
      setFieldErrors(parsed.fieldErrors);
    } finally {
      setSubmitting(false);
    }
  };

  const reset = () => {
    setConfirmed(null);
    setDate('');
    setSlot('');
    setNotes('');
    setGuests(1);
    setAvailability(null);
    setError('');
    setFieldErrors({});
    onClose?.();
  };

  return (
    <div
      className="modal-backdrop"
      data-lenis-prevent
      onMouseDown={(event) => event.target === event.currentTarget && reset()}
    >
      <div className="modal-panel modal-md" role="dialog" aria-modal="true" aria-label={`Book ${service.name}`}>
        <div className="modal-head">
          <div>
            <span className="kicker">Request a booking</span>
            <h3>{service.name}</h3>
          </div>
          <button className="modal-close" onClick={reset} aria-label="Close booking dialog" type="button">
            ×
          </button>
        </div>
        <div className="modal-body" ref={bodyRef} tabIndex={-1}>
          {confirmed ? (
            <div className="booking-confirmed">
              <span className="v-empty-mark">✦</span>
              <h3>Request received</h3>
              <p>
                {confirmed.serviceName} on {formatDate(confirmed.date)} at{' '}
                {to12Hour(confirmed.startTime)} · {formatPKR(confirmed.totalCost)}
              </p>
              <p className="muted">
                Reference <strong>{confirmed.referenceNumber}</strong>. The resort team will confirm your
                slot. You can cancel eligible bookings from <Link to="/bookings">Bookings</Link>.
              </p>
              <div className="modal-actions">
                <Link to="/bookings" className="btn btn-outline btn-small" onClick={reset}>
                  View bookings
                </Link>
                <button className="btn btn-primary btn-small" onClick={reset} type="button">
                  Close
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={submit} onFocus={loadTrips} className="stack-form">
              <div className="booking-summary-line">
                <span>{service.duration}</span>
                <span>·</span>
                <span>{service.location}</span>
                <strong>{formatPKR(service.price)}</strong>
              </div>
              {!isAuthenticated && (
                <div className="v-notice v-notice-warning">
                  <strong>An account is needed to book.</strong>
                  <div>
                    <Link to="/login">Log in</Link> or <Link to="/register">create one</Link> — your booking
                    will be attached to your travel journal.
                  </div>
                </div>
              )}
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="book-date">Date</label>
                  <input
                    id="book-date"
                    type="date"
                    value={date}
                    min={new Date().toISOString().slice(0, 10)}
                    onChange={(event) => loadAvailability(event.target.value)}
                    required
                  />
                  <FieldError>{fieldErrors.date}</FieldError>
                </div>
                <div className="form-group">
                  <label htmlFor="book-guests">Guests</label>
                  <select id="book-guests" value={guests} onChange={(event) => setGuests(event.target.value)}>
                    {[1, 2, 3, 4].map((n) => (
                      <option key={n} value={n}>
                        {n} {n === 1 ? 'guest' : 'guests'}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label>Available slots</label>
                {loadingSlots ? (
                  <p className="muted">Checking the resort diary…</p>
                ) : availability ? (
                  availability.slots?.length ? (
                    <div className="slot-grid">
                      {availability.slots.map((slotOption) => (
                        <button
                          key={slotOption.time}
                          type="button"
                          className={`slot-chip ${slot === slotOption.time ? 'active' : ''}`}
                          disabled={!slotOption.available}
                          onClick={() => setSlot(slotOption.time)}
                        >
                          {to12Hour(slotOption.time)}
                          <small>
                            {slotOption.available
                              ? `${slotOption.remaining} left`
                              : availability.blackout
                                ? 'Closed'
                                : 'Full'}
                          </small>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <p className="muted">No slots are published for this experience yet.</p>
                  )
                ) : (
                  <p className="muted">Choose a date to see live availability.</p>
                )}
                <FieldError>{fieldErrors.startTime}</FieldError>
              </div>
              {isAuthenticated && trips.length > 0 && (
                <div className="form-group">
                  <label htmlFor="book-trip">Add to trip (optional)</label>
                  <select id="book-trip" value={tripId} onChange={(event) => setTripId(event.target.value)}>
                    <option value="">Do not attach to a trip</option>
                    {trips.map((trip) => (
                      <option key={trip._id} value={trip._id}>
                        {trip.title}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <div className="form-group">
                <label htmlFor="book-notes">Notes for the resort</label>
                <textarea
                  id="book-notes"
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                  placeholder="Dietary needs, mobility requests or anything else we should know."
                  rows={3}
                />
              </div>
              {error && <div className="v-error-inline">{error}</div>}
              <button className="btn btn-submit" type="submit" disabled={submitting}>
                {submitting ? 'Sending request…' : 'Request Booking'}
                {!submitting && <span>→</span>}
              </button>
              <p className="muted small">
                No payment is taken online. Availability is checked again on the server before saving.
              </p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
