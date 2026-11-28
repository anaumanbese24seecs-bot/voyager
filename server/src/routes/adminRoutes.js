import { Router } from 'express';
import {
  listDestinations,
  createDestination,
  updateDestination,
  deleteDestination,
  listAllDestinationsAdmin,
} from '../controllers/destinationController.js';
import {
  listAllResortsAdmin,
  createResort,
  updateResort,
  deleteResort,
} from '../controllers/resortController.js';
import {
  listSpasAdmin,
  createSpa,
  updateSpa,
  deleteSpa,
  listActivitiesAdmin,
  createActivity,
  updateActivity,
  deleteActivity,
} from '../controllers/experienceController.js';
import {
  listGuidesAdmin,
  createGuide,
  updateGuide,
  deleteGuide,
} from '../controllers/guideController.js';
import {
  createPlace,
  updatePlace,
  deletePlace,
  listPlaces,
} from '../controllers/placeController.js';
import {
  listAllBookingsAdmin,
  updateBookingStatus,
} from '../controllers/bookingController.js';
import {
  listAllReviewsAdmin,
  deleteReview,
} from '../controllers/reviewController.js';
import {
  listContactMessagesAdmin,
  updateContactMessageAdmin,
  deleteContactMessageAdmin,
} from '../controllers/contactController.js';
import { getAdminStats } from '../controllers/contentController.js';
import {
  listUsers,
  updateUser,
  getUserDetail,
  deactivateUser,
} from '../controllers/adminController.js';
import { protect, adminOnly } from '../middleware/auth.js';

const router = Router();
router.use(protect, adminOnly);

router.get('/stats', getAdminStats);

router.get('/users', listUsers);
router.get('/users/:id', getUserDetail);
router.patch('/users/:id', updateUser);
router.delete('/users/:id', deactivateUser);

router.get('/destinations', listAllDestinationsAdmin);
router.post('/destinations', createDestination);
router.put('/destinations/:id', updateDestination);
router.delete('/destinations/:id', deleteDestination);

router.get('/resorts', listAllResortsAdmin);
router.post('/resorts', createResort);
router.put('/resorts/:id', updateResort);
router.delete('/resorts/:id', deleteResort);

router.get('/spa-services', listSpasAdmin);
router.post('/spa-services', createSpa);
router.put('/spa-services/:id', updateSpa);
router.delete('/spa-services/:id', deleteSpa);

router.get('/activities', listActivitiesAdmin);
router.post('/activities', createActivity);
router.put('/activities/:id', updateActivity);
router.delete('/activities/:id', deleteActivity);

router.get('/places', listPlaces);
router.post('/places', createPlace);
router.put('/places/:id', updatePlace);
router.delete('/places/:id', deletePlace);

router.get('/guides', listGuidesAdmin);
router.post('/guides', createGuide);
router.put('/guides/:id', updateGuide);
router.delete('/guides/:id', deleteGuide);

router.get('/bookings', listAllBookingsAdmin);
router.patch('/bookings/:id/status', updateBookingStatus);

router.get('/reviews', listAllReviewsAdmin);
router.delete('/reviews/:id', deleteReview);

router.get('/contact-messages', listContactMessagesAdmin);
router.patch('/contact-messages/:id', updateContactMessageAdmin);
router.delete('/contact-messages/:id', deleteContactMessageAdmin);

// Kept for parity with the public destination list if the dashboard needs a
// published-only view.
router.get('/destinations-public', listDestinations);

export default router;
