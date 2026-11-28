import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import AdminResource from '../components/AdminResource';
import { EmptyState, ErrorPanel, Loader, PageHeader, StatusBadge } from '../components/UI';
import { useApi } from '../hooks/useApi';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import api, { getApiError } from '../api/client';
import { capitalize, formatDate, formatPKR, truncate } from '../utils/format';

const TABS = [
  ['overview', 'Overview'],
  ['destinations', 'Destinations'],
  ['resorts', 'Resorts'],
  ['spas', 'Spa services'],
  ['activities', 'Activities'],
  ['places', 'Places'],
  ['guides', 'Guides'],
  ['bookings', 'Bookings'],
  ['users', 'Users'],
  ['reviews', 'Reviews'],
  ['messages', 'Messages'],
];

const yesNo = (value, trueLabel = 'Live', falseLabel = 'Draft') => (
  <span className={`status-badge ${value ? 'status-confirmed' : 'status-neutral'}`}>
    {value ? trueLabel : falseLabel}
  </span>
);

const destinationOptions = (lookups) =>
  (lookups.destinations || []).map((destination) => ({
    value: destination._id,
    label: `${destination.name}, ${destination.country}`,
  }));

const resortOptions = (lookups) =>
  (lookups.resorts || []).map((resort) => ({ value: resort._id, label: resort.name }));

