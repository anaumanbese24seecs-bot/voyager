import { useCallback, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import api, { getApiError } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { isoDate } from '../utils/format';

const chooseTrip = (trips) =>
  trips.find((trip) => ['upcoming', 'active'].includes(trip.status)) ||
  trips.find((trip) => trip.status === 'planning') ||
  trips[0];

const dateForTrip = (trip) => {
  const today = isoDate();
  const start = isoDate(trip.startDate);
  const end = isoDate(trip.endDate);
  if (today > end) return end;
  if (today < start) return start;
  return today;
};

export default function useAddToTrip() {
  const { isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [addingId, setAddingId] = useState(null);

  const ensureTrip = useCallback(async () => {
    if (!isAuthenticated) {
      showToast('Please log in to add this to your itinerary.', 'info');
      navigate('/login', { state: { from: location.pathname } });
      return null;
    }
    const { data } = await api.get('/trips');
    const trips = data.data || [];
    const trip = chooseTrip(trips);
    if (!trip) {
      showToast('Create a trip first, then add experiences to it.', 'info');
      navigate('/my-voyages/new');
      return null;
    }
    return trip;
  }, [isAuthenticated, navigate, location.pathname, showToast]);

  const addService = useCallback(
    async (service) => {
      setAddingId(service._id);
      try {
        const trip = await ensureTrip();
        if (!trip) return false;
        await api.post(`/trips/${trip._id}/items`, {
          date: dateForTrip(trip),
          startTime: service.slotTimes?.[0] || '09:00',
          title: service.name,
          type: service.serviceType === 'spa' ? 'spa' : 'activity',
          location: {
            name: service.location || '',
            address: service.resort?.name || '',
            coordinates: service.coordinates || {},
          },
          estimatedCost: service.price || 0,
          expenseCategory: service.serviceType === 'spa' ? 'spa' : 'activity',
          status: 'planned',
          notes: 'Added from the Voyager catalogue.',
          sourceId: service._id,
          sourceModel: service.serviceType === 'spa' ? 'SpaService' : 'Activity',
        });
        showToast(`${service.name} has been added to ${trip.title}.`);
        return true;
      } catch (error) {
        showToast(getApiError(error).message, 'error');
        return false;
      } finally {
        setAddingId(null);
      }
    },
    [ensureTrip, showToast]
  );

  const addPlace = useCallback(
    async (place) => {
      setAddingId(place._id || place.externalId || place.name);
      try {
        const trip = await ensureTrip();
        if (!trip) return false;
        await api.post(`/trips/${trip._id}/items`, {
          date: dateForTrip(trip),
          startTime: '12:00',
          title: place.name,
          type: ['restaurant', 'cafe'].includes(place.category) ? 'restaurant' : 'place',
          location: {
            name: place.name,
            address: place.address || '',
            coordinates: place.coordinates || {},
          },
          estimatedCost: place.averageCost || 0,
          expenseCategory: ['restaurant', 'cafe'].includes(place.category) ? 'restaurant' : 'other',
          status: 'planned',
          notes: `Saved from nearby places${place.isDemo ? ' (demonstration record)' : ''}.`,
        });
        showToast(`${place.name} has been added to ${trip.title}.`);
        return true;
      } catch (error) {
        showToast(getApiError(error).message, 'error');
        return false;
      } finally {
        setAddingId(null);
      }
    },
    [ensureTrip, showToast]
  );

  const addResort = useCallback(
    async (resort) => {
      setAddingId(resort._id);
      try {
        const trip = await ensureTrip();
        if (!trip) return false;
        await api.post(`/trips/${trip._id}/items`, {
          date: dateForTrip(trip),
          startTime: '14:00',
          title: resort.name,
          type: 'resort',
          location: {
            name: resort.name,
            address: resort.address || '',
            coordinates: resort.coordinates || {},
          },
          estimatedCost: resort.pricePerNight || 0,
          expenseCategory: 'accommodation',
          status: 'planned',
          notes: 'Added from the Voyager resort collection.',
          sourceId: resort._id,
          sourceModel: 'Resort',
        });
        showToast(`${resort.name} has been added to ${trip.title}.`);
        return true;
      } catch (error) {
        showToast(getApiError(error).message, 'error');
        return false;
      } finally {
        setAddingId(null);
      }
    },
    [ensureTrip, showToast]
  );

  return { addService, addPlace, addResort, addingId };
}
