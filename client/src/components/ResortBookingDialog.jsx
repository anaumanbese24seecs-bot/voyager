import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { getApiError } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatDate, formatPKR, isoDate } from '../utils/format';
import { FieldError } from './UI';

const addDays = (days) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return isoDate(date);
};

export default function ResortBookingDialog({ resort, open, onClose }) {
  const { isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const [checkIn, setCheckIn] = useState(addDays(7));
  const [checkOut, setCheckOut] = useState(addDays(9));
  const [guests, setGuests] = useState(1);
  const [rooms, setRooms] = useState(1);
  const [notes, setNotes] = useState('');
  const [tripId, setTripId] = useState('');
  const [trips, setTrips] = useState([]);
  const [availability, setAvailability] = useState(null);
  const [loadingAvailability, setLoadingAvailability] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [confirmed, setConfirmed] = useState(null);

  useEffect(() => {
    if (!open) return;
    setConfirmed(null);
    setError('');
    setAvailability(null);
  }, [open]);

  useEffect(() => {
    if (!open || !resort) return;
    if (!checkIn || !checkOut || checkOut <= checkIn) return;
    let cancelled = false;
    setLoadingAvailability(true);
    api
      .get(`/resorts/${resort._id}/availability`, { params: { checkIn, checkOut } })
      .then(({ data }) => {
        if (!cancelled) setAvailability(data.data);
      })
      .catch((err) => {
        if (!cancelled) setError(getApiError(err).message);
      })
      .finally(() => {
        if (!cancelled) setLoadingAvailability(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, resort, checkIn, checkOut]);

  if (!open || !resort) return null;

  const loadTrips = async () => {
    if (trips.length || !isAuthenticated) return;
    try {
      const { data } = await api.get('/trips');
      setTrips(data.data || []);
      if (data.data?.[0]) setTripId(data.data[0]._id);
    } catch {
      // optional attachment
    }
  };

  const nights = Math.max(1, Math.round((new Date(checkOut) - new Date(checkIn)) / 86400000));
  const total = nights * resort.pricePerNight * rooms;
  const maxRooms = availability?.roomsLeft ?? resort.roomsAvailable ?? 1;

  const submit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setError('');
    setFieldErrors({});
    try {
      if (!isAuthenticated) {
        setError('Please log in to request a room.');
        return;
      }
      if (checkOut <= checkIn) {
        setError('Check-out must be after check-in.');
        return;
      }
      const { data } = await api.post('/bookings', {
        type: 'resort',
        serviceId: resort._id,
        date: checkIn,
        endDate: checkOut,
        guests: Number(guests),
        rooms: Number(rooms),
        notes,
        tripId: tripId || undefined,
      });
      setConfirmed(data.data.booking);
      showToast('Room request submitted. The resort will confirm availability.');
      setTrips([]);
    } catch (err) {
      const parsed = getApiError(err);
      setError(parsed.message);
      setFieldErrors(parsed.fieldErrors);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose?.()}>
      <div className="modal-panel modal-md" role="dialog" aria-modal="true" aria-label={`Book ${resort.name}`}>
        <div className="modal-head">
          <div>
            <span className="kicker">Request a stay</span>
            <h3>{resort.name}</h3>
          </div>
          <button className="modal-close" onClick={onClose} aria-label="Close booking dialog" type="button">
            ×
          </button>
        </div>
        <div className="modal-body">
          {confirmed ? (
            <div className="booking-confirmed">
              <span className="v-empty-mark">✦</span>
              <h3>Room request received</h3>
              <p>
                {confirmed.serviceName} · {formatDate(confirmed.date)} → {formatDate(confirmed.endDate)} ·{' '}
                {formatPKR(confirmed.totalCost)}
              </p>
              <p className="muted">
                Reference <strong>{confirmed.referenceNumber}</strong>. The resort will confirm your room.
                You can cancel eligible bookings from <Link to="/bookings">Bookings</Link>.
              </p>
              <div className="modal-actions">
                <Link to="/bookings" className="btn btn-outline btn-small">
                  View bookings
                </Link>
                <button className="btn btn-primary btn-small" type="button" onClick={onClose}>
                  Close
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={submit} onFocus={loadTrips} className="stack-form">
              {!isAuthenticated && (
                <div className="v-notice v-notice-warning">
                  <strong>An account is needed to book.</strong>
                  <div>
                    <Link to="/login">Log in</Link> or <Link to="/register">create one</Link> first.
                  </div>
                </div>
              )}
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="resort-checkin">Check-in</label>
                  <input
                    id="resort-checkin"
                    type="date"
                    min={isoDate()}
                    value={checkIn}
                    onChange={(event) => setCheckIn(event.target.value)}
                    required
                  />
                  <FieldError>{fieldErrors.date}</FieldError>
                </div>
                <div className="form-group">
                  <label htmlFor="resort-checkout">Check-out</label>
                  <input
                    id="resort-checkout"
                    type="date"
                    min={checkIn}
                    value={checkOut}
                    onChange={(event) => setCheckOut(event.target.value)}
                    required
                  />
                  <FieldError>{fieldErrors.endDate}</FieldError>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="resort-guests">Guests</label>
                  <select id="resort-guests" value={guests} onChange={(event) => setGuests(event.target.value)}>
                    {[1, 2, 3, 4].map((n) => (
                      <option key={n} value={n}>
                        {n} {n === 1 ? 'guest' : 'guests'}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label htmlFor="resort-rooms">Rooms</label>
                  <select id="resort-rooms" value={rooms} onChange={(event) => setRooms(event.target.value)}>
                    {Array.from({ length: Math.max(1, Math.min(5, maxRooms)) }).map((_, index) => (
                      <option key={index + 1} value={index + 1}>
                        {index + 1} {index === 0 ? 'room' : 'rooms'}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="stay-quote">
                <div>
                  <span>{nights} nights</span>
                  <span>
                    {formatPKR(resort.pricePerNight)} × {rooms} room{rooms > 1 ? 's' : ''}
                  </span>
                </div>
                <strong>{formatPKR(total)}</strong>
                <span className={`status-badge ${availability?.available ? 'status-confirmed' : 'status-pending'}`}>
                  {loadingAvailability
                    ? 'Checking rooms…'
                    : availability
                      ? availability.available
                        ? `${availability.roomsLeft} rooms left`
                        : 'No rooms for those dates'
                      : 'Availability unknown'}
                </span>
              </div>
              {isAuthenticated && trips.length > 0 && (
                <div className="form-group">
                  <label htmlFor="resort-trip">Add to trip (optional)</label>
                  <select id="resort-trip" value={tripId} onChange={(event) => setTripId(event.target.value)}>
                    <option value="">Do not attach to a trip</option>
                    {trips.map((trip) => (
                      <option value={trip._id} key={trip._id}>
                        {trip.title}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <div className="form-group">
                <label htmlFor="resort-notes">Notes</label>
                <textarea
                  id="resort-notes"
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                  rows={3}
                  placeholder="Arrival time, dietary needs or a room preference."
                />
              </div>
              {error && <div className="v-error-inline">{error}</div>}
              <button className="btn btn-submit" type="submit" disabled={submitting || availability?.available === false}>
                {submitting ? 'Sending request…' : 'Request Room'}
                {!submitting && <span>→</span>}
              </button>
              <p className="muted small">No payment is taken online. Room availability is checked again by the server.</p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
