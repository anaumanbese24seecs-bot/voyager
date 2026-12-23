import mongoose from 'mongoose';
import { connectDB, disconnectDB, redactUri } from '../config/db.js';
import { env } from '../config/env.js';
import User from '../models/User.js';
import Destination from '../models/Destination.js';
import Resort from '../models/Resort.js';
import SpaService from '../models/SpaService.js';
import Activity from '../models/Activity.js';
import Place from '../models/Place.js';
import Guide from '../models/Guide.js';
import Trip from '../models/Trip.js';
import Booking from '../models/Booking.js';
import ItineraryItem from '../models/ItineraryItem.js';
import Review from '../models/Review.js';
import Notification from '../models/Notification.js';
import PushSubscription from '../models/PushSubscription.js';
import DepartureEstimate from '../models/DepartureEstimate.js';
import ContactMessage from '../models/ContactMessage.js';
import { recalculateTargetRating } from '../services/ratingService.js';

const at = (daysFromNow, hour = 0) => {
  const d = new Date();
  d.setUTCHours(hour, 0, 0, 0);
  d.setUTCDate(d.getUTCDate() + daysFromNow);
  return d;
};

const opening = (opens, closes) => [0, 1, 2, 3, 4, 5, 6].map((dayOfWeek) => ({
  dayOfWeek,
  opens,
  closes,
  closed: false,
}));

// Every collection the seed wipes, rebuilds and reports on.
const MODELS = [
  User,
  Destination,
  Resort,
  SpaService,
  Activity,
  Place,
  Guide,
  Trip,
  Booking,
  ItineraryItem,
  Review,
  Notification,
  PushSubscription,
  DepartureEstimate,
  ContactMessage,
];