const resourceConfigs = {
  destinations: {
    title: 'Destinations',
    singular: 'Destination',
    endpoint: 'destinations',
    description: 'Editorial destinations, pricing anchors and map coordinates.',
    columns: [
      { key: 'name', label: 'Name' },
      { key: 'country', label: 'Country' },
      { key: 'region', label: 'Region' },
      { key: 'fromPricePKR', label: 'From', render: (row) => formatPKR(row.fromPricePKR) },
      { key: 'published', label: 'Status', render: (row) => yesNo(row.published) },
    ],
    fields: [
      { key: 'name', label: 'Name', required: true },
      { key: 'country', label: 'Country', required: true },
      { key: 'region', label: 'Region' },
      { key: 'tagline', label: 'Tagline', full: true },
      { key: 'description', label: 'Short description', type: 'textarea', rows: 3, required: true, full: true },
      { key: 'longDescription', label: 'Long description', type: 'textarea', rows: 5, full: true },
      { key: 'heroImage', label: 'Hero image path', full: true, help: 'Use a local path such as /images/amalfi-coast.jpg' },
      { key: 'gallery', label: 'Gallery image paths', type: 'list', full: true },
      { key: 'bestSeason', label: 'Best season' },
      { key: 'fromPricePKR', label: 'From price (PKR)', type: 'number', step: '100', required: true },
      { key: 'coordinates.lat', label: 'Latitude', type: 'number', step: '0.0001', required: true },
      { key: 'coordinates.lng', label: 'Longitude', type: 'number', step: '0.0001', required: true },
      { key: 'tags', label: 'Tags', type: 'list' },
      { key: 'featured', label: 'Featured', type: 'checkbox' },
      { key: 'published', label: 'Published', type: 'checkbox', default: true },
    ],
  },
  resorts: {
    title: 'Resorts',
    singular: 'Resort',
    endpoint: 'resorts',
    description: 'Rooms, nightly rates and the places guests will stay.',
    columns: [
      { key: 'name', label: 'Name' },
      { key: 'destination', label: 'Destination', render: (row) => row.destination?.name || '—' },
      { key: 'pricePerNight', label: 'Nightly', render: (row) => formatPKR(row.pricePerNight) },
      { key: 'roomsAvailable', label: 'Rooms' },
      { key: 'published', label: 'Status', render: (row) => yesNo(row.published) },
    ],
    fields: [
      { key: 'name', label: 'Name', required: true },
      {
        key: 'destination',
        label: 'Destination',
        type: 'select',
        options: destinationOptions,
        required: true,
      },
      { key: 'shortDescription', label: 'Short description', full: true },
      { key: 'description', label: 'Description', type: 'textarea', rows: 4, required: true, full: true },
      { key: 'address', label: 'Address', full: true },
      { key: 'coordinates.lat', label: 'Latitude', type: 'number', step: '0.0001', required: true },
      { key: 'coordinates.lng', label: 'Longitude', type: 'number', step: '0.0001', required: true },
      { key: 'images', label: 'Image paths', type: 'list', full: true },
      { key: 'amenities', label: 'Amenities', type: 'list', full: true },
      { key: 'pricePerNight', label: 'Price per night (PKR)', type: 'number', step: '100', required: true },
      { key: 'roomsAvailable', label: 'Rooms available', type: 'number', default: 10 },
      { key: 'maxGuests', label: 'Max guests', type: 'number', default: 2 },
      { key: 'checkInTime', label: 'Check-in time', default: '14:00' },
      { key: 'checkOutTime', label: 'Check-out time', default: '11:00' },
      { key: 'featured', label: 'Featured', type: 'checkbox' },
      { key: 'published', label: 'Published', type: 'checkbox', default: true },
    ],
  },
  spas: {
    title: 'Spa services',
    singular: 'Spa service',
    endpoint: 'spa-services',
    description: 'Treatments, durations, prices and live slot templates.',
    columns: [
      { key: 'name', label: 'Treatment' },
      { key: 'category', label: 'Category' },
      { key: 'destination', label: 'Destination', render: (row) => row.destination?.name || '—' },
      { key: 'price', label: 'Price', render: (row) => formatPKR(row.price) },
      { key: 'isActive', label: 'Status', render: (row) => yesNo(row.isActive, 'Active', 'Inactive') },
    ],
    fields: [
      { key: 'name', label: 'Name', required: true },
      {
        key: 'category',
        label: 'Category',
        type: 'select',
        options: [
          { value: 'Spa', label: 'Spa' },
          { value: 'Wellness', label: 'Wellness' },
        ],
        default: 'Spa',
        required: true,
      },
      { key: 'destination', label: 'Destination', type: 'select', options: destinationOptions },
      { key: 'resort', label: 'Resort', type: 'select', options: resortOptions },
      { key: 'shortDescription', label: 'Short description', full: true },
      { key: 'description', label: 'Description', type: 'textarea', rows: 4, required: true, full: true },
      { key: 'durationMinutes', label: 'Duration (minutes)', type: 'number', step: '5', required: true },
      { key: 'price', label: 'Price (PKR)', type: 'number', step: '100', required: true },
      { key: 'location', label: 'Location', required: true },
      { key: 'image', label: 'Image path' },
      { key: 'gallery', label: 'Gallery image paths', type: 'list', full: true },
      { key: 'benefits', label: 'Benefits', type: 'list', full: true },
      { key: 'includes', label: 'Includes', type: 'list', full: true },
      { key: 'slotTimes', label: 'Slot times', type: 'list', help: '24-hour HH:MM, comma separated', full: true },
      {
        key: 'availableDays',
        label: 'Available days',
        type: 'numberList',
        default: '0, 1, 2, 3, 4, 5, 6',
        help: '0 = Sunday … 6 = Saturday',
      },
      { key: 'capacityPerSlot', label: 'Capacity per slot', type: 'number', default: 1 },
      { key: 'featured', label: 'Featured', type: 'checkbox' },
      { key: 'isActive', label: 'Active', type: 'checkbox', default: true },
    ],
  },
  activities: {
    title: 'Activities',
    singular: 'Activity',
    endpoint: 'activities',
    description: 'Walks, dining and wellness experiences with capacity and slots.',
    columns: [
      { key: 'name', label: 'Activity' },
      { key: 'category', label: 'Category' },
      { key: 'destination', label: 'Destination', render: (row) => row.destination?.name || '—' },
      { key: 'price', label: 'Price', render: (row) => formatPKR(row.price) },
      { key: 'isActive', label: 'Status', render: (row) => yesNo(row.isActive, 'Active', 'Inactive') },
    ],
    fields: [
      { key: 'name', label: 'Name', required: true },
      {
        key: 'category',
        label: 'Category',
        type: 'select',
        options: ['Activity', 'Wellness', 'Dining', 'Outdoor'].map((value) => ({
          value,
          label: value,
        })),
        default: 'Activity',
        required: true,
      },
      { key: 'destination', label: 'Destination', type: 'select', options: destinationOptions },
      { key: 'resort', label: 'Resort', type: 'select', options: resortOptions },
      { key: 'shortDescription', label: 'Short description', full: true },
      { key: 'description', label: 'Description', type: 'textarea', rows: 4, required: true, full: true },
      { key: 'durationMinutes', label: 'Duration (minutes)', type: 'number', step: '5', required: true },
      { key: 'price', label: 'Price (PKR)', type: 'number', step: '100', required: true },
      { key: 'location', label: 'Location', required: true },
      {
        key: 'difficulty',
        label: 'Difficulty',
        type: 'select',
        options: ['Easy', 'Moderate', 'Challenging', 'Not applicable'].map((value) => ({
          value,
          label: value,
        })),
        default: 'Easy',
      },
      { key: 'image', label: 'Image path' },
      { key: 'gallery', label: 'Gallery image paths', type: 'list', full: true },
      { key: 'includes', label: 'Includes', type: 'list', full: true },
      { key: 'coordinates.lat', label: 'Latitude', type: 'number', step: '0.0001' },
      { key: 'coordinates.lng', label: 'Longitude', type: 'number', step: '0.0001' },
      { key: 'slotTimes', label: 'Slot times', type: 'list', help: '24-hour HH:MM, comma separated', full: true },
      { key: 'availableDays', label: 'Available days', type: 'numberList', default: '0, 1, 2, 3, 4, 5, 6' },
      { key: 'capacityPerSlot', label: 'Capacity per slot', type: 'number', default: 8 },
      { key: 'featured', label: 'Featured', type: 'checkbox' },
      { key: 'isActive', label: 'Active', type: 'checkbox', default: true },
    ],
  },
  places: {
    title: 'Places',
    singular: 'Place',
    endpoint: 'places',
    description: 'Restaurants, cafés, walks and attractions shown in Explore Nearby.',
    columns: [
      { key: 'name', label: 'Place' },
      { key: 'category', label: 'Category' },
      { key: 'destination', label: 'Destination', render: (row) => row.destination?.name || '—' },
      { key: 'averageCost', label: 'Cost', render: (row) => (row.averageCost !== null && row.averageCost !== undefined ? formatPKR(row.averageCost) : '—') },
      { key: 'isDemo', label: 'Data', render: (row) => (row.isDemo ? yesNo(true, 'Demo', 'Live') : yesNo(false, 'Demo', 'Live')) },
    ],
    fields: [
      { key: 'name', label: 'Name', required: true },
      {
        key: 'category',
        label: 'Category',
        type: 'select',
        options: ['restaurant', 'cafe', 'attraction', 'park', 'hiking', 'amusement', 'other'].map((value) => ({
          value,
          label: capitalize(value),
        })),
        default: 'restaurant',
        required: true,
      },
      { key: 'destination', label: 'Destination', type: 'select', options: destinationOptions },
      { key: 'coordinates.lat', label: 'Latitude', type: 'number', step: '0.0001', required: true },
      { key: 'coordinates.lng', label: 'Longitude', type: 'number', step: '0.0001', required: true },
      { key: 'address', label: 'Address', full: true },
      { key: 'website', label: 'Website', full: true },
      { key: 'phone', label: 'Phone' },
      { key: 'cuisine', label: 'Cuisine tags', type: 'list' },
      { key: 'dietary', label: 'Dietary tags', type: 'list' },
      { key: 'averageCost', label: 'Average cost (PKR)', type: 'number', step: '100' },
      { key: 'ratingValue', label: 'Rating (0–5)', type: 'number', step: '0.1' },
      { key: 'ratingCount', label: 'Rating count', type: 'number' },
      { key: 'openingHours', label: 'Opening hours text', full: true },
      { key: 'image', label: 'Image path' },
      {
        key: 'source',
        label: 'Data source',
        type: 'select',
        options: [
          { value: 'demo', label: 'Demonstration record' },
          { value: 'openstreetmap', label: 'OpenStreetMap' },
        ],
        default: 'demo',
      },
      { key: 'isDemo', label: 'Demonstration data', type: 'checkbox', default: true },
      { key: 'description', label: 'Description', type: 'textarea', rows: 3, full: true },
    ],
  },
  guides: {
    title: 'Guides',
    singular: 'Guide',
    endpoint: 'guides',
    description: 'Journal entries, packing lists and destination notes.',
    columns: [
      { key: 'title', label: 'Title', length: 56 },
      { key: 'destination', label: 'Destination', render: (row) => row.destination?.name || '—' },
      { key: 'readMinutes', label: 'Read' },
      { key: 'published', label: 'Status', render: (row) => yesNo(row.published) },
    ],
    fields: [
      { key: 'title', label: 'Title', required: true, full: true },
      { key: 'excerpt', label: 'Excerpt', type: 'textarea', rows: 2, required: true, full: true },
      { key: 'content', label: 'Content', type: 'textarea', rows: 8, required: true, full: true },
      { key: 'coverImage', label: 'Cover image path', full: true },
      { key: 'destination', label: 'Destination', type: 'select', options: destinationOptions },
      { key: 'author', label: 'Author', default: 'Voyager Journal' },
      { key: 'tags', label: 'Tags', type: 'list', full: true },
      { key: 'readMinutes', label: 'Read minutes', type: 'number', default: 5 },
      { key: 'publishedAt', label: 'Published date', type: 'date' },
      { key: 'published', label: 'Published', type: 'checkbox', default: true },
    ],
  },
};

