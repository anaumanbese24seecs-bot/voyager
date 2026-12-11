import { Link, Navigate } from 'react-router-dom';
import { EmptyState, ErrorPanel, Loader } from '../components/UI';
import { useApi } from '../hooks/useApi';

export default function Itinerary() {
  const { data: trips, loading, error, refetch } = useApi('/trips');

  if (loading) {
    return (
      <div className="container page-shell">
        <Loader label="Finding your travel journal…" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="container page-shell">
        <ErrorPanel message={error.message} onRetry={refetch} />
      </div>
    );
  }

  if (!trips?.length) {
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
          <EmptyState title="No trip in the journal yet" actionLabel="Create your first trip" actionTo="/my-voyages/new">
            <p>
              Choose a destination and dates, set a budget and begin adding the spa rituals, walks and
              tables you want to remember.
            </p>
          </EmptyState>
        </div>
      </div>
    );
  }

  const preferred =
    trips.find((trip) => trip.status === 'active') ||
    trips.find((trip) => trip.status === 'upcoming') ||
    trips[0];

  return <Navigate to={`/my-voyages/trips/${preferred._id}`} replace />;
}
