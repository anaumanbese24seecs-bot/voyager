import { useCallback, useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import api, { getApiError } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export const DESTINATION_KEY_PREFIX = 'voyager-destination:';
export const destinationSaveKey = (slug) => `${DESTINATION_KEY_PREFIX}${slug}`;
export const placeSaveKey = (slug, kind, id) => `voyager-${kind}:${slug}:${id}`;

/*
 * Saved destinations, places and experiences use the existing saved-places API.
 * Each record carries a stable externalId so it can be recognised and removed.
 */
export default function useSavedPlaces() {
  const { isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [saved, setSaved] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [busyKey, setBusyKey] = useState(null);

  const refetch = useCallback(async () => {
    if (!isAuthenticated) {
      setSaved([]);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const { data } = await api.get('/places/saved');
      setSaved(data.data || []);
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    refetch();
  }, [refetch]);

  const findSaved = useCallback((key) => saved.find((place) => place.externalId === key), [saved]);

  const save = useCallback(
    async (payload) => {
      if (!isAuthenticated) {
        showToast('Sign in to save this to My Voyages.', 'info');
        navigate('/login', {
          state: {
            from: `${location.pathname}${location.search}`,
            intent: { type: 'save', key: payload.externalId },
          },
        });
        return false;
      }
      setBusyKey(payload.externalId);
      try {
        await api.post('/places/save', { place: { ...payload, isDemo: false } });
        await refetch();
        showToast(`${payload.name} saved to My Voyages.`);
        return true;
      } catch (err) {
        showToast(getApiError(err).message, 'error');
        return false;
      } finally {
        setBusyKey(null);
      }
    },
    [isAuthenticated, location.pathname, location.search, navigate, refetch, showToast]
  );

  const remove = useCallback(
    async (place) => {
      setBusyKey(place.externalId || place._id);
      try {
        await api.delete(`/places/${place._id}/save`);
        setSaved((current) => current.filter((row) => row._id !== place._id));
        showToast(`${place.name} removed from your saved places.`);
        return true;
      } catch (err) {
        showToast(getApiError(err).message, 'error');
        return false;
      } finally {
        setBusyKey(null);
      }
    },
    [showToast]
  );

  const toggle = useCallback(
    async (payload) => {
      const existing = findSaved(payload.externalId);
      if (existing) return remove(existing);
      return save(payload);
    },
    [findSaved, remove, save]
  );

  return { saved, loading, error, busyKey, isSaved: (key) => Boolean(findSaved(key)), save, remove, toggle, refetch };
}