function Overview({ onTab }) {
  const { data: stats, loading, error, refetch } = useApi('/admin/stats');

  if (loading || (!stats && !error)) return <Loader label="Counting the journal…" />;
  if (error) return <ErrorPanel message={error.message} onRetry={refetch} />;

  const counts = stats.counts || {};
  const statusRows = stats.bookingStatus || [];
  const maxStatus = Math.max(1, ...statusRows.map((row) => row.count));

  return (
    <div className="admin-overview">
      <div className="admin-section-head">
        <div>
          <span className="kicker">Dashboard</span>
          <h2>At a glance</h2>
          <p className="muted">Live counts from MongoDB, refreshed when this page loads.</p>
        </div>
        <button className="btn btn-outline btn-small" type="button" onClick={refetch}>
          Refresh
        </button>
      </div>

      <div className="stat-strip admin-stat-strip">
        {[
          ['Destinations', counts.destinations, 'destinations'],
          ['Resorts', counts.resorts, 'resorts'],
          ['Spa services', counts.spas, 'spas'],
          ['Activities', counts.activities, 'activities'],
          ['Places', counts.places, 'places'],
          ['Guides', counts.guides, 'guides'],
          ['Users', counts.users, 'users'],
          ['Trips', counts.trips, 'bookings'],
          ['Bookings', counts.bookings, 'bookings'],
          ['Reviews', counts.reviews, 'reviews'],
          ['New messages', counts.messages, 'messages'],
        ].map(([label, value, tab]) => (
          <button className="stat-cell admin-stat-cell" key={label} type="button" onClick={() => onTab(tab)}>
            <strong>{value ?? 0}</strong>
            <span>{label}</span>
          </button>
        ))}
        <div className="stat-cell admin-stat-cell revenue-cell">
          <strong>{formatPKR(stats.confirmedRevenue)}</strong>
          <span>Confirmed revenue</span>
        </div>
      </div>

      <div className="admin-overview-grid">
        <section className="admin-panel">
          <div className="admin-panel-head">
            <h3>Booking status</h3>
            <Link to="/admin" onClick={() => onTab('bookings')} className="muted small">
              Manage
            </Link>
          </div>
          {statusRows.length ? (
            <div className="booking-status-bars">
              {statusRows.map((row) => (
                <div className="booking-status-row" key={row._id || 'unknown'}>
                  <span>{capitalize(row._id || 'unknown')}</span>
                  <div className="booking-status-track">
                    <div
                      className={`booking-status-fill status-${row._id || 'neutral'}`}
                      style={{ width: `${(row.count / maxStatus) * 100}%` }}
                    />
                  </div>
                  <strong>{row.count}</strong>
                </div>
              ))}
            </div>
          ) : (
            <p className="muted">No bookings yet.</p>
          )}
        </section>

        <section className="admin-panel">
          <div className="admin-panel-head">
            <h3>Recent bookings</h3>
            <button className="btn btn-text" type="button" onClick={() => onTab('bookings')}>
              View all<span>→</span>
            </button>
          </div>
          {stats.recentBookings?.length ? (
            <div className="admin-mini-list">
              {stats.recentBookings.map((booking) => (
                <div className="admin-mini-row" key={booking._id}>
                  <div>
                    <strong>{booking.serviceName}</strong>
                    <span className="muted small">
                      {booking.user?.name || 'Traveller'} · {formatDate(booking.date)}
                    </span>
                  </div>
                  <div className="admin-mini-right">
                    <span>{formatPKR(booking.totalCost)}</span>
                    <StatusBadge status={booking.status} />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="muted">No bookings yet.</p>
          )}
        </section>

        <section className="admin-panel">
          <div className="admin-panel-head">
            <h3>Recent travellers</h3>
            <button className="btn btn-text" type="button" onClick={() => onTab('users')}>
              Users<span>→</span>
            </button>
          </div>
          {stats.recentTrips?.length ? (
            <div className="admin-mini-list">
              {stats.recentTrips.map((trip) => (
                <div className="admin-mini-row" key={trip._id}>
                  <div>
                    <strong>{trip.title}</strong>
                    <span className="muted small">
                      {trip.user?.name || 'Traveller'} · {trip.destination?.name || 'Trip'}
                    </span>
                  </div>
                  <span className="muted small">{formatDate(trip.startDate)}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="muted">No trips yet.</p>
          )}
        </section>

        <section className="admin-panel">
          <div className="admin-panel-head">
            <h3>Latest reviews</h3>
            <button className="btn btn-text" type="button" onClick={() => onTab('reviews')}>
              Moderate<span>→</span>
            </button>
          </div>
          {stats.recentReviews?.length ? (
            <div className="admin-mini-list">
              {stats.recentReviews.map((review) => (
                <div className="admin-mini-row" key={review._id}>
                  <div>
                    <strong>{review.title || truncate(review.body, 42)}</strong>
                    <span className="muted small">
                      {review.user?.name || 'Traveller'} · {review.targetType} · {review.rating}/5
                    </span>
                  </div>
                  <span className="muted small">{formatDate(review.createdAt)}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="muted">No reviews yet.</p>
          )}
        </section>
      </div>
    </div>
  );
}

function BookingsManager() {
  const { data: bookings, loading, error, refetch } = useApi('/admin/bookings?limit=100');
  const { showToast } = useToast();
  const [busy, setBusy] = useState(null);

  const updateStatus = async (booking, status) => {
    setBusy(booking._id);
    try {
      await api.patch(`/admin/bookings/${booking._id}/status`, {
        status,
        note: 'Updated from the Voyager admin dashboard.',
      });
      await refetch();
      showToast(`Booking marked ${status}.`);
    } catch (err) {
      showToast(getApiError(err).message, 'error');
    } finally {
      setBusy(null);
    }
  };

  if (loading) return <Loader label="Loading bookings…" />;
  if (error) return <ErrorPanel message={error.message} onRetry={refetch} />;

  return (
    <div>
      <div className="admin-section-head">
        <div>
          <span className="kicker">Manage</span>
          <h2>Bookings</h2>
          <p className="muted">Confirm, complete or cancel real requests. Changes notify the traveller.</p>
        </div>
      </div>
      {bookings?.length ? (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Service</th>
                <th>Traveller</th>
                <th>Date</th>
                <th>Type</th>
                <th>Total</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {bookings.map((booking) => (
                <tr key={booking._id}>
                  <td>
                    <strong>{booking.serviceName}</strong>
                    <div className="muted small">{booking.referenceNumber || 'No reference'}</div>
                  </td>
                  <td>
                    {booking.user?.name || 'Traveller'}
                    <div className="muted small">{booking.user?.email}</div>
                  </td>
                  <td>
                    {formatDate(booking.date)}
                    {booking.trip ? <div className="muted small">{booking.trip.title}</div> : null}
                  </td>
                  <td>{capitalize(booking.type)}</td>
                  <td>{formatPKR(booking.totalCost)}</td>
                  <td>
                    <select
                      className="admin-inline-select"
                      value={booking.status}
                      disabled={busy === booking._id}
                      onChange={(event) => updateStatus(booking, event.target.value)}
                    >
                      {['pending', 'confirmed', 'completed', 'cancelled'].map((status) => (
                        <option key={status} value={status}>
                          {capitalize(status)}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState title="No bookings yet">
          <p>Requests made through Voyager will appear here.</p>
        </EmptyState>
      )}
    </div>
  );
}

function UsersManager() {
  const { data: users, loading, error, refetch } = useApi('/admin/users?limit=100');
  const { showToast } = useToast();
  const { user: currentUser } = useAuth();
  const [busy, setBusy] = useState(null);

  const updateUser = async (user, payload, message) => {
    setBusy(user._id);
    try {
      await api.patch(`/admin/users/${user._id}`, payload);
      await refetch();
      showToast(message);
    } catch (err) {
      showToast(getApiError(err).message, 'error');
    } finally {
      setBusy(null);
    }
  };

  const deactivate = async (user) => {
    if (!window.confirm(`Deactivate ${user.name}? They will no longer be able to log in.`)) return;
    setBusy(user._id);
    try {
      await api.delete(`/admin/users/${user._id}`);
      await refetch();
      showToast('User deactivated.');
    } catch (err) {
      showToast(getApiError(err).message, 'error');
    } finally {
      setBusy(null);
    }
  };

  if (loading) return <Loader label="Loading users…" />;
  if (error) return <ErrorPanel message={error.message} onRetry={refetch} />;

  return (
    <div>
      <div className="admin-section-head">
        <div>
          <span className="kicker">Manage</span>
          <h2>Users</h2>
          <p className="muted">Roles are enforced by the API. You cannot remove your own admin role.</p>
        </div>
      </div>
      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Traveller</th>
              <th>Role</th>
              <th>Status</th>
              <th>Trips</th>
              <th>Bookings</th>
              <th>Joined</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {(users || []).map((user) => (
              <tr key={user._id}>
                <td>
                  <strong>{user.name}</strong>
                  <div className="muted small">{user.email}</div>
                </td>
                <td>
                  <select
                    className="admin-inline-select"
                    value={user.role}
                    disabled={busy === user._id || user._id === currentUser?._id}
                    onChange={(event) =>
                      updateUser(user, { role: event.target.value }, 'User role updated.')
                    }
                  >
                    <option value="user">User</option>
                    <option value="admin">Admin</option>
                  </select>
                </td>
                <td>{user.isActive ? yesNo(true, 'Active', 'Inactive') : yesNo(false, 'Active', 'Inactive')}</td>
                <td>{user.tripCount}</td>
                <td>{user.bookingCount}</td>
                <td>{formatDate(user.createdAt)}</td>
                <td>
                  {user.isActive ? (
                    <button
                      className="btn btn-text danger-text"
                      type="button"
                      onClick={() => deactivate(user)}
                      disabled={busy === user._id || user._id === currentUser?._id}
                    >
                      Deactivate
                    </button>
                  ) : (
                    <button
                      className="btn btn-text"
                      type="button"
                      onClick={() => updateUser(user, { isActive: true }, 'User reactivated.')}
                      disabled={busy === user._id}
                    >
                      Reactivate
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function ReviewsManager() {
  const { data: reviews, loading, error, refetch } = useApi('/admin/reviews?limit=100');
  const { showToast } = useToast();

  const remove = async (review) => {
    if (!window.confirm('Delete this review? Rating averages will be recalculated.')) return;
    try {
      await api.delete(`/admin/reviews/${review._id}`);
      await refetch();
      showToast('Review deleted and ratings recalculated.');
    } catch (err) {
      showToast(getApiError(err).message, 'error');
    }
  };

  if (loading) return <Loader label="Loading reviews…" />;
  if (error) return <ErrorPanel message={error.message} onRetry={refetch} />;

  return (
    <div>
      <div className="admin-section-head">
        <div>
          <span className="kicker">Moderate</span>
          <h2>Reviews</h2>
          <p className="muted">Delete inappropriate notes. Target ratings update immediately.</p>
        </div>
      </div>
      {reviews?.length ? (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Traveller</th>
                <th>Target</th>
                <th>Rating</th>
                <th>Review</th>
                <th>Date</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {reviews.map((review) => (
                <tr key={review._id}>
                  <td>{review.user?.name || 'Traveller'}</td>
                  <td>{review.targetType}</td>
                  <td>{review.rating} / 5</td>
                  <td>
                    <strong>{review.title || 'Untitled'}</strong>
                    <div className="muted small">{truncate(review.body, 90)}</div>
                  </td>
                  <td>{formatDate(review.createdAt)}</td>
                  <td>
                    <button className="btn btn-text danger-text" type="button" onClick={() => remove(review)}>
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState title="No reviews yet">
          <p>Traveller notes will appear here for moderation.</p>
        </EmptyState>
      )}
    </div>
  );
}

function MessagesManager() {
  const { data: messages, loading, error, refetch } = useApi('/admin/contact-messages?limit=100');
  const { showToast } = useToast();
  const [busy, setBusy] = useState(null);

  const updateStatus = async (message, status) => {
    setBusy(message._id);
    try {
      await api.patch(`/admin/contact-messages/${message._id}`, { status });
      await refetch();
      showToast('Message status updated.');
    } catch (err) {
      showToast(getApiError(err).message, 'error');
    } finally {
      setBusy(null);
    }
  };

  const remove = async (message) => {
    if (!window.confirm('Delete this message?')) return;
    try {
      await api.delete(`/admin/contact-messages/${message._id}`);
      await refetch();
      showToast('Message deleted.');
    } catch (err) {
      showToast(getApiError(err).message, 'error');
    }
  };

  if (loading) return <Loader label="Loading messages…" />;
  if (error) return <ErrorPanel message={error.message} onRetry={refetch} />;

  return (
    <div>
      <div className="admin-section-head">
        <div>
          <span className="kicker">Inbox</span>
          <h2>Contact messages</h2>
          <p className="muted">Real messages submitted from the Contact page.</p>
        </div>
      </div>
      {messages?.length ? (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>From</th>
                <th>Subject & message</th>
                <th>Received</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {messages.map((message) => (
                <tr key={message._id}>
                  <td>
                    <strong>{message.name}</strong>
                    <div className="muted small">{message.email}</div>
                    <div className="muted small">{message.phone}</div>
                  </td>
                  <td>
                    <strong>{message.subject}</strong>
                    <div className="muted small">{truncate(message.message, 120)}</div>
                  </td>
                  <td>{formatDate(message.createdAt)}</td>
                  <td>
                    <select
                      className="admin-inline-select"
                      value={message.status}
                      disabled={busy === message._id}
                      onChange={(event) => updateStatus(message, event.target.value)}
                    >
                      {['new', 'read', 'replied', 'archived'].map((status) => (
                        <option key={status} value={status}>
                          {capitalize(status)}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td>
                    <button className="btn btn-text danger-text" type="button" onClick={() => remove(message)}>
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState title="No messages yet">
          <p>Contact form submissions will appear here.</p>
        </EmptyState>
      )}
    </div>
  );
}

export default function Admin() {
  const [tab, setTab] = useState('overview');
  const [lookupVersion, setLookupVersion] = useState(0);
  const { data: destinations } = useApi('/admin/destinations?limit=200', [lookupVersion]);
  const { data: resorts } = useApi('/admin/resorts?limit=200', [lookupVersion]);
  const lookups = useMemo(() => ({ destinations: destinations || [], resorts: resorts || [] }), [destinations, resorts]);
  const config = resourceConfigs[tab];
  const refreshLookups = () => setLookupVersion((current) => current + 1);

  return (
    <div className="admin-page page-shell">
      <div className="container">
        <PageHeader kicker="Administrator" title="Voyager dashboard">
          Operate the catalogue, confirm bookings, moderate reviews and read the real messages coming in
          from travellers.
        </PageHeader>

        <div className="admin-layout">
          <aside className="admin-nav">
            {TABS.map(([value, label]) => (
              <button
                key={value}
                type="button"
                className={`admin-nav-item ${tab === value ? 'active' : ''}`}
                onClick={() => setTab(value)}
              >
                {label}
              </button>
            ))}
            <Link to="/" className="admin-nav-back">
              ← Back to the site
            </Link>
          </aside>

          <section className="admin-content">
            {tab === 'overview' && <Overview onTab={setTab} />}
            {tab === 'bookings' && <BookingsManager />}
            {tab === 'users' && <UsersManager />}
            {tab === 'reviews' && <ReviewsManager />}
            {tab === 'messages' && <MessagesManager />}
            {config && (
              <AdminResource
                key={tab}
                title={config.title}
                singular={config.singular}
                description={config.description}
                endpoint={config.endpoint}
                columns={config.columns}
                fields={config.fields}
                lookups={lookups}
                onChanged={refreshLookups}
              />
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
