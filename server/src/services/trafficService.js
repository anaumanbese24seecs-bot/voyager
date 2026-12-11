import { env } from '../config/env.js';
import { getRouteDurationMinutes } from './placesService.js';

const TOMTOM_ROUTE_URL = 'https://api.tomtom.com/routing/1/calculateRoute';

const isFiniteCoordinate = (point) =>
  Number.isFinite(Number(point?.lat)) && Number.isFinite(Number(point?.lng));

const normalise = (result) => ({
  routeMinutes: Math.max(0, Math.round(result.routeMinutes)),
  trafficDelayMinutes: Math.max(0, Math.round(result.trafficDelayMinutes || 0)),
  source: result.source,
  liveTraffic: Boolean(result.liveTraffic),
  notice: result.notice || '',
});

const tomTomRoute = async (from, to) => {
  const url = new URL(
    `${TOMTOM_ROUTE_URL}/${from.lat},${from.lng}:${to.lat},${to.lng}/json`
  );
  url.searchParams.set('key', env.tomtomApiKey);
  url.searchParams.set('traffic', 'true');
  url.searchParams.set('travelMode', 'car');
  url.searchParams.set('computeTravelTimeFor', 'all');
  url.searchParams.set('routeType', 'fastest');

  const response = await fetch(url, { signal: AbortSignal.timeout(8000) });
  if (!response.ok) throw new Error(`TomTom responded ${response.status}`);
  const data = await response.json();
  const summary = data.routes?.[0]?.summary;
  if (!summary?.travelTimeInSeconds) throw new Error('TomTom returned no route summary.');

  return normalise({
    routeMinutes: summary.travelTimeInSeconds / 60,
    trafficDelayMinutes: (summary.trafficDelayInSeconds || 0) / 60,
    source: 'tomtom-live-traffic',
    liveTraffic: true,
    notice: 'Route time includes TomTom live traffic data.',
  });
};

/**
 * Return a driving estimate between two coordinates.
 *
 * TomTom is used when TOMTOM_API_KEY is configured because it returns a live
 * traffic delay. Without a key the service falls back to OSRM and explicitly
 * labels the result as a route estimate, never as live traffic.
 */
export const getTrafficAwareRoute = async (from, to) => {
  if (!isFiniteCoordinate(from) || !isFiniteCoordinate(to)) return null;

  if (env.externalApisEnabled && env.tomtomApiKey) {
    try {
      return await tomTomRoute(from, to);
    } catch (error) {
      // eslint-disable-next-line no-console
      console.warn('[traffic] TomTom lookup failed, falling back to OSRM:', error.message);
    }
  }

  const routeMinutes = await getRouteDurationMinutes(from, to);
  if (!routeMinutes) return null;

  return normalise({
    routeMinutes,
    trafficDelayMinutes: 0,
    source: 'osrm-route-estimate',
    liveTraffic: false,
    notice: env.tomtomApiKey
      ? 'Live traffic is temporarily unavailable; this is an OSRM route estimate without traffic data.'
      : 'Live traffic is not configured (TOMTOM_API_KEY is unset); this is an OSRM route estimate without traffic data.',
  });
};

export const hasLiveTrafficProvider = () => Boolean(env.tomtomApiKey && env.externalApisEnabled);
