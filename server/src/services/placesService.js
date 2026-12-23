import { env } from '../config/env.js';
import { CONTACT } from '../config/contact.js';
import Place from '../models/Place.js';
import { haversineKm } from '../utils/dates.js';

const OVERPASS_TIMEOUT_MS = 5000;
const OVERPASS_QUERY_TIMEOUT_S = 5;
const LIVE_FAILURE_COOLDOWN_MS = 120000;
let liveCooldownUntil = 0;

const OVERPASS_FILTERS = {
  restaurant: ['["amenity"="restaurant"]'],
  cafe: ['["amenity"="cafe"]'],
  attraction: ['["tourism"~"attraction|museum|gallery"]', '["historic"]'],
  park: ['["leisure"~"park|garden"]'],
  hiking: ['["tourism"~"viewpoint|alpine_hut"]', '["highway"="trailhead"]'],
  amusement: ['["leisure"~"amusement_arcade|water_park|miniature_golf"]', '["tourism"="theme_park"]'],
};

const ALL_CATEGORIES = Object.keys(OVERPASS_FILTERS);

const normalizeCategory = (tags = {}, fallback = 'other') => {
  if (tags.amenity === 'restaurant') return 'restaurant';
  if (tags.amenity === 'cafe') return 'cafe';
  if (['park', 'garden'].includes(tags.leisure)) return 'park';
  if (['amusement_arcade', 'water_park', 'miniature_golf'].includes(tags.leisure)) return 'amusement';
  if (tags.tourism === 'theme_park') return 'amusement';
  if (['viewpoint', 'alpine_hut'].includes(tags.tourism) || tags.highway === 'trailhead') return 'hiking';
  if (['attraction', 'museum', 'gallery'].includes(tags.tourism) || tags.historic) return 'attraction';
  return fallback;
};

const buildAddress = (tags = {}) =>
  [
    [tags['addr:housenumber'], tags['addr:street']].filter(Boolean).join(' '),
    tags['addr:district'],
    tags['addr:city'],
    tags['addr:state'],
  ]
    .filter(Boolean)
    .join(', ');

const dietaryFromTags = (tags = {}) => {
  const dietary = [];
  if (tags['diet:halal'] === 'yes') dietary.push('Halal');
  if (tags['diet:vegetarian'] === 'yes') dietary.push('Vegetarian');
  if (tags['diet:vegan'] === 'yes') dietary.push('Vegan');
  if (tags['diet:gluten_free'] === 'yes') dietary.push('Gluten free');
  return dietary;
};

