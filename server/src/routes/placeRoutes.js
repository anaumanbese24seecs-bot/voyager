import { Router } from 'express';
import {
  nearbyPlaces,
  listPlaces,
  getPlace,
  savePlace,
  unsavePlace,
  savedPlaces,
} from '../controllers/placeController.js';
import { protect } from '../middleware/auth.js';

const router = Router();

router.get('/nearby', nearbyPlaces);
router.get('/saved', protect, savedPlaces);
router.get('/', listPlaces);
router.post('/save', protect, savePlace);
router.post('/:id/save', protect, savePlace);
router.delete('/:id/save', protect, unsavePlace);
router.get('/:id', getPlace);

export default router;