const run = async () => {
  // The seed deletes everything first, so never let it touch a production database.
  if (env.nodeEnv === 'production') {
    throw new Error('Refusing to seed: NODE_ENV is "production". The seed deletes all Voyager data.');
  }
  // This also protects MongoDB Atlas when the script is run from a developer's computer.
  if (!/^mongodb:\/\/(127\.0\.0\.1|localhost|\[::1\])(:\d+)?\//.test(env.mongoUri)) {
    throw new Error('Refusing to seed: this script wipes data and only runs on a local database. Use "npm run seed:demo" instead.');
  }
  console.log(`Seeding ${redactUri(env.mongoUri)} - all Voyager collections in this database will be wiped.`);
  await connectDB(env.mongoUri);
  console.log('Clearing existing Voyager collections...');
  await Promise.all(MODELS.map((Model) => Model.deleteMany({})));

  // Wait for indexes (including unique ones such as User.email) to exist before inserting.
  console.log('Building indexes...');
  await Promise.all(MODELS.map((Model) => Model.init()));

  console.log('Creating demo accounts...');
  const admin = new User({
    name: 'Voyager Admin',
    email: 'admin@voyager.example',
    phone: '+92 308 8806651',
    role: 'admin',
    travelPreferences: {
      interests: ['Wellness', 'Nature'],
      dietary: [],
      alertChannels: { inApp: true, calendar: true, whatsapp: false, email: true },
    },
  });
  await admin.setPassword('Admin123!');
  await admin.save();

  const traveler = new User({
    name: 'Sara Ahmed',
    email: 'traveler@voyager.example',
    phone: '+92 300 1234567',
    whatsappNumber: '+92 300 1234567',
    role: 'user',
    bio: 'Solo traveller, slow mornings, mountain air and a good cup of chai.',
    budgetPreference: { min: 60000, max: 120000, currency: 'PKR' },
    travelPreferences: {
      interests: ['Spa', 'Hiking', 'Mindful dining', 'Photography'],
      dietary: ['Halal', 'Vegetarian'],
      travelStyle: 'slow',
      wellnessGoals: ['Relaxation', 'Detox', 'Fitness'],
      alertChannels: { inApp: true, calendar: true, whatsapp: true, email: true, browserPush: false },
    },
    notificationPreferences: {
      bookingReminders: true,
      itineraryReminders: true,
      departureReminders: true,
      marketing: false,
    },
  });
  await traveler.setPassword('Traveler123!');
  await traveler.save();

  console.log('Creating destinations...');
  const [amalfi, hunza, greece, bali] = await Destination.create([
    {
      name: 'The Amalfi Coast',
      slug: 'amalfi-coast',
      country: 'Italy',
      region: 'Campania',
      tagline: 'Cliffside wellness retreats and seaside dining.',
      description:
        'Cliffside wellness retreats and seaside dining, photographed with the warmth of a travel journal.',
      longDescription:
        'The Amalfi Coast is a slow traveller’s dream: lemon groves above the sea, pale villages stacked into the cliffs and long lunches that turn into sunset walks. Voyager’s coastal programme pairs restorative spa rituals with boat-free coastal hikes, family-run trattorias and quiet terraces where the only appointment is the light.',
      heroImage: '/images/amalfi-coast.jpg',
      gallery: ['/images/amalfi-coast.jpg', '/images/guide-amalfi.jpg', '/images/resort-amalfi.jpg'],
      bestSeason: 'May – October',
      fromPricePKR: 85000,
      coordinates: { lat: 40.6333, lng: 14.6029 },
      tags: ['Coastal', 'Spa', 'Dining', 'Hiking'],
      featured: true,
      ratingAverage: 4.8,
      ratingCount: 1,
    },
    {
      name: 'Hunza Valley',
      slug: 'hunza-valley',
      country: 'Pakistan',
      region: 'Gilgit-Baltistan',
      tagline: 'Mountain serenity and northern hospitality.',
      description: 'Mountain serenity and northern hospitality, a short flight from the everyday.',
      longDescription:
        'Hunza rewards travellers who take their time. Apricot orchards, glacial rivers and 7,000-metre peaks frame a valley where hospitality is a craft. Days begin with yoga on a garden terrace, continue along old irrigation channels and end around a shared table of chapshuro and seasonal apricot cake.',
      heroImage: '/images/hunza-valley.jpg',
      gallery: ['/images/hunza-valley.jpg', '/images/guide-hunza.jpg', '/images/resort-hunza.jpg'],
      bestSeason: 'April – October',
      fromPricePKR: 62000,
      coordinates: { lat: 36.3167, lng: 74.65 },
      tags: ['Mountains', 'Wellness', 'Hiking', 'Culture'],
      featured: true,
      ratingAverage: 4.6,
      ratingCount: 1,
    },
    {
      name: 'Greek Islands',
      slug: 'greek-islands',
      country: 'Greece',
      region: 'Cyclades',
      tagline: 'Whitewashed streets and tranquil seas.',
      description: 'Whitewashed streets and tranquil seas for a quietly sunlit reset.',
      longDescription:
        'The Cyclades are best read slowly: a morning swim, a shaded courtyard, a path along the caldera before the day heats up. Voyager’s island journal leans into the quiet hours with sunrise movement, small tavernas and long views over the Aegean.',
      heroImage: '/images/greek-islands.jpg',
      gallery: ['/images/greek-islands.jpg', '/images/resort-greece.jpg', '/images/guide-greece.jpg'],
      bestSeason: 'April – June · September – October',
      fromPricePKR: 94000,
      coordinates: { lat: 36.3932, lng: 25.4615 },
      tags: ['Islands', 'Sea', 'Wellness', 'Slow travel'],
      featured: true,
      ratingAverage: 4.7,
      ratingCount: 0,
    },
    {
      name: 'Ubud, Bali',
      slug: 'ubud-bali',
      country: 'Indonesia',
      region: 'Ubud',
      tagline: 'Jungle gardens, temple mornings and restorative rituals.',
      description: 'Jungle gardens and restorative rituals in the cultural heart of Bali.',
      longDescription:
        'Ubud is a green pause. Rice terraces fold into river valleys, temple bells mark the morning and the scent of frangipani follows every walk. The Voyager programme centres on breathwork, plant-forward dining and gentle exploration rather than a packed checklist.',
      heroImage: '/images/bali-ubud.jpg',
      gallery: ['/images/bali-ubud.jpg', '/images/resort-bali.jpg'],
      bestSeason: 'May – September',
      fromPricePKR: 78000,
      coordinates: { lat: -8.5069, lng: 115.2625 },
      tags: ['Jungle', 'Wellness', 'Culture', 'Vegetarian'],
      featured: false,
      ratingAverage: 0,
      ratingCount: 0,
    },
  ]);

  console.log('Creating resorts...');
  const [casaVoyager, hunzaLodge, aegeanRetreat, ubudSanctuary] = await Resort.create([
    {
      name: 'Casa Voyager Amalfi',
      slug: 'casa-voyager-amalfi',
      destination: amalfi._id,
      shortDescription: 'A restored cliffside villa with a sea-facing spa and lemon terraces.',
      description:
        'Casa Voyager Amalfi is a 14-room restored villa above the coast road. Rooms open onto a shared lemon terrace, the spa is carved into the hillside and breakfast is a long, unfussy affair of fruit, bread and espresso. The house style is warm plaster, local ceramics and quiet corners for reading.',
      address: 'Via Costiera 14, Amalfi, Italy',
      coordinates: { lat: 40.634, lng: 14.603 },
      images: ['/images/resort-amalfi.jpg', '/images/amalfi-coast.jpg', '/images/spa-pool.jpg'],
      amenities: ['Sea view', 'Spa', 'Pool', 'Breakfast', 'Wi-Fi', 'Air conditioning', 'Terrace'],
      pricePerNight: 34000,
      roomsAvailable: 12,
      maxGuests: 2,
      featured: true,
      ratingAverage: 4.8,
      ratingCount: 0,
    },
    {
      name: 'Hunza Serenity Lodge',
      slug: 'hunza-serenity-lodge',
      destination: hunza._id,
      shortDescription: 'A stone-and-timber lodge with mountain views and a garden spa.',
      description:
        'Hunza Serenity Lodge sits above an apricot orchard with uninterrupted views of Rakaposhi. The lodge runs on slow hospitality: a shared breakfast table, a small garden spa, guided walks from the door and fires lit when the evening turns cool. It is the base for Voyager’s Pakistan Wellness Retreat.',
      address: 'Duikar Road, Karimabad, Hunza, Pakistan',
      coordinates: { lat: 36.318, lng: 74.657 },
      images: ['/images/resort-hunza.jpg', '/images/hunza-valley.jpg', '/images/guide-hunza.jpg'],
      amenities: ['Mountain view', 'Spa', 'Breakfast', 'Fireplace', 'Wi-Fi', 'Guided hikes', 'Garden'],
      pricePerNight: 18500,
      roomsAvailable: 10,
      maxGuests: 2,
      featured: true,
      ratingAverage: 4.7,
      ratingCount: 1,
    },
    {
      name: 'Aegean Blue Retreat',
      slug: 'aegean-blue-retreat',
      destination: greece._id,
      shortDescription: 'Whitewashed suites, a caldera pool and sunrise movement sessions.',
      description:
        'Aegean Blue Retreat is a small collection of whitewashed suites on the quieter side of the caldera. Breakfast is served on individual terraces, the pool opens early for sunrise movement and the spa uses sea salt, olive oil and local herbs. Evenings are deliberately unscheduled.',
      address: 'Caldera Path, Santorini, Greece',
      coordinates: { lat: 36.395, lng: 25.463 },
      images: ['/images/resort-greece.jpg', '/images/greek-islands.jpg'],
      amenities: ['Sea view', 'Pool', 'Spa', 'Breakfast', 'Wi-Fi', 'Sunrise yoga'],
      pricePerNight: 29000,
      roomsAvailable: 9,
      maxGuests: 2,
      featured: true,
      ratingAverage: 4.7,
      ratingCount: 0,
    },
    {
      name: 'Ubud Garden Sanctuary',
      slug: 'ubud-garden-sanctuary',
      destination: bali._id,
      shortDescription: 'A garden hideaway for breathwork, plant-forward food and river walks.',
      description:
        'Ubud Garden Sanctuary is built around a mature garden and a spring-fed pool. Mornings begin with breathwork on the pavilion, meals are largely plant-forward and the surrounding rice-field paths are mapped for gentle, self-guided walks.',
      address: 'Jalan Raya Sanggingan, Ubud, Bali',
      coordinates: { lat: -8.507, lng: 115.263 },
      images: ['/images/resort-bali.jpg', '/images/bali-ubud.jpg'],
      amenities: ['Garden', 'Pool', 'Spa', 'Vegetarian menu', 'Wi-Fi', 'Yoga pavilion'],
      pricePerNight: 22000,
      roomsAvailable: 8,
      maxGuests: 2,
      featured: false,
      ratingAverage: 0,
      ratingCount: 0,
    },
  ]);

  console.log('Creating spa and wellness services...');
  const [aromatherapy, deepTissue, saltGlow, sunriseYoga, meditation, hammam] = await SpaService.create([
    {
      name: 'Aromatherapy Massage',
      slug: 'aromatherapy-massage',
      category: 'Spa',
      description:
        'A slow, full-body massage with a blend of rosemary, lavender and sweet orange oils. The treatment is designed to settle the nervous system after travel, with warmed towels and a quiet room overlooking the garden.',
      shortDescription: '60 minutes of coastal calm in Spa Wing A.',
      durationMinutes: 60,
      price: 4500,
      location: 'Spa Wing A',
      image: '/images/aromatherapymassage.jpg',
      gallery: ['/images/aromatherapymassage.jpg', '/images/spa-treatment.jpg'],
      benefits: ['Deep relaxation', 'Improved sleep', 'Muscle tension relief'],
      includes: ['Consultation', 'Herbal tea', 'Rest room access'],
      destination: hunza._id,
      resort: hunzaLodge._id,
      slotTimes: ['09:00', '11:00', '14:00', '16:00'],
      availableDays: [0, 1, 2, 3, 4, 5, 6],
      capacityPerSlot: 2,
      featured: true,
      ratingAverage: 4.8,
      ratingCount: 1,
    },
    {
      name: 'Deep Tissue Massage',
      slug: 'deep-tissue-massage',
      category: 'Spa',
      description:
        'Focused bodywork for walkers and hikers. Slow pressure, targeted work on the shoulders, hips and calves, and a warm arnica compress to finish.',
      shortDescription: '75 minutes of focused bodywork in Spa Wing B.',
      durationMinutes: 75,
      price: 6500,
      location: 'Spa Wing B',
      image: '/images/spa-treatment.jpg',
      gallery: ['/images/spa-treatment.jpg'],
      benefits: ['Relieves deep tension', 'Supports recovery', 'Improves mobility'],
      includes: ['Consultation', 'Arnica compress', 'Herbal tea'],
      destination: amalfi._id,
      resort: casaVoyager._id,
      slotTimes: ['10:00', '12:00', '15:00', '17:00'],
      availableDays: [0, 1, 2, 3, 4, 5, 6],
      capacityPerSlot: 1,
      featured: false,
      ratingAverage: 0,
      ratingCount: 0,
    },
    {
      name: 'Coastal Salt Glow Ritual',
      slug: 'coastal-salt-glow-ritual',
      category: 'Spa',
      description:
        'A sea-salt exfoliation followed by a warm oil massage and a quiet rest. The ritual uses locally harvested salt, lemon verbena and olive oil.',
      shortDescription: '50 minutes of sea-salt exfoliation and warm oil.',
      durationMinutes: 50,
      price: 5200,
      location: 'Sea Room',
      image: '/images/spa-pool.jpg',
      gallery: ['/images/spa-pool.jpg'],
      benefits: ['Smoother skin', 'Circulation', 'A sunlit reset'],
      includes: ['Sea-salt scrub', 'Warm oil massage', 'Rest room'],
      destination: amalfi._id,
      resort: casaVoyager._id,
      slotTimes: ['09:00', '11:30', '14:30', '17:00'],
      availableDays: [0, 1, 2, 3, 4, 5, 6],
      capacityPerSlot: 2,
      featured: true,
      ratingAverage: 0,
      ratingCount: 0,
    },
    {
      name: 'Sunrise Yoga Session',
      slug: 'sunrise-yoga-session',
      category: 'Wellness',
      description:
        'A gentle vinyasa and breathing session on the Garden Terrace as the valley wakes. Mats, blankets and chai are provided. Suitable for complete beginners.',
      shortDescription: '45 minutes on the Garden Terrace at dawn.',
      durationMinutes: 45,
      price: 2200,
      location: 'Garden Terrace',
      image: '/images/sunriseyogasession.jpg',
      gallery: ['/images/sunriseyogasession.jpg'],
      benefits: ['Mobility', 'Calm focus', 'Mountain air'],
      includes: ['Mat and blanket', 'Chai', 'Guided breathing'],
      destination: hunza._id,
      resort: hunzaLodge._id,
      slotTimes: ['08:00', '10:00'],
      availableDays: [0, 1, 2, 3, 4, 5, 6],
      capacityPerSlot: 6,
      featured: true,
      ratingAverage: 4.6,
      ratingCount: 0,
    },
    {
      name: 'Meditation & Breathwork',
      slug: 'meditation-breathwork',
      category: 'Wellness',
      description:
        'A guided hour of slow breathing and seated meditation in the garden pavilion. No experience is needed; the session is designed to be gentle and practical.',
      shortDescription: 'A quiet hour in the garden pavilion.',
      durationMinutes: 60,
      price: 2800,
      location: 'Garden Pavilion',
      image: '/images/meditation.jpg',
      gallery: ['/images/meditation.jpg'],
      benefits: ['Reduced stress', 'Better focus', 'Restful sleep'],
      includes: ['Guided session', 'Cushions', 'Herbal tea'],
      destination: bali._id,
      resort: ubudSanctuary._id,
      slotTimes: ['07:00', '09:00', '17:00'],
      availableDays: [0, 1, 2, 3, 4, 5, 6],
      capacityPerSlot: 8,
      featured: false,
      ratingAverage: 0,
      ratingCount: 0,
    },
    {
      name: 'Thermal Hammam Journey',
      slug: 'thermal-hammam-journey',
      category: 'Spa',
      description:
        'A traditional hammam sequence of heat, steam, black-soap cleanse and cool rinse, finished with a small glass of mint tea.',
      shortDescription: '90 minutes of heat, steam and cool rinse.',
      durationMinutes: 90,
      price: 7200,
      location: 'Thermal Suite',
      image: '/images/hammam.jpg',
      gallery: ['/images/hammam.jpg'],
      benefits: ['Deep warmth', 'Skin cleanse', 'Full-body reset'],
      includes: ['Hammam ritual', 'Black soap', 'Mint tea'],
      destination: greece._id,
      resort: aegeanRetreat._id,
      slotTimes: ['10:00', '13:00', '16:00'],
      availableDays: [0, 1, 2, 3, 4, 5, 6],
      capacityPerSlot: 3,
      featured: false,
      ratingAverage: 0,
      ratingCount: 0,
    },
  ]);

  console.log('Creating activities...');
  const [dining, natureWalk, sunsetHike, kayak, cooking, soundHealing] = await Activity.create([
    {
      name: 'Wellness Dining Experience',
      slug: 'wellness-dining-experience',
      category: 'Dining',
      description:
        'A seasonal set dinner at the Terrace Restaurant: clear soups, orchard salads, slow-cooked lentils and a small apricot dessert. Vegetarian and halal menus are available when requested at booking.',
      shortDescription: 'Dinner at the Terrace Restaurant overlooking the valley.',
      durationMinutes: 90,
      price: 3800,
      location: 'Terrace Restaurant',
      image: '/images/dining.jpg',
      gallery: ['/images/dining.jpg'],
      includes: ['Three-course dinner', 'Herbal infusion', 'Terrace seating'],
      difficulty: 'Not applicable',
      destination: hunza._id,
      resort: hunzaLodge._id,
      coordinates: { lat: 36.318, lng: 74.657 },
      slotTimes: ['18:00', '19:00'],
      capacityPerSlot: 12,
      featured: true,
      ratingAverage: 4.5,
      ratingCount: 0,
    },
    {
      name: 'Guided Nature Walk',
      slug: 'guided-nature-walk',
      category: 'Activity',
      description:
        'A two-hour walk along old irrigation channels and the lower Mountain Trail with a local guide. The pace is gentle, with plenty of stops for photographs, birds and questions.',
      shortDescription: '2 hours along the Mountain Trail with a local guide.',
      durationMinutes: 120,
      price: 1500,
      location: 'Mountain Trail',
      image: '/images/hiking.jpg',
      gallery: ['/images/hiking.jpg', '/images/guide-hunza.jpg'],
      includes: ['Local guide', 'Water refill', 'Walking poles on request'],
      difficulty: 'Easy',
      destination: hunza._id,
      resort: hunzaLodge._id,
      coordinates: { lat: 36.306, lng: 74.641 },
      slotTimes: ['08:00', '10:00', '14:00'],
      capacityPerSlot: 8,
      featured: true,
      ratingAverage: 4.9,
      ratingCount: 0,
    },
    {
      name: 'Cliffside Sunset Hike',
      slug: 'cliffside-sunset-hike',
      category: 'Activity',
      description:
        'A guided late-afternoon climb to a coastal viewpoint, timed for the last light. Expect stone steps, a steady ascent and a slow walk back with head torches.',
      shortDescription: 'A guided climb to a coastal viewpoint at last light.',
      durationMinutes: 150,
      price: 2500,
      location: 'Path of the Gods trailhead',
      image: '/images/sunset-hike.jpg',
      gallery: ['/images/sunset-hike.jpg', '/images/amalfi-coast.jpg'],
      includes: ['Guide', 'Head torch', 'Water'],
      difficulty: 'Moderate',
      destination: amalfi._id,
      resort: casaVoyager._id,
      coordinates: { lat: 40.628, lng: 14.589 },
      slotTimes: ['16:00'],
      capacityPerSlot: 10,
      featured: true,
      ratingAverage: 0,
      ratingCount: 0,
    },
    {
      name: 'Kayak & Coastal Picnic',
      slug: 'kayak-coastal-picnic',
      category: 'Activity',
      description:
        'A relaxed paddle along a sheltered stretch of coast with a swim stop and a packed picnic of local bread, cheese, olives and fruit.',
      shortDescription: 'A gentle paddle, a swim and a coastal picnic.',
      durationMinutes: 180,
      price: 4800,
      location: 'Aegean shoreline',
      image: '/images/kayak.jpg',
      gallery: ['/images/kayak.jpg', '/images/greek-islands.jpg'],
      includes: ['Kayak and buoyancy aid', 'Guide', 'Picnic'],
      difficulty: 'Moderate',
      destination: greece._id,
      resort: aegeanRetreat._id,
      coordinates: { lat: 36.39, lng: 25.46 },
      slotTimes: ['09:00', '14:00'],
      capacityPerSlot: 6,
      featured: false,
      ratingAverage: 0,
      ratingCount: 0,
    },
    {
      name: 'Farm-to-Table Cooking Class',
      slug: 'farm-to-table-cooking-class',
      category: 'Dining',
      description:
        'A hands-on morning in the kitchen garden and then at the stove: pasta by hand, a seasonal vegetable dish and a simple lemon dessert. Lunch is what you make.',
      shortDescription: 'Cook a coastal lunch from the kitchen garden.',
      durationMinutes: 180,
      price: 5500,
      location: 'Casa Voyager kitchen garden',
      image: '/images/cooking-class.jpg',
      gallery: ['/images/cooking-class.jpg'],
      includes: ['Market basket', 'Apron', 'Lunch with wine or juice'],
      difficulty: 'Easy',
      destination: amalfi._id,
      resort: casaVoyager._id,
      coordinates: { lat: 40.634, lng: 14.603 },
      slotTimes: ['10:00'],
      capacityPerSlot: 8,
      featured: false,
      ratingAverage: 0,
      ratingCount: 0,
    },
    {
      name: 'Sound Healing Evening',
      slug: 'sound-healing-evening',
      category: 'Wellness',
      description:
        'A lying-down sound session with singing bowls, gongs and gentle guided rest. Blankets and bolsters are provided; bring nothing but comfortable clothing.',
      shortDescription: 'An hour of guided rest with singing bowls.',
      durationMinutes: 60,
      price: 3000,
      location: 'Garden Pavilion',
      image: '/images/sound-healing.jpg',
      gallery: ['/images/sound-healing.jpg'],
      includes: ['Bolsters and blankets', 'Guided rest', 'Tea'],
      difficulty: 'Not applicable',
      destination: bali._id,
      resort: ubudSanctuary._id,
      coordinates: { lat: -8.507, lng: 115.263 },
      slotTimes: ['18:00'],
      capacityPerSlot: 12,
      featured: false,
      ratingAverage: 0,
      ratingCount: 0,
    },
  ]);

  console.log('Creating travel guides...');
  await Guide.create([
    {
      title: 'A Slow Morning on the Amalfi Coast',
      slug: 'slow-morning-amalfi-coast',
      excerpt:
        'The coast is best before the buses arrive. A journal of lemon terraces, a quiet swim and the long walk back for lunch.',
      content:
        'The first ferry has not yet rounded the headland when the coast feels like a private garden. Start with the path above the village, where the air still holds the night and the lemon terraces are in shade.\n\nWear shoes with grip. The steps are old, uneven and occasionally interrupted by a cat who has decided this is the best place in the world to sleep. The route is not a race; stop where the view opens and let the morning do its work.\n\nBy ten, the harbour is busy. That is the moment to turn inland for a second coffee, a slice of lemon cake and a long read under the pergola. Save the sea for late afternoon, when the light turns the cliffs the colour of apricot skin.\n\nVoyager’s note: pair this walk with the Coastal Salt Glow Ritual the following morning, and leave the rest of the day unscheduled.',
      coverImage: '/images/guide-amalfi.jpg',
      destination: amalfi._id,
      author: 'Rabia Ashfaq',
      tags: ['Amalfi', 'Slow travel', 'Walking'],
      readMinutes: 4,
      publishedAt: at(-28, 9),
    },
    {
      title: 'Hunza in October: A Packing Journal',
      slug: 'hunza-october-packing-journal',
      excerpt:
        'Layers, a refillable bottle and one good jumper. What actually earns its place in a week in the mountains.',
      content:
        'Hunza in October is a lesson in light. The poplars turn gold, the apricot leaves fall early and the first snow sits high on Rakaposhi without yet reaching the valley floor. Mornings are cold; afternoons can be warm enough for a T-shirt in the sun.\n\nPack three thin layers rather than one thick coat. A merino base, a fleece or light down jacket and a windproof shell will cover almost every hour of the day. Add a scarf for the shaded garden terrace and a hat for the walk back after sunset.\n\nBring a refillable bottle. The lodge filters water and the walks are longer than they look on the map. Shoes should be broken in; the old irrigation channels are flat but the stone underfoot is polished by centuries of use.\n\nLeave space for apricot kernels, dried mulberries and a small jar of walnut oil. You will not regret it.',
      coverImage: '/images/guide-hunza.jpg',
      destination: hunza._id,
      author: 'Amina Nauman',
      tags: ['Hunza', 'Packing', 'Mountains'],
      readMinutes: 5,
      publishedAt: at(-18, 10),
    },
    {
      title: 'Eating Well in the Cyclades',
      slug: 'eating-well-cyclades',
      excerpt:
        'How to find the small tavernas, order the things that are actually local and leave room for the afternoon swim.',
      content:
        'The best meals in the Cyclades are rarely the most photographed. Look for a short menu, a handwritten board and tables that are half full at three in the afternoon. A good taverna will tell you what came in that morning rather than recite a list of forty dishes.\n\nStart with whatever is pickled or grilled simply: octopus, small fish, a plate of wild greens. Ask for the local cheese and whatever beans are on the stove. If there is a village wine by the carafe, order it.\n\nDietary notes: Greek kitchens are generally generous with olive oil and vegetables, but fish stock and meat broth can appear in unexpected places. Say what you need clearly and early. Most places will adapt a dish rather than let you go hungry.\n\nFinish with fruit and a coffee, then walk somewhere with a view. The island will do the rest.',
      coverImage: '/images/guide-greece.jpg',
      destination: greece._id,
      author: 'Mahnoor Amjad',
      tags: ['Greece', 'Dining', 'Vegetarian'],
      readMinutes: 4,
      publishedAt: at(-8, 8),
    },
  ]);

  console.log('Creating demonstration places...');
  await Place.create([
    {
      name: 'Duiker Viewpoint Café',
      category: 'cafe',
      destination: hunza._id,
      coordinates: { lat: 36.303, lng: 74.639 },
      address: 'Duikar Road, Karimabad, Hunza',
      website: 'https://example.com/duiker-cafe',
      phone: '+92 300 0000001',
      cuisine: ['Cafe', 'Pakistani'],
      dietary: ['Halal', 'Vegetarian'],
      averageCost: 1200,
      priceLevel: 1,
      ratingValue: 4.7,
      ratingCount: 84,
      openingHours: 'Mo-Su 08:00-20:00',
      openingHoursSpecification: opening('08:00', '20:00'),
      image: '/images/dining.jpg',
      description:
        'A demonstration café record used by the Voyager project. The view is the point: apricot orchards, the valley floor and a slow pot of chai.',
      source: 'demo',
      isDemo: true,
    },
    {
      name: 'Hunza Heritage Kitchen',
      category: 'restaurant',
      destination: hunza._id,
      coordinates: { lat: 36.322, lng: 74.654 },
      address: 'Karimabad Bazaar, Hunza',
      phone: '+92 300 0000002',
      cuisine: ['Pakistani', 'Gilgiti'],
      dietary: ['Halal', 'Vegetarian'],
      averageCost: 2200,
      priceLevel: 2,
      ratingValue: 4.5,
      ratingCount: 63,
      openingHours: 'Mo-Su 12:00-22:00',
      openingHoursSpecification: opening('12:00', '22:00'),
      image: '/images/cooking-class.jpg',
      description:
        'A demonstration restaurant record. Family recipes, seasonal vegetables and a short menu that changes with the market.',
      source: 'demo',
      isDemo: true,
    },
    {
      name: 'Eagle’s Nest Viewpoint',
      category: 'hiking',
      destination: hunza._id,
      coordinates: { lat: 36.285, lng: 74.635 },
      address: 'Duikar, Hunza',
      cuisine: [],
      dietary: [],
      averageCost: 0,
      priceLevel: null,
      ratingValue: 4.8,
      ratingCount: 112,
      openingHours: 'Mo-Su 05:00-21:00',
      openingHoursSpecification: opening('05:00', '21:00'),
      image: '/images/sunset-hike.jpg',
      description:
        'A demonstration viewpoint record. The classic sunrise and sunset viewpoint above Karimabad; arrive early for the best light.',
      source: 'demo',
      isDemo: true,
    },
    {
      name: 'Karimabad Central Park',
      category: 'park',
      destination: hunza._id,
      coordinates: { lat: 36.327, lng: 74.66 },
      address: 'Karimabad, Hunza',
      dietary: [],
      cuisine: [],
      averageCost: 0,
      ratingValue: 4.3,
      ratingCount: 39,
      openingHours: 'Mo-Su 07:00-20:00',
      openingHoursSpecification: opening('07:00', '20:00'),
      image: '/images/hunza-valley.jpg',
      description:
        'A demonstration park record. Shaded paths and benches in the centre of Karimabad, useful for a quiet hour between activities.',
      source: 'demo',
      isDemo: true,
    },
    {
      name: 'Altit Fort',
      category: 'attraction',
      destination: hunza._id,
      coordinates: { lat: 36.318, lng: 74.676 },
      address: 'Altit, Hunza',
      cuisine: [],
      dietary: [],
      averageCost: 800,
      ratingValue: 4.7,
      ratingCount: 146,
      openingHours: 'Mo-Su 09:00-17:00',
      openingHoursSpecification: opening('09:00', '17:00'),
      image: '/images/guide-hunza.jpg',
      description:
        'A demonstration attraction record. A restored fort above the river with a small museum and garden. Entry price is sample data.',
      source: 'demo',
      isDemo: true,
    },
    {
      name: 'Cliffside Trattoria',
      category: 'restaurant',
      destination: amalfi._id,
      coordinates: { lat: 40.628, lng: 14.598 },
      address: 'Via Marina, Amalfi',
      website: 'https://example.com/cliffside-trattoria',
      cuisine: ['Italian', 'Seafood'],
      dietary: ['Vegetarian'],
      averageCost: 4500,
      priceLevel: 3,
      ratingValue: 4.6,
      ratingCount: 97,
      openingHours: 'Tu-Su 12:30-22:30',
      openingHoursSpecification: [0, 2, 3, 4, 5, 6].map((dayOfWeek) => ({ dayOfWeek, opens: '12:30', closes: '22:30', closed: false })),
      image: '/images/dining.jpg',
      description:
        'A demonstration restaurant record. A short coastal menu, a shaded terrace and a lemon granita worth the walk.',
      source: 'demo',
      isDemo: true,
    },
    {
      name: 'Marina Paper Coffee',
      category: 'cafe',
      destination: amalfi._id,
      coordinates: { lat: 40.632, lng: 14.612 },
      address: 'Harbour Steps, Amalfi',
      cuisine: ['Cafe', 'Italian'],
      dietary: ['Vegetarian', 'Vegan'],
      averageCost: 1500,
      priceLevel: 2,
      ratingValue: 4.4,
      ratingCount: 51,
      openingHours: 'Mo-Su 07:00-18:00',
      openingHoursSpecification: opening('07:00', '18:00'),
      image: '/images/guide-amalfi.jpg',
      description:
        'A demonstration café record. Espresso, paperbacks and a harbour-facing window; a good place to wait out a passing shower.',
      source: 'demo',
      isDemo: true,
    },
    {
      name: 'Path of the Gods Trailhead',
      category: 'hiking',
      destination: amalfi._id,
      coordinates: { lat: 40.628, lng: 14.589 },
      address: 'Bomerano, Agerola',
      cuisine: [],
      dietary: [],
      averageCost: 0,
      ratingValue: 4.9,
      ratingCount: 204,
      openingHours: 'Mo-Su 06:00-19:00',
      openingHoursSpecification: opening('06:00', '19:00'),
      image: '/images/sunset-hike.jpg',
      description:
        'A demonstration hiking record. The classic high coastal path; start early, carry water and do not attempt it in heat.',
      source: 'demo',
      isDemo: true,
    },
    {
      name: 'Villa Rufolo Gardens',
      category: 'attraction',
      destination: amalfi._id,
      coordinates: { lat: 40.648, lng: 14.611 },
      address: 'Piazza Duomo, Ravello',
      cuisine: [],
      dietary: [],
      averageCost: 1000,
      ratingValue: 4.8,
      ratingCount: 173,
      openingHours: 'Mo-Su 09:00-18:00',
      openingHoursSpecification: opening('09:00', '18:00'),
      image: '/images/amalfi-coast.jpg',
      description:
        'A demonstration attraction record. Terraced gardens above Ravello with a famous view and a small concert programme in summer.',
      source: 'demo',
      isDemo: true,
    },
    {
      name: 'Aegean Terrace Taverna',
      category: 'restaurant',
      destination: greece._id,
      coordinates: { lat: 36.394, lng: 25.462 },
      address: 'Caldera Path, Santorini',
      cuisine: ['Greek', 'Mediterranean'],
      dietary: ['Vegetarian', 'Vegan'],
      averageCost: 3800,
      priceLevel: 3,
      ratingValue: 4.7,
      ratingCount: 88,
      openingHours: 'Mo-Su 12:00-23:00',
      openingHoursSpecification: opening('12:00', '23:00'),
      image: '/images/guide-greece.jpg',
      description:
        'A demonstration taverna record. Grilled vegetables, village salad, a carafe of white wine and a long view over the caldera.',
      source: 'demo',
      isDemo: true,
    },
    {
      name: 'Caldera Sunset Café',
      category: 'cafe',
      destination: greece._id,
      coordinates: { lat: 36.392, lng: 25.455 },
      address: 'Oia, Santorini',
      cuisine: ['Cafe', 'Greek'],
      dietary: ['Vegetarian'],
      averageCost: 1800,
      priceLevel: 2,
      ratingValue: 4.6,
      ratingCount: 74,
      openingHours: 'Mo-Su 08:00-21:00',
      openingHoursSpecification: opening('08:00', '21:00'),
      image: '/images/greek-islands.jpg',
      description:
        'A demonstration café record. Come early for a seat; stay for the light and a slice of orange cake.',
      source: 'demo',
      isDemo: true,
    },
    {
      name: 'Santorini Coastal Path',
      category: 'hiking',
      destination: greece._id,
      coordinates: { lat: 36.45, lng: 25.43 },
      address: 'Fira to Oia, Santorini',
      cuisine: [],
      dietary: [],
      averageCost: 0,
      ratingValue: 4.9,
      ratingCount: 162,
      openingHours: 'Mo-Su 05:00-20:00',
      openingHoursSpecification: opening('05:00', '20:00'),
      image: '/images/guide-greece.jpg',
      description:
        'A demonstration hiking record. The cliff path between Fira and Oia; start early and carry more water than you think.',
      source: 'demo',
      isDemo: true,
    },
    {
      name: 'Ubud Garden Table',
      category: 'restaurant',
      destination: bali._id,
      coordinates: { lat: -8.507, lng: 115.262 },
      address: 'Jalan Raya Sanggingan, Ubud',
      cuisine: ['Indonesian', 'Plant-based'],
      dietary: ['Vegan', 'Vegetarian', 'Halal'],
      averageCost: 2800,
      priceLevel: 2,
      ratingValue: 4.8,
      ratingCount: 119,
      openingHours: 'Mo-Su 11:00-22:00',
      openingHoursSpecification: opening('11:00', '22:00'),
      image: '/images/cooking-class.jpg',
      description:
        'A demonstration restaurant record. A plant-forward menu built around the garden, with tempeh, greens and coconut.',
      source: 'demo',
      isDemo: true,
    },
    {
      name: 'Campuhan Ridge Walk',
      category: 'hiking',
      destination: bali._id,
      coordinates: { lat: -8.506, lng: 115.256 },
      address: 'Campuhan, Ubud',
      cuisine: [],
      dietary: [],
      averageCost: 0,
      ratingValue: 4.7,
      ratingCount: 198,
      openingHours: 'Mo-Su 05:30-19:00',
      openingHoursSpecification: opening('05:30', '19:00'),
      image: '/images/bali-ubud.jpg',
      description:
        'A demonstration hiking record. A gentle ridge walk through grass and palms; best before 8am or after 4pm.',
      source: 'demo',
      isDemo: true,
    },
  ]);

  console.log('Creating the demo traveller itinerary...');
  const start = at(3);
  const end = at(7);
  const trip = await Trip.create({
    user: traveler._id,
    title: 'Pakistan Wellness Retreat',
    destination: hunza._id,
    startDate: start,
    endDate: end,
    accommodation: {
      name: hunzaLodge.name,
      address: hunzaLodge.address,
      resort: hunzaLodge._id,
      coordinates: hunzaLodge.coordinates,
    },
    totalBudget: 120000,
    currency: 'PKR',
    interests: ['Spa', 'Hiking', 'Mindful dining', 'Photography'],
    dietaryPreferences: ['Halal', 'Vegetarian'],
    notes: 'Slow mornings. Keep one afternoon completely free.',
    coverImage: '/images/hunza-valley.jpg',
    status: 'upcoming',
  });

  const resortBooking = await Booking.create({
    user: traveler._id,
    trip: trip._id,
    type: 'resort',
    provider: hunzaLodge.name,
    serviceModel: 'Resort',
    service: hunzaLodge._id,
    serviceName: hunzaLodge.name,
    destination: hunza._id,
    date: start,
    endDate: end,
    startTime: '14:00',
    endTime: '11:00',
    guests: 1,
    totalCost: 74000,
    status: 'confirmed',
    referenceNumber: 'VYG-DEMO-STAY',
    notes: '4 nights, 1 room. Arrival transfer arranged with the lodge.',
  });

  const arrivalItem = await ItineraryItem.create({
    trip: trip._id,
    user: traveler._id,
    date: start,
    startTime: '09:00',
    endTime: '10:30',
    title: 'Arrival & Check-in',
    type: 'resort',
    location: { name: hunzaLodge.name, address: hunzaLodge.address, coordinates: hunzaLodge.coordinates },
    estimatedCost: 74000,
    expenseCategory: 'accommodation',
    status: 'confirmed',
    booking: resortBooking._id,
    sourceId: hunzaLodge._id,
    sourceModel: 'Resort',
    notes: 'Check-in opens at 14:00; luggage can be stored from 09:00.',
  });
  resortBooking.itineraryItem = arrivalItem._id;
  await resortBooking.save();

  const aromatherapyBooking = await Booking.create({
    user: traveler._id,
    trip: trip._id,
    type: 'spa',
    provider: 'Voyager',
    serviceModel: 'SpaService',
    service: aromatherapy._id,
    serviceName: aromatherapy.name,
    destination: hunza._id,
    date: at(3),
    startTime: '14:00',
    endTime: '15:00',
    guests: 1,
    totalCost: 4500,
    status: 'confirmed',
    referenceNumber: 'VYG-DEMO-SPA1',
    notes: 'Focus on shoulders and sleep.',
  });
  const aromatherapyItem = await ItineraryItem.create({
    trip: trip._id,
    user: traveler._id,
    date: at(3),
    startTime: '14:00',
    endTime: '15:00',
    title: aromatherapy.name,
    type: 'spa',
    location: { name: 'Spa Wing A', address: hunzaLodge.address, coordinates: hunzaLodge.coordinates },
    estimatedCost: 4500,
    expenseCategory: 'spa',
    status: 'confirmed',
    booking: aromatherapyBooking._id,
    sourceId: aromatherapy._id,
    sourceModel: 'SpaService',
    notes: 'Booking reference VYG-DEMO-SPA1.',
  });
  aromatherapyBooking.itineraryItem = aromatherapyItem._id;
  await aromatherapyBooking.save();

  const yogaBooking = await Booking.create({
    user: traveler._id,
    trip: trip._id,
    type: 'spa',
    provider: 'Voyager',
    serviceModel: 'SpaService',
    service: sunriseYoga._id,
    serviceName: sunriseYoga.name,
    destination: hunza._id,
    date: at(4),
    startTime: '08:00',
    endTime: '08:45',
    guests: 1,
    totalCost: 2200,
    status: 'confirmed',
    referenceNumber: 'VYG-DEMO-SPA2',
    notes: 'Beginner-friendly session.',
  });
  const yogaItem = await ItineraryItem.create({
    trip: trip._id,
    user: traveler._id,
    date: at(4),
    startTime: '08:00',
    endTime: '08:45',
    title: sunriseYoga.name,
    type: 'spa',
    location: { name: 'Garden Terrace', address: hunzaLodge.address, coordinates: hunzaLodge.coordinates },
    estimatedCost: 2200,
    expenseCategory: 'spa',
    status: 'confirmed',
    booking: yogaBooking._id,
    sourceId: sunriseYoga._id,
    sourceModel: 'SpaService',
  });
  yogaBooking.itineraryItem = yogaItem._id;
  await yogaBooking.save();

  const walkBooking = await Booking.create({
    user: traveler._id,
    trip: trip._id,
    type: 'activity',
    provider: 'Voyager',
    serviceModel: 'Activity',
    service: natureWalk._id,
    serviceName: natureWalk.name,
    destination: hunza._id,
    date: at(4),
    startTime: '10:00',
    endTime: '12:00',
    guests: 1,
    totalCost: 1500,
    status: 'pending',
    referenceNumber: 'VYG-DEMO-WALK',
    notes: 'Gentle pace requested.',
  });
  const walkItem = await ItineraryItem.create({
    trip: trip._id,
    user: traveler._id,
    date: at(4),
    startTime: '10:00',
    endTime: '12:00',
    title: natureWalk.name,
    type: 'activity',
    location: { name: 'Mountain Trail', address: hunzaLodge.address, coordinates: natureWalk.coordinates },
    estimatedCost: 1500,
    expenseCategory: 'activity',
    status: 'pending',
    booking: walkBooking._id,
    sourceId: natureWalk._id,
    sourceModel: 'Activity',
    notes: 'Awaiting guide confirmation.',
  });
  walkBooking.itineraryItem = walkItem._id;
  await walkBooking.save();

  await ItineraryItem.create({
    trip: trip._id,
    user: traveler._id,
    date: at(5),
    startTime: '19:00',
    endTime: '20:30',
    title: dining.name,
    type: 'activity',
    location: { name: 'Terrace Restaurant', address: hunzaLodge.address, coordinates: hunzaLodge.coordinates },
    estimatedCost: 3800,
    expenseCategory: 'restaurant',
    status: 'planned',
    sourceId: dining._id,
    sourceModel: 'Activity',
    notes: 'Request the vegetarian menu when confirming.',
  });

  const flightBooking = await Booking.create({
    user: traveler._id,
    trip: trip._id,
    type: 'external',
    provider: 'Skyscanner',
    serviceName: 'Return flight — Islamabad to Gilgit',
    destination: hunza._id,
    date: at(3),
    startTime: '06:00',
    endTime: '08:00',
    guests: 1,
    totalCost: 32000,
    status: 'confirmed',
    referenceNumber: 'SKY-DEMO-7842',
    externalUrl: 'https://www.skyscanner.net/',
    notes: 'Manually recorded external booking. Voyager does not synchronise with Skyscanner.',
  });
  const flightItem = await ItineraryItem.create({
    trip: trip._id,
    user: traveler._id,
    date: at(3),
    startTime: '06:00',
    endTime: '08:00',
    title: 'Flight to Gilgit',
    type: 'external',
    location: { name: 'Islamabad International Airport', address: 'Islamabad, Pakistan', coordinates: { lat: 33.5607, lng: 72.8516 } },
    estimatedCost: 32000,
    expenseCategory: 'transportation',
    status: 'confirmed',
    booking: flightBooking._id,
    sourceModel: 'Booking',
    sourceId: flightBooking._id,
    isExternal: true,
    notes: 'Reference SKY-DEMO-7842. Recorded manually from Skyscanner.',
  });
  flightBooking.itineraryItem = flightItem._id;
  await flightBooking.save();

  console.log('Creating a completed trip with review-eligible bookings...');
  const pastStart = at(-24);
  const pastEnd = at(-20);
  const completedTrip = await Trip.create({
    user: traveler._id,
    title: 'Hunza Spring Reset',
    destination: hunza._id,
    startDate: pastStart,
    endDate: pastEnd,
    accommodation: {
      name: hunzaLodge.name,
      address: hunzaLodge.address,
      resort: hunzaLodge._id,
      coordinates: hunzaLodge.coordinates,
    },
    totalBudget: 90000,
    currency: 'PKR',
    interests: ['Spa', 'Hiking'],
    dietaryPreferences: ['Halal'],
    notes: 'A short spring reset that has already taken place.',
    coverImage: '/images/hunza-valley.jpg',
    status: 'completed',
  });

  const completedWalkBooking = await Booking.create({
    user: traveler._id,
    trip: completedTrip._id,
    type: 'activity',
    provider: 'Voyager',
    serviceModel: 'Activity',
    service: natureWalk._id,
    serviceName: natureWalk.name,
    destination: hunza._id,
    date: at(-22),
    startTime: '10:00',
    endTime: '12:00',
    guests: 1,
    totalCost: 1500,
    status: 'completed',
    referenceNumber: 'VYG-DEMO-PAST-WALK',
    notes: 'Completed walk from the spring reset. Eligible for an activity review.',
  });
  const completedWalkItem = await ItineraryItem.create({
    trip: completedTrip._id,
    user: traveler._id,
    date: at(-22),
    startTime: '10:00',
    endTime: '12:00',
    title: natureWalk.name,
    type: 'activity',
    location: { name: 'Mountain Trail', address: hunzaLodge.address, coordinates: natureWalk.coordinates },
    estimatedCost: 1500,
    expenseCategory: 'activity',
    status: 'completed',
    booking: completedWalkBooking._id,
    sourceId: natureWalk._id,
    sourceModel: 'Activity',
    notes: 'Past booking included so completed-booking review eligibility can be demonstrated.',
  });
  completedWalkBooking.itineraryItem = completedWalkItem._id;
  await completedWalkBooking.save();

  await Review.create({
    user: traveler._id,
    targetType: 'Trip',
    target: completedTrip._id,
    rating: 4,
    title: 'A gentle spring reset',
    body: 'Four quiet days in the valley. The pace was slow in the best way and the walk was the highlight. I would plan one more free afternoon next time.',
    visitDate: pastEnd,
  });
  await recalculateTargetRating('Trip', completedTrip._id);

  console.log('Creating reviews...');
  await Review.create([
    {
      user: traveler._id,
      targetType: 'Resort',
      target: hunzaLodge._id,
      rating: 5,
      title: 'Quiet, warm and exactly what I needed',
      body: 'The lodge is simple in the best way: a comfortable room, a real fire and people who know the valley. The garden spa is worth the trip alone.',
      visitDate: at(-30),
    },
    {
      user: traveler._id,
      targetType: 'Destination',
      target: amalfi._id,
      rating: 5,
      title: 'Go before the crowds',
      body: 'The early walk above the village was the highlight of the whole coast. I would go back just for that hour of light.',
      visitDate: at(-90),
    },
    {
      user: traveler._id,
      targetType: 'SpaService',
      target: aromatherapy._id,
      rating: 5,
      title: 'The best sleep I have had in months',
      body: 'The therapist asked what I needed and then worked quietly and precisely. The room smelled of rosemary and the tea afterwards was a lovely touch.',
      visitDate: at(-25),
    },
  ]);
  await Promise.all([
    recalculateTargetRating('Resort', hunzaLodge._id),
    recalculateTargetRating('Destination', amalfi._id),
    recalculateTargetRating('SpaService', aromatherapy._id),
  ]);

  console.log('Creating a contact message...');
  await ContactMessage.create({
    name: 'Demo Visitor',
    email: 'visitor@example.com',
    phone: '+92 300 0000000',
    subject: 'Question about the Pakistan retreat',
    message: 'Could you tell me whether the walking programme is suitable for a complete beginner?',
    status: 'new',
  });

  console.log('\nVoyager seed complete.');
  console.log('Demo accounts:');
  console.log('  Traveller: traveler@voyager.example / Traveler123!');
  console.log('  Admin:     admin@voyager.example / Admin123!');
  console.log(`  Trip:      ${trip.title} (${start.toISOString().slice(0, 10)} → ${end.toISOString().slice(0, 10)})`);

  console.log('Documents per collection:');
  const counts = await Promise.all(MODELS.map((Model) => Model.countDocuments()));
  MODELS.forEach((Model, i) => {
    console.log(`  ${Model.collection.collectionName.padEnd(16)} ${counts[i]}`);
  });

  await disconnectDB();
  await mongoose.connection.close();
};

run().catch(async (error) => {
  console.error('Seed failed:', error);
  try {
    await mongoose.connection.close();
  } catch {
    // ignore
  }
  process.exit(1);
});
