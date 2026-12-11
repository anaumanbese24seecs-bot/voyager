/*
 * Structured destination content for the reusable destination template.
 *
 * Content status: prototype. Descriptive copy is lorem ipsum filler, and practical
 * facts that have not been editorially verified are labelled "To be confirmed".
 * Place names, regions and nearest major airports are factual references only;
 * opening times, prices, availability and durations are intentionally omitted.
 *
 * Future integrations (not connected): Unsplash/Pexels photography, Google Places
 * details, and AI-drafted copy. Any AI-generated text must be stored with
 * content.status = 'draft' until a person verifies it.
 */

const LOREM = [
  'Lorem ipsum dolor sit amet, consectetur adipiscing elit.',
  'Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.',
  'Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris.',
  'Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore.',
  'Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia.',
  'Curabitur pretium tincidunt lacus, nulla gravida orci a odio.',
  'Integer in mauris eu nibh euismod gravida, duis ac tellus et risus vulputate.',
  'Praesent dapibus, neque id cursus faucibus, tortor neque egestas augue.',
];

export const lorem = (count = 2, offset = 0) =>
  Array.from({ length: count }, (_, index) => LOREM[(offset + index) % LOREM.length]).join(' ');

export const CATEGORIES = ['Mountains', 'Coast', 'Cities', 'Heritage', 'Islands', 'Countryside', 'Nature'];
export const TRAVEL_STYLES = [
  'Slow travel',
  'Adventure',
  'Cultural',
  'Romantic',
  'Wellness',
  'Food & wine',
  'City break',
  'Nature',
];
export const CONTINENTS = ['Asia', 'Europe', 'North America'];
export const EXPERIENCE_CATEGORIES = [
  'Adventure',
  'Hiking',
  'Culture',
  'Food',
  'Nature',
  'Wellness',
  'Sightseeing',
];

const PHOTO_NOTE_PLACEHOLDER =
  'Temporary AI-generated placeholder image. Replace with verified destination photography.';

const place = (id, name, category, location, image = null, coordinates = null, offset = 0) => ({
  id,
  name,
  category,
  location,
  image,
  coordinates,
  description: lorem(2, offset),
});

const experience = (id, name, category, image = null, offset = 0) => ({
  id,
  name,
  category,
  image,
  description: lorem(2, offset),
});

const stay = (id, name, kind, bookingQuery, image = null, offset = 0) => ({
  id,
  name,
  kind,
  bookingQuery,
  image,
  description: lorem(2, offset),
});

const stop = (time, placeName, activity, offset = 0) => ({
  time,
  place: placeName,
  activity,
  description: lorem(1, offset),
  duration: null,
});

// Builds a simple two-day starting itinerary from a destination's places.
const autoItinerary = (attractions, images = []) => [
  {
    day: 1,
    title: 'First impressions',
    image: attractions[0]?.image || images[0] || null,
    stops: [
      attractions[0] && stop('09:30', attractions[0].name, 'Morning visit', 1),
      stop('13:00', 'Neighbourhood lunch', 'Long lunch and a slow wander', 3),
      attractions[1] && stop('16:00', attractions[1].name, 'Late afternoon visit', 5),
    ].filter(Boolean),
  },
  {
    day: 2,
    title: 'A slower rhythm',
    image: attractions[2]?.image || images[1] || null,
    stops: [
      attractions[2] && stop('10:00', attractions[2].name, 'Unhurried morning', 2),
      attractions[3] && stop('15:30', attractions[3].name, 'Golden-hour visit', 6),
      stop('19:30', 'Evening table', 'Dinner and journalling', 4),
    ].filter(Boolean),
  },
];

const createDestination = (record) => {
  const seed = record.seed || 0;
  const attractions = record.attractions || [];
  return {
    aliases: [],
    backendSlug: null,
    featured: false,
    popular: false,
    categories: [],
    styles: [],
    gallery: [],
    photoNote: '',
    experiences: [],
    stays: [],
    annotation: 'wish you were here',
    ...record,
    attractions,
    tagline: record.tagline || lorem(1, seed),
    intro: record.intro || lorem(2, seed),
    overview: record.overview || [lorem(4, seed), lorem(3, seed + 3)],
    facts: {
      bestTime: 'To be confirmed',
      duration: 'To be confirmed',
      climate: 'To be confirmed',
      ...record.facts,
    },
    travel: { overview: lorem(2, seed + 2), ...record.travel },
    itinerary: record.itinerary || autoItinerary(attractions, [record.heroImage, ...(record.gallery || [])]),
    postcard: { from: record.postcardFrom || record.name, message: lorem(3, seed + 1) },
    content: { status: 'draft', note: 'Filler copy and unverified facts — replace before launch.' },
  };
};