const normalizeOverpassElement = (element, center) => {
  const tags = element.tags || {};
  const lat = element.lat ?? element.center?.lat;
  const lng = element.lon ?? element.center?.lon;
  if (!tags.name || !Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  const category = normalizeCategory(tags);
  const cuisine = (tags.cuisine || '').split(';').map((c) => c.trim()).filter(Boolean);
  return {
    name: tags.name,
    category,
    coordinates: { lat, lng },
    address: buildAddress(tags),
    website: tags.website || tags['contact:website'] || '',
    phone: tags.phone || tags['contact:phone'] || '',
    cuisine,
    dietary: dietaryFromTags(tags),
    averageCost: null,
    priceLevel: null,
    ratingValue: null,
    ratingCount: null,
    openingHours: tags.opening_hours || '',
    image: '',
    description: tags.description || '',
    source: 'openstreetmap',
    externalId: `osm:${element.type}/${element.id}`,
    isDemo: false,
    distanceKm: haversineKm(center.lat, center.lng, lat, lng),
  };
};

const fetchOverpassPlaces = async ({ lat, lng, radiusMeters = 8000, categories = ALL_CATEGORIES }) => {
  const selected = categories.length ? categories : ALL_CATEGORIES;
  const parts = [];
  selected.forEach((category) => {
    (OVERPASS_FILTERS[category] || []).forEach((filter) => {
      parts.push(`nwr(around:${radiusMeters},${lat},${lng})${filter};`);
    });
  });
  if (!parts.length) return [];
  const query = `[out:json][timeout:${OVERPASS_QUERY_TIMEOUT_S}];(${parts.join('\n')});out center tags 80;`;
  const response = await fetch(env.overpassUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      'User-Agent': `VoyagerWellnessTravel/1.0 (university project; ${CONTACT.email})`,
    },
    body: new URLSearchParams({ data: query }),
    signal: AbortSignal.timeout(OVERPASS_TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`Overpass responded ${response.status}`);
  const data = await response.json();
  const seen = new Set();
  return (data.elements || [])
    .map((element) => normalizeOverpassElement(element, { lat, lng }))
    .filter((place) => {
      if (!place) return false;
      const key = `${place.name.toLowerCase()}|${place.category}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .sort((a, b) => a.distanceKm - b.distanceKm);
};

const DEMO_NOTICE =
  'Live OpenStreetMap places are unavailable at the moment, so Voyager is showing clearly labelled demonstration places. Ratings, prices and hours on demonstration records are fictional sample data, not real-world claims.';

const queryDemoPlaces = async ({ lat, lng, radiusKm, categories, destination }) => {
  const filter = { source: 'demo' };
  if (categories?.length) filter.category = { $in: categories };
  if (!destination) filter.category = { $in: categories?.length ? categories : ALL_CATEGORIES };
  else filter.$or = [{ destination }, { category: { $in: categories?.length ? categories : ALL_CATEGORIES } }];

  const places = await Place.find(filter).limit(120).lean();
  return places
    .map((place) => ({
      ...place,
      distanceKm: haversineKm(lat, lng, place.coordinates.lat, place.coordinates.lng),
    }))
    .filter((place) => place.distanceKm <= Math.max(radiusKm, 25))
    .sort((a, b) => a.distanceKm - b.distanceKm)
    .slice(0, 40);
};

export const getNearbyPlaces = async ({
  lat,
  lng,
  radiusKm = 8,
  categories = [],
  destination,
  includeDemo = true,
  live = true,
}) => {
  let livePlaces = [];
  let notice = '';
  const selected = categories.length ? categories : ALL_CATEGORIES;
  if (live && env.externalApisEnabled && Date.now() >= liveCooldownUntil) {
    try {
      livePlaces = await fetchOverpassPlaces({
        lat,
        lng,
        radiusMeters: Math.min(Math.max(radiusKm * 1000, 500), 25000),
        categories: selected,
      });
    } catch (error) {
      liveCooldownUntil = Date.now() + LIVE_FAILURE_COOLDOWN_MS;
      // eslint-disable-next-line no-console
      console.warn('[places] live lookup failed:', error.message);
      notice = DEMO_NOTICE;
    }
  } else {
    notice = DEMO_NOTICE;
  }

  const demoPlaces = includeDemo
    ? await queryDemoPlaces({ lat, lng, radiusKm, categories: selected, destination })
    : [];

  const combined = [...demoPlaces, ...livePlaces];
  const seen = new Set();
  const deduped = combined.filter((place) => {
    const key =
      place.externalId ||
      `${place.name.toLowerCase()}|${Math.round(place.coordinates.lat * 1000)}|${Math.round(place.coordinates.lng * 1000)}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  return {
    places: deduped.sort((a, b) => a.distanceKm - b.distanceKm).slice(0, 60),
    meta: {
      center: { lat, lng },
      radiusKm,
      liveCount: livePlaces.length,
      demoCount: demoPlaces.length,
      source: livePlaces.length ? 'openstreetmap+demo' : 'demo',
      notice,
    },
  };
};

export const geocodeAddress = async (query) => {
  if (!env.externalApisEnabled || !query) return null;
  try {
    const params = new URLSearchParams({ q: query, format: 'json', limit: '1' });
    const response = await fetch(`${env.nominatimUrl}/search?${params.toString()}`, {
      headers: { 'User-Agent': 'VoyagerWellnessTravel/1.0 (university project)' },
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) return null;
    const data = await response.json();
    if (!data[0]) return null;
    return { lat: Number(data[0].lat), lng: Number(data[0].lon), label: data[0].display_name };
  } catch {
    return null;
  }
};

export const getRouteDurationMinutes = async (from, to) => {
  if (!env.externalApisEnabled || !from?.lat || !to?.lat) return null;
  try {
    const url = `${env.osrmUrl}/route/v1/driving/${from.lng},${from.lat};${to.lng},${to.lat}?overview=false`;
    const response = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (!response.ok) return null;
    const data = await response.json();
    const seconds = data.routes?.[0]?.duration;
    return seconds ? Math.round(seconds / 60) : null;
  } catch {
    return null;
  }
};

export { ALL_CATEGORIES, DEMO_NOTICE };
