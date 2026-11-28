import Destination from '../models/Destination.js';
import Resort from '../models/Resort.js';
import SpaService from '../models/SpaService.js';
import Activity from '../models/Activity.js';
import Guide from '../models/Guide.js';
import Review from '../models/Review.js';
import Place from '../models/Place.js';
import User from '../models/User.js';
import Booking from '../models/Booking.js';
import Trip from '../models/Trip.js';
import { asyncHandler } from '../utils/ApiError.js';
import { sendSuccess } from '../utils/response.js';

export const getHomeContent = asyncHandler(async (req, res) => {
  const [destinations, resorts, spas, activities, guides] = await Promise.all([
    Destination.find({ published: true }).sort({ featured: -1 }).limit(4),
    Resort.find({ published: true }).populate('destination', 'name slug country').sort({ featured: -1, ratingAverage: -1 }).limit(4),
    SpaService.find({ isActive: true }).populate('destination', 'name slug country').sort({ featured: -1, ratingAverage: -1 }).limit(4),
    Activity.find({ isActive: true }).populate('destination', 'name slug country').sort({ featured: -1, ratingAverage: -1 }).limit(4),
    Guide.find({ published: true }).sort({ publishedAt: -1 }).limit(3).select('-content'),
  ]);

  const featuredExperiences = [...spas, ...activities]
    .sort((a, b) => Number(b.featured) - Number(a.featured) || b.ratingAverage - a.ratingAverage)
    .slice(0, 4);

  sendSuccess(
    res,
    {
      destinations,
      resorts,
      featuredExperiences,
      guides,
      marquee: [
        'GOOD DAYS, GOOD PLACES, GOOD MEMORIES',
        'TAKE THE SCENIC ROUTE',
        'A LITTLE MORE SUMMER',
        'WANDER A LITTLE FURTHER',
        'FIND YOUR OWN PARADISE',
      ],
    },
    'Home content loaded.'
  );
});

export const getPublicStats = asyncHandler(async (req, res) => {
  const [destinations, resorts, experiences, travellers, reviews] = await Promise.all([
    Destination.countDocuments({ published: true }),
    Resort.countDocuments({ published: true }),
    Promise.all([SpaService.countDocuments({ isActive: true }), Activity.countDocuments({ isActive: true })]).then(
      ([spas, activities]) => spas + activities
    ),
    User.countDocuments({ role: 'user', isActive: true }),
    Review.countDocuments({ isVisible: true }),
  ]);
  sendSuccess(res, { destinations, resorts, experiences, travellers, reviews }, 'Statistics loaded.');
});

export const getAdminStats = asyncHandler(async (req, res) => {
  const [
    destinations,
    resorts,
    spas,
    activities,
    places,
    guides,
    users,
    trips,
    bookings,
    reviews,
    messages,
    confirmedRevenue,
  ] = await Promise.all([
    Destination.countDocuments(),
    Resort.countDocuments(),
    SpaService.countDocuments(),
    Activity.countDocuments(),
    Place.countDocuments(),
    Guide.countDocuments(),
    User.countDocuments(),
    Trip.countDocuments(),
    Booking.countDocuments(),
    Review.countDocuments(),
    (await import('../models/ContactMessage.js')).default.countDocuments({ status: 'new' }),
    Booking.aggregate([
      { $match: { status: { $in: ['confirmed', 'completed'] } } },
      { $group: { _id: null, total: { $sum: '$totalCost' } } },
    ]),
  ]);

  const [recentBookings, bookingStatus, recentReviews, recentTrips] = await Promise.all([
    Booking.find()
      .populate('user', 'name email')
      .populate('trip', 'title')
      .sort({ createdAt: -1 })
      .limit(8),
    Booking.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Review.find().populate('user', 'name').sort({ createdAt: -1 }).limit(5),
    Trip.find().populate('user', 'name').populate('destination', 'name').sort({ createdAt: -1 }).limit(5),
  ]);

  sendSuccess(
    res,
    {
      counts: { destinations, resorts, spas, activities, places, guides, users, trips, bookings, reviews, messages },
      confirmedRevenue: confirmedRevenue[0]?.total || 0,
      bookingStatus,
      recentBookings,
      recentReviews,
      recentTrips,
    },
    'Dashboard statistics loaded.'
  );
});
