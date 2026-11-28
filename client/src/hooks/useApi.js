import { useCallback, useEffect, useRef, useState } from 'react';
import api, { getApiError } from '../api/client';

export function useApi(url, deps = [], options = {}) {
  const { skip = false, initialData = null } = options;
  const [data, setData] = useState(initialData);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(!skip);
  const [error, setError] = useState(null);
  const controllerRef = useRef(null);

  const load = useCallback(
    async (signal) => {
      if (skip || !url) {
        setLoading(false);
        return;
      }
      setLoading(true);
      setError(null);
      try {
        const response = await api.get(url, { signal });
        setData(response.data.data);
        setMeta(response.data.meta || null);
      } catch (err) {
        if (err.name !== 'CanceledError' && err.code !== 'ERR_CANCELED') {
          setError(getApiError(err));
        }
      } finally {
        if (!signal?.aborted) setLoading(false);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [url, skip]
  );

  useEffect(() => {
    const controller = new AbortController();
    controllerRef.current = controller;
    load(controller.signal);
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, url, skip]);

  const refetch = useCallback(async () => {
    const controller = new AbortController();
    controllerRef.current = controller;
    await load(controller.signal);
  }, [load]);

  return { data, meta, loading, error, refetch, setData };
}

export function useDebouncedValue(value, delay = 350) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}