export const DESTINATIONS = [
  createDestination({
    slug: 'hunza',
    aliases: ['hunza-valley'],
    backendSlug: 'hunza-valley',
    name: 'Hunza Valley',
    postcardFrom: 'Hunza',
    country: 'Pakistan',
    region: 'Gilgit-Baltistan',
    continent: 'Asia',
    coordinates: { lat: 36.3167, lng: 74.65 },
    heroImage: '/images/hunza-valley.jpg',
    gallery: ['/images/guide-hunza.jpg', '/images/sunset-hike.jpg', '/images/hiking.jpg'],
    categories: ['Mountains', 'Heritage', 'Nature'],
    styles: ['Adventure', 'Slow travel', 'Cultural', 'Nature'],
    featured: true,
    popular: true,
    seed: 0,
    annotation: 'apricot season, maybe?',
    facts: { location: 'Gilgit-Baltistan, northern Pakistan' },
    travel: { airport: 'Gilgit (GIL)' },
    attractions: [
      place('baltit-fort', 'Baltit Fort', 'Heritage', 'Karimabad', '/images/guide-hunza.jpg', { lat: 36.3256, lng: 74.6698 }, 0),
      place('altit-fort', 'Altit Fort', 'Heritage', 'Altit', '/images/hunza-valley.jpg', { lat: 36.318, lng: 74.676 }, 1),
      place('eagles-nest', 'Eagle’s Nest Viewpoint', 'Viewpoint', 'Duikar', '/images/sunset-hike.jpg', { lat: 36.285, lng: 74.635 }, 2),
      place('attabad-lake', 'Attabad Lake', 'Nature', 'Gojal', null, { lat: 36.33, lng: 74.86 }, 3),
      place('passu-cones', 'Passu Cones', 'Viewpoint', 'Passu', null, { lat: 36.4573, lng: 74.8911 }, 4),
      place('hussaini-bridge', 'Hussaini Suspension Bridge', 'Landmark', 'Hussaini', null, { lat: 36.4211, lng: 74.8826 }, 5),
    ],
    experiences: [
      experience('fort-walk', 'Heritage fort walk', 'Culture', '/images/guide-hunza.jpg', 0),
      experience('valley-hike', 'Valley hike', 'Hiking', '/images/hiking.jpg', 1),
      experience('ridge-sunset', 'Sunset ridge walk', 'Adventure', '/images/sunset-hike.jpg', 2),
      experience('local-kitchen', 'Local kitchen lunch', 'Food', '/images/dining.jpg', 3),
      experience('morning-stillness', 'Morning meditation', 'Wellness', '/images/meditation.jpg', 4),
      experience('lakeside', 'Lakeside afternoon', 'Nature', null, 5),
    ],
    stays: [
      stay('karimabad', 'Karimabad', 'Guesthouses & boutique stays', 'Karimabad, Hunza, Pakistan', '/images/resort-hunza.jpg', 0),
      stay('aliabad', 'Aliabad', 'Valley-view hotels', 'Aliabad, Hunza, Pakistan', null, 2),
      stay('gulmit', 'Gulmit', 'Mountain guesthouses', 'Gulmit, Pakistan', null, 4),
    ],
    itinerary: [
      {
        day: 1,
        title: 'Forts & old Karimabad',
        image: '/images/guide-hunza.jpg',
        stops: [
          stop('09:00', 'Baltit Fort', 'Morning visit', 0),
          stop('12:30', 'Karimabad bazaar', 'Lunch and a slow wander', 2),
          stop('16:00', 'Altit Fort', 'Afternoon at the fort', 4),
        ],
      },
      {
        day: 2,
        title: 'Lakes of upper Hunza',
        image: null,
        stops: [
          stop('08:30', 'Attabad Lake', 'Lakeside morning', 1),
          stop('12:00', 'Passu Cones', 'Viewpoint stop', 3),
          stop('15:00', 'Hussaini Suspension Bridge', 'Crossing, conditions permitting', 5),
        ],
      },
      {
        day: 3,
        title: 'Sunset from above',
        image: '/images/sunset-hike.jpg',
        stops: [
          stop('10:00', 'Karimabad', 'Slow breakfast and journalling', 6),
          stop('17:00', 'Eagle’s Nest Viewpoint', 'Sunset', 7),
        ],
      },
    ],
  }),
  createDestination({
    slug: 'skardu',
    name: 'Skardu',
    country: 'Pakistan',
    region: 'Gilgit-Baltistan',
    continent: 'Asia',
    coordinates: { lat: 35.2971, lng: 75.6333 },
    heroImage: '/images/destinations/skardu-placeholder.jpg',
    photoNote: PHOTO_NOTE_PLACEHOLDER,
    categories: ['Mountains', 'Nature'],
    styles: ['Adventure', 'Nature', 'Slow travel'],
    popular: true,
    seed: 2,
    annotation: 'pack a warm layer',
    facts: { location: 'Gilgit-Baltistan, northern Pakistan' },
    travel: { airport: 'Skardu (KDU)' },
    attractions: [
      place('upper-kachura', 'Upper Kachura Lake', 'Nature', 'Kachura', '/images/destinations/skardu-placeholder.jpg', null, 0),
      place('shigar-fort', 'Shigar Fort', 'Heritage', 'Shigar', null, null, 2),
      place('katpana', 'Katpana Cold Desert', 'Nature', 'Katpana', null, null, 4),
      place('manthal', 'Manthal Buddha Rock', 'Heritage', 'Manthal', null, null, 6),
    ],
    experiences: [
      experience('lake-morning', 'Quiet lake morning', 'Nature', null, 1),
      experience('desert-dunes', 'Cold desert walk', 'Adventure', null, 3),
      experience('fort-heritage', 'Fort & village heritage', 'Culture', null, 5),
      experience('trail-day', 'Mountain trail day', 'Hiking', null, 7),
    ],
    stays: [
      stay('skardu-town', 'Skardu town', 'Town hotels', 'Skardu, Pakistan', null, 1),
      stay('shigar', 'Shigar', 'Heritage stays', 'Shigar, Pakistan', null, 3),
    ],
  }),
  createDestination({
    slug: 'islamabad',
    name: 'Islamabad',
    country: 'Pakistan',
    region: 'Islamabad Capital Territory',
    continent: 'Asia',
    coordinates: { lat: 33.6844, lng: 73.0479 },
    heroImage: '/images/islamabad.jpg',
    categories: ['Cities', 'Nature'],
    styles: ['City break', 'Cultural', 'Nature'],
    seed: 4,
    annotation: 'Margalla mornings',
    facts: { location: 'Islamabad Capital Territory, Pakistan' },
    travel: { airport: 'Islamabad (ISB)' },
    attractions: [
      place('faisal-mosque', 'Faisal Mosque', 'Landmark', 'E-7', '/images/islamabad.jpg', null, 0),
      place('daman-e-koh', 'Daman-e-Koh', 'Viewpoint', 'Margalla Hills', null, null, 2),
      place('pakistan-monument', 'Pakistan Monument', 'Landmark', 'Shakarparian', null, null, 4),
      place('lok-virsa', 'Lok Virsa Museum', 'Culture', 'Shakarparian', null, null, 6),
    ],
    experiences: [
      experience('trail-three', 'Margalla Hills trail', 'Hiking', null, 0),
      experience('museum-day', 'Museum afternoon', 'Culture', null, 2),
      experience('city-food', 'Food street evening', 'Food', null, 4),
      experience('city-views', 'City viewpoint', 'Sightseeing', null, 6),
    ],
    stays: [
      stay('f-sectors', 'F-6 & F-7', 'Central city stays', 'F-7, Islamabad, Pakistan', null, 1),
      stay('blue-area', 'Blue Area', 'Business hotels', 'Blue Area, Islamabad, Pakistan', null, 3),
    ],
  }),
  createDestination({
    slug: 'bali',
    aliases: ['ubud-bali'],
    backendSlug: 'ubud-bali',
    name: 'Ubud, Bali',
    postcardFrom: 'Bali',
    country: 'Indonesia',
    region: 'Bali',
    continent: 'Asia',
    coordinates: { lat: -8.5069, lng: 115.2625 },
    heroImage: '/images/bali-ubud.jpg',
    gallery: ['/images/resort-bali.jpg', '/images/meditation.jpg', '/images/sound-healing.jpg'],
    categories: ['Nature', 'Countryside'],
    styles: ['Wellness', 'Slow travel', 'Cultural'],
    featured: true,
    popular: true,
    seed: 1,
    annotation: 'rice terraces at 7am',
    facts: { location: 'Ubud, Bali, Indonesia' },
    travel: { airport: 'Denpasar (DPS)' },
    attractions: [
      place('tegallalang', 'Tegallalang Rice Terraces', 'Nature', 'Tegallalang', '/images/bali-ubud.jpg', null, 0),
      place('monkey-forest', 'Sacred Monkey Forest Sanctuary', 'Nature', 'Ubud', null, null, 2),
      place('campuhan', 'Campuhan Ridge Walk', 'Viewpoint', 'Ubud', null, null, 4),
      place('ubud-palace', 'Ubud Palace', 'Heritage', 'Ubud', null, null, 6),
    ],
    experiences: [
      experience('yoga', 'Morning yoga', 'Wellness', '/images/meditation.jpg', 0),
      experience('sound', 'Sound healing evening', 'Wellness', '/images/sound-healing.jpg', 2),
      experience('ridge', 'Ridge walk', 'Hiking', null, 4),
      experience('market', 'Market & kitchen', 'Food', null, 6),
    ],
    stays: [
      stay('central-ubud', 'Central Ubud', 'Garden guesthouses', 'Ubud, Bali, Indonesia', '/images/resort-bali.jpg', 1),
      stay('sayan', 'Sayan', 'Valley-view retreats', 'Sayan, Ubud, Bali', null, 3),
    ],
  }),
  createDestination({
    slug: 'amalfi-coast',
    backendSlug: 'amalfi-coast',
    name: 'Amalfi Coast',
    postcardFrom: 'Amalfi',
    country: 'Italy',
    region: 'Campania',
    continent: 'Europe',
    coordinates: { lat: 40.6333, lng: 14.6029 },
    heroImage: '/images/amalfi-coast.jpg',
    gallery: ['/images/guide-amalfi.jpg', '/images/resort-amalfi.jpg', '/images/cooking-class.jpg'],
    categories: ['Coast', 'Heritage'],
    styles: ['Romantic', 'Food & wine', 'Slow travel'],
    featured: true,
    popular: true,
    seed: 3,
    annotation: 'lemon everything',
    facts: { location: 'Campania, southern Italy' },
    travel: { airport: 'Naples (NAP)' },
    attractions: [
      place('positano', 'Positano', 'Coast', 'Positano', '/images/amalfi-coast.jpg', null, 0),
      place('villa-rufolo', 'Villa Rufolo', 'Heritage', 'Ravello', '/images/guide-amalfi.jpg', null, 2),
      place('path-of-gods', 'Path of the Gods', 'Viewpoint', 'Agerola to Nocelle', null, null, 4),
      place('amalfi-cathedral', 'Amalfi Cathedral', 'Heritage', 'Amalfi', null, null, 6),
    ],
    experiences: [
      experience('cooking', 'Coastal cooking class', 'Food', '/images/cooking-class.jpg', 0),
      experience('cliff-walk', 'Cliffside walk', 'Hiking', null, 2),
      experience('long-lunch', 'Long seaside lunch', 'Food', '/images/dining.jpg', 4),
      experience('boat-day', 'Coastline by boat', 'Sightseeing', null, 6),
    ],
    stays: [
      stay('positano-stays', 'Positano', 'Cliffside hotels', 'Positano, Italy', '/images/resort-amalfi.jpg', 1),
      stay('ravello-stays', 'Ravello', 'Quiet hilltop stays', 'Ravello, Italy', null, 3),
    ],
  }),
  createDestination({
    slug: 'greek-islands',
    backendSlug: 'greek-islands',
    name: 'Greek Islands',
    postcardFrom: 'Santorini',
    country: 'Greece',
    region: 'Cyclades',
    continent: 'Europe',
    coordinates: { lat: 36.3932, lng: 25.4615 },
    heroImage: '/images/greek-islands.jpg',
    gallery: ['/images/guide-greece.jpg', '/images/resort-greece.jpg', '/images/kayak.jpg'],
    categories: ['Islands', 'Coast'],
    styles: ['Romantic', 'Slow travel', 'Wellness'],
    popular: true,
    seed: 5,
    annotation: 'blue doors, white walls',
    facts: { location: 'Cyclades, Aegean Sea, Greece' },
    travel: { airport: 'Santorini (JTR)' },
    attractions: [
      place('oia', 'Oia', 'Coast', 'Santorini', '/images/greek-islands.jpg', null, 0),
      place('fira', 'Fira', 'Coast', 'Santorini', '/images/guide-greece.jpg', null, 2),
      place('akrotiri', 'Akrotiri archaeological site', 'Heritage', 'Santorini', null, null, 4),
      place('red-beach', 'Red Beach', 'Nature', 'Santorini', null, null, 6),
    ],
    experiences: [
      experience('kayak', 'Sea kayak & picnic', 'Adventure', '/images/kayak.jpg', 0),
      experience('island-table', 'Island table', 'Food', null, 2),
      experience('caldera-walk', 'Caldera walk', 'Hiking', null, 4),
      experience('sunset-watch', 'Sunset watch', 'Sightseeing', null, 6),
    ],
    stays: [
      stay('oia-stays', 'Oia', 'Cave suites', 'Oia, Santorini, Greece', '/images/resort-greece.jpg', 1),
      stay('fira-stays', 'Fira', 'Central stays', 'Fira, Santorini, Greece', null, 3),
    ],
  }),
  createDestination({
    slug: 'tuscany',
    name: 'Tuscany',
    country: 'Italy',
    region: 'Tuscany',
    continent: 'Europe',
    coordinates: { lat: 43.7711, lng: 11.2486 },
    heroImage: '/images/destinations/tuscany-placeholder.jpg',
    photoNote: PHOTO_NOTE_PLACEHOLDER,
    categories: ['Countryside', 'Heritage'],
    styles: ['Food & wine', 'Slow travel', 'Romantic'],
    featured: true,
    seed: 6,
    annotation: 'cypress road, slow drive',
    facts: { location: 'Central Italy' },
    travel: { airport: 'Florence (FLR)' },
    attractions: [
      place('val-dorcia', 'Val d’Orcia', 'Countryside', 'Province of Siena', '/images/destinations/tuscany-placeholder.jpg', null, 0),
      place('florence-duomo', 'Florence Cathedral', 'Heritage', 'Florence', null, null, 2),
      place('piazza-del-campo', 'Piazza del Campo', 'Heritage', 'Siena', null, null, 4),
      place('san-gimignano', 'San Gimignano', 'Heritage', 'Province of Siena', null, null, 6),
    ],
    experiences: [
      experience('olive-oil', 'Olive oil tasting', 'Food', null, 1),
      experience('countryside-drive', 'Countryside drive', 'Sightseeing', null, 3),
      experience('art-morning', 'Art & history morning', 'Culture', null, 5),
      experience('vineyard-walk', 'Vineyard walk', 'Nature', null, 7),
    ],
    stays: [
      stay('florence-stays', 'Florence', 'City stays', 'Florence, Italy', null, 1),
      stay('val-dorcia-stays', 'Val d’Orcia', 'Countryside farmhouses', 'Val d’Orcia, Italy', null, 3),
    ],
  }),
  createDestination({
    slug: 'paris',
    name: 'Paris',
    country: 'France',
    region: 'Île-de-France',
    continent: 'Europe',
    coordinates: { lat: 48.8566, lng: 2.3522 },
    heroImage: '/images/home/destinations/paris.jpg',
    categories: ['Cities', 'Heritage'],
    styles: ['City break', 'Romantic', 'Cultural', 'Food & wine'],
    popular: true,
    seed: 7,
    annotation: 'one more croissant',
    facts: { location: 'Île-de-France, northern France' },
    travel: { airport: 'Paris Charles de Gaulle (CDG)' },
    attractions: [
      place('louvre', 'Louvre Museum', 'Culture', '1st arrondissement', '/images/home/destinations/paris.jpg', null, 0),
      place('eiffel', 'Eiffel Tower', 'Landmark', '7th arrondissement', null, null, 2),
      place('montmartre', 'Montmartre', 'Neighbourhood', '18th arrondissement', null, null, 4),
      place('luxembourg', 'Jardin du Luxembourg', 'Nature', '6th arrondissement', null, null, 6),
    ],
    experiences: [
      experience('museum-morning', 'Museum morning', 'Culture', null, 0),
      experience('cafe-crawl', 'Café afternoon', 'Food', null, 2),
      experience('seine-walk', 'Seine walk', 'Sightseeing', null, 4),
      experience('garden-hour', 'Garden hour', 'Nature', null, 6),
    ],
    stays: [
      stay('le-marais', 'Le Marais', 'Neighbourhood hotels', 'Le Marais, Paris, France', null, 1),
      stay('saint-germain', 'Saint-Germain', 'Left Bank stays', 'Saint-Germain-des-Prés, Paris, France', null, 3),
    ],
  }),
  createDestination({
    slug: 'nepal',
    name: 'Nepal',
    country: 'Nepal',
    region: 'Kathmandu Valley',
    continent: 'Asia',
    coordinates: { lat: 27.7172, lng: 85.324 },
    heroImage: '/images/home/destinations/nepal.jpg',
    categories: ['Mountains', 'Heritage'],
    styles: ['Adventure', 'Cultural', 'Wellness'],
    featured: true,
    seed: 0,
    annotation: 'prayer flags & thin air',
    facts: { location: 'South Asia, between China and India' },
    travel: { airport: 'Kathmandu (KTM)' },
    attractions: [
      place('boudhanath', 'Boudhanath Stupa', 'Heritage', 'Kathmandu', '/images/home/destinations/nepal.jpg', null, 0),
      place('durbar-square', 'Kathmandu Durbar Square', 'Heritage', 'Kathmandu', null, null, 2),
      place('swayambhunath', 'Swayambhunath', 'Heritage', 'Kathmandu', null, null, 4),
      place('phewa-lake', 'Phewa Lake', 'Nature', 'Pokhara', null, null, 6),
    ],
    experiences: [
      experience('monastery', 'Monastery morning', 'Wellness', null, 1),
      experience('trek', 'Foothill trek', 'Hiking', null, 3),
      experience('momo', 'Momo kitchen', 'Food', null, 5),
      experience('lake-row', 'Lake row', 'Nature', null, 7),
    ],
    stays: [
      stay('thamel', 'Thamel', 'Central guesthouses', 'Thamel, Kathmandu, Nepal', null, 1),
      stay('lakeside-pokhara', 'Lakeside, Pokhara', 'Lake-view stays', 'Lakeside, Pokhara, Nepal', null, 3),
    ],
  }),
  createDestination({
    slug: 'new-york',
    name: 'New York',
    country: 'United States',
    region: 'New York',
    continent: 'North America',
    coordinates: { lat: 40.7128, lng: -74.006 },
    heroImage: '/images/home/destinations/new-york.jpg',
    categories: ['Cities'],
    styles: ['City break', 'Cultural', 'Food & wine'],
    popular: true,
    seed: 2,
    annotation: 'walk everywhere',
    facts: { location: 'New York State, United States' },
    travel: { airport: 'New York JFK (JFK)' },
    attractions: [
      place('liberty', 'Statue of Liberty', 'Landmark', 'Liberty Island', '/images/home/destinations/new-york.jpg', null, 0),
      place('central-park', 'Central Park', 'Nature', 'Manhattan', null, null, 2),
      place('brooklyn-bridge', 'Brooklyn Bridge', 'Landmark', 'Manhattan to Brooklyn', null, null, 4),
      place('the-met', 'The Metropolitan Museum of Art', 'Culture', 'Upper East Side', null, null, 6),
    ],
    experiences: [
      experience('bridge-walk', 'Bridge walk', 'Sightseeing', null, 0),
      experience('gallery-day', 'Gallery day', 'Culture', null, 2),
      experience('deli-morning', 'Neighbourhood food walk', 'Food', null, 4),
      experience('park-loop', 'Park loop', 'Nature', null, 6),
    ],
    stays: [
      stay('west-village', 'West Village', 'Neighbourhood hotels', 'West Village, New York, United States', null, 1),
      stay('williamsburg', 'Williamsburg', 'Brooklyn stays', 'Williamsburg, Brooklyn, United States', null, 3),
    ],
  }),
  createDestination({
    slug: 'portofino',
    name: 'Portofino',
    country: 'Italy',
    region: 'Liguria',
    continent: 'Europe',
    coordinates: { lat: 44.3036, lng: 9.2096 },
    heroImage: '/images/home/destinations/portofino.jpg',
    categories: ['Coast'],
    styles: ['Romantic', 'Slow travel', 'Food & wine'],
    seed: 4,
    annotation: 'swim before lunch',
    facts: { location: 'Liguria, north-western Italy' },
    travel: { airport: 'Genoa (GOA)' },
    attractions: [
      place('piazzetta', 'La Piazzetta', 'Coast', 'Portofino', '/images/home/destinations/portofino.jpg', null, 0),
      place('castello-brown', 'Castello Brown', 'Heritage', 'Portofino', null, null, 2),
      place('san-fruttuoso', 'Abbey of San Fruttuoso', 'Heritage', 'Camogli', null, null, 4),
      place('faro', 'Portofino Lighthouse', 'Viewpoint', 'Punta del Capo', null, null, 6),
    ],
    experiences: [
      experience('cove-swim', 'Cove swim', 'Nature', null, 1),
      experience('headland-walk', 'Headland walk', 'Hiking', null, 3),
      experience('focaccia', 'Ligurian lunch', 'Food', null, 5),
      experience('harbour-boat', 'Harbour boat', 'Sightseeing', null, 7),
    ],
    stays: [
      stay('portofino-stays', 'Portofino', 'Harbour hotels', 'Portofino, Italy', null, 1),
      stay('santa-margherita', 'Santa Margherita Ligure', 'Seaside stays', 'Santa Margherita Ligure, Italy', null, 3),
    ],
  }),
  createDestination({
    slug: 'san-francisco',
    name: 'San Francisco',
    country: 'United States',
    region: 'California',
    continent: 'North America',
    coordinates: { lat: 37.7749, lng: -122.4194 },
    heroImage: '/images/home/destinations/san-francisco.jpg',
    gallery: ['/images/home/los-angeles.jpg'],
    categories: ['Cities', 'Coast'],
    styles: ['City break', 'Nature', 'Food & wine'],
    seed: 6,
    annotation: 'fog by four',
    facts: { location: 'Northern California, United States' },
    travel: { airport: 'San Francisco (SFO)' },
    attractions: [
      place('golden-gate', 'Golden Gate Bridge', 'Landmark', 'Golden Gate', '/images/home/destinations/san-francisco.jpg', null, 0),
      place('lands-end', 'Lands End Trail', 'Nature', 'Outer Richmond', '/images/home/los-angeles.jpg', null, 2),
      place('alcatraz', 'Alcatraz Island', 'Heritage', 'San Francisco Bay', null, null, 4),
      place('ferry-building', 'Ferry Building', 'Food', 'Embarcadero', null, null, 6),
    ],
    experiences: [
      experience('coastal-trail', 'Coastal trail', 'Hiking', null, 0),
      experience('market-morning', 'Market morning', 'Food', null, 2),
      experience('bay-views', 'Bay views', 'Sightseeing', null, 4),
      experience('neighbourhood', 'Neighbourhood walk', 'Culture', null, 6),
    ],
    stays: [
      stay('north-beach', 'North Beach', 'Neighbourhood hotels', 'North Beach, San Francisco, United States', null, 1),
      stay('hayes-valley', 'Hayes Valley', 'Boutique stays', 'Hayes Valley, San Francisco, United States', null, 3),
    ],
  }),
  createDestination({
    slug: 'switzerland',
    name: 'Switzerland',
    country: 'Switzerland',
    region: 'Bernese Oberland',
    continent: 'Europe',
    coordinates: { lat: 46.5966, lng: 7.9085 },
    heroImage: '/images/home/destinations/switzerland.jpg',
    categories: ['Mountains', 'Nature'],
    styles: ['Adventure', 'Nature', 'Wellness'],
    popular: true,
    seed: 1,
    annotation: 'train window seat',
    facts: { location: 'Central Europe' },
    travel: { airport: 'Zurich (ZRH)' },
    attractions: [
      place('lauterbrunnen', 'Lauterbrunnen Valley', 'Nature', 'Bernese Oberland', '/images/home/destinations/switzerland.jpg', null, 0),
      place('jungfraujoch', 'Jungfraujoch', 'Mountains', 'Bernese Oberland', null, null, 2),
      place('chapel-bridge', 'Chapel Bridge', 'Heritage', 'Lucerne', null, null, 4),
      place('matterhorn', 'Matterhorn viewpoints', 'Viewpoint', 'Zermatt', null, null, 6),
    ],
    experiences: [
      experience('alpine-hike', 'Alpine hike', 'Hiking', null, 1),
      experience('scenic-rail', 'Scenic rail day', 'Sightseeing', null, 3),
      experience('thermal', 'Thermal bath', 'Wellness', null, 5),
      experience('fondue', 'Mountain dinner', 'Food', null, 7),
    ],
    stays: [
      stay('wengen', 'Wengen', 'Car-free village stays', 'Wengen, Switzerland', null, 1),
      stay('lucerne-stays', 'Lucerne', 'Lakeside hotels', 'Lucerne, Switzerland', null, 3),
    ],
  }),
  createDestination({
    slug: 'rome',
    name: 'Rome',
    country: 'Italy',
    region: 'Lazio',
    continent: 'Europe',
    coordinates: { lat: 41.9028, lng: 12.4964 },
    heroImage: '/images/home/rome.jpg',
    categories: ['Cities', 'Heritage'],
    styles: ['City break', 'Cultural', 'Food & wine'],
    popular: true,
    seed: 3,
    annotation: 'gelato counts as lunch',
    facts: { location: 'Lazio, central Italy' },
    travel: { airport: 'Rome Fiumicino (FCO)' },
    attractions: [
      place('colosseum', 'Colosseum', 'Heritage', 'Celio', '/images/home/rome.jpg', null, 0),
      place('pantheon', 'Pantheon', 'Heritage', 'Centro Storico', null, null, 2),
      place('trevi', 'Trevi Fountain', 'Landmark', 'Trevi', null, null, 4),
      place('trastevere', 'Trastevere', 'Neighbourhood', 'Trastevere', null, null, 6),
    ],
    experiences: [
      experience('ancient-walk', 'Ancient city walk', 'Culture', null, 0),
      experience('trattoria', 'Trattoria evening', 'Food', null, 2),
      experience('piazza-hop', 'Piazza wander', 'Sightseeing', null, 4),
      experience('garden-villa', 'Villa gardens', 'Nature', null, 6),
    ],
    stays: [
      stay('monti', 'Monti', 'Neighbourhood stays', 'Monti, Rome, Italy', null, 1),
      stay('trastevere-stays', 'Trastevere', 'Characterful guesthouses', 'Trastevere, Rome, Italy', null, 3),
    ],
  }),
  createDestination({
    slug: 'japan',
    name: 'Japan',
    country: 'Japan',
    region: 'Honshu',
    continent: 'Asia',
    coordinates: { lat: 35.6762, lng: 139.6503 },
    heroImage: '/images/home/japan.jpg',
    categories: ['Mountains', 'Cities', 'Heritage'],
    styles: ['Cultural', 'Food & wine', 'Wellness', 'City break'],
    featured: true,
    popular: true,
    seed: 5,
    annotation: 'onsen, then noodles',
    facts: { location: 'East Asia' },
    travel: { airport: 'Tokyo Haneda (HND)' },
    attractions: [
      place('chureito', 'Chureito Pagoda', 'Viewpoint', 'Fujiyoshida', '/images/home/japan.jpg', null, 0),
      place('fushimi-inari', 'Fushimi Inari Taisha', 'Heritage', 'Kyoto', null, null, 2),
      place('senso-ji', 'Senso-ji', 'Heritage', 'Asakusa, Tokyo', null, null, 4),
      place('nara-park', 'Nara Park', 'Nature', 'Nara', null, null, 6),
    ],
    experiences: [
      experience('onsen', 'Onsen evening', 'Wellness', null, 1),
      experience('shrine-walk', 'Shrine walk', 'Culture', null, 3),
      experience('izakaya', 'Izakaya night', 'Food', null, 5),
      experience('fuji-views', 'Mountain views', 'Sightseeing', null, 7),
    ],
    stays: [
      stay('asakusa', 'Asakusa', 'Traditional inns', 'Asakusa, Tokyo, Japan', null, 1),
      stay('higashiyama', 'Higashiyama', 'Kyoto machiya stays', 'Higashiyama, Kyoto, Japan', null, 3),
    ],
  }),
];

