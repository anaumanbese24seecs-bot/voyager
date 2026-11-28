import { Router } from 'express';
import { body } from 'express-validator';
import {
  listTrips,
  createTrip,
  getTrip,
  updateTrip,
  deleteTrip,
  addItineraryItem,
  updateItineraryItem,
  deleteItineraryItem,
  getTripCalendar,
  getTripWeather,
} from '../controllers/tripController.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/error.js';

const router = Router();
router.use(protect);

const tripRules = [
  body('title').trim().isLength({ min: 2, max: 160 }).withMessage('Give your trip a title.'),
  body('destination').isMongoId().withMessage('Select a destination.'),
  body('startDate').isISO8601().withMessage('Choose a valid start date.'),
  body('endDate').isISO8601().withMessage('Choose a valid end date.'),
  body('totalBudget').isFloat({ min: 0 }).withMessage('Budget must be zero or more.'),
];

router.get('/', listTrips);
router.post('/', tripRules, validate, createTrip);
router.get('/:id', getTrip);
router.put('/:id', updateTrip);
router.delete('/:id', deleteTrip);
router.get('/:id/calendar.ics', getTripCalendar);
router.get('/:id/weather', getTripWeather);

router.post(
  '/:id/items',
  [
    body('title').trim().isLength({ min: 2, max: 180 }).withMessage('Give this itinerary item a title.'),
    body('date').isISO8601().withMessage('Choose a valid date.'),
    body('startTime').matches(/^([01]\d|2[0-3]):[0-5]\d$/).withMessage('Choose a valid time.'),
    body('estimatedCost').optional().isFloat({ min: 0 }),
  ],
  validate,
  addItineraryItem
);
router.put('/:tripId/items/:itemId', updateItineraryItem);
router.delete('/:tripId/items/:itemId', deleteItineraryItem);

export default router;