const normalize = (value = '') =>
  value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

export const getDestinationBySlug = (slug) =>
  DESTINATIONS.find((destination) => destination.slug === slug) || null;

export const getDestinationByAlias = (slug) =>
  DESTINATIONS.find((destination) => destination.aliases.includes(slug)) || null;

export const getDestinationForCatalogue = (catalogueDestination) =>
  DESTINATIONS.find(
    (destination) =>
      destination.backendSlug === catalogueDestination?.slug ||
      destination.slug === catalogueDestination?.slug
  ) || null;

export const searchDestinations = (query, limit = 6) => {
  const term = normalize(query.trim());
  if (!term) return [];
  return DESTINATIONS.map((destination) => {
    const name = normalize(destination.name);
    const haystack = normalize(
      [destination.country, destination.region, ...destination.categories, ...destination.styles].join(' ')
    );
    let score = 0;
    if (name.startsWith(term)) score = 3;
    else if (name.includes(term)) score = 2;
    else if (haystack.includes(term)) score = 1;
    return { destination, score };
  })
    .filter((row) => row.score > 0)
    .sort((a, b) => b.score - a.score || a.destination.name.localeCompare(b.destination.name))
    .slice(0, limit)
    .map((row) => row.destination);
};

export const getSimilarDestinations = (destination, limit = 3) =>
  DESTINATIONS.filter((candidate) => candidate.slug !== destination.slug)
    .map((candidate) => ({
      candidate,
      score:
        candidate.categories.filter((item) => destination.categories.includes(item)).length * 2 +
        candidate.styles.filter((item) => destination.styles.includes(item)).length +
        (candidate.continent === destination.continent ? 1 : 0),
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((row) => row.candidate);

// Adapts a destination created in the admin catalogue to the same template shape.
export const fromCatalogueDestination = (record) => ({
  slug: record.slug,
  aliases: [],
  backendSlug: record.slug,
  name: record.name,
  country: record.country,
  region: record.region || '',
  continent: '',
  coordinates: record.coordinates,
  heroImage: record.heroImage,
  gallery: record.gallery || [],
  photoNote: '',
  categories: record.tags || [],
  styles: [],
  featured: Boolean(record.featured),
  popular: false,
  annotation: 'new in the journal',
  tagline: record.tagline || '',
  intro: record.tagline || record.description,
  overview: [record.description, ...(record.longDescription || '').split('\n').filter(Boolean)],
  facts: {
    location: [record.region, record.country].filter(Boolean).join(', '),
    bestTime: record.bestSeason || 'To be confirmed',
    duration: 'To be confirmed',
    climate: 'To be confirmed',
  },
  travel: { overview: '', airport: '' },
  attractions: [],
  experiences: [],
  stays: [],
  itinerary: [],
  postcard: { from: record.name, message: record.description },
  content: { status: 'catalogue', note: 'Catalogue record from the Voyager admin dashboard.' },
});
