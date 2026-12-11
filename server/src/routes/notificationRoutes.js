import { Router } from 'express';
import {
  listNotifications,
  syncNotifications,
  markNotificationRead,
  markAllRead,
  dismissNotification,
  unreadCount,
  downloadCalendar,
  capabilities,
  pushPublicKey,
  subscribePush,
  unsubscribePush,
  testPush,
  deliverDue,
} from '../controllers/notificationController.js';
import { protect } from '../middleware/auth.js';

const router = Router();
router.use(protect);

router.get('/', listNotifications);
router.get('/unread-count', unreadCount);
router.get('/capabilities', capabilities);
router.get('/push/public-key', pushPublicKey);
router.post('/push/subscribe', subscribePush);
router.delete('/push/subscribe', unsubscribePush);
router.post('/push/test', testPush);
router.get('/calendar.ics', downloadCalendar);
router.post('/sync', syncNotifications);
router.post('/deliver-due', deliverDue);
router.patch('/read-all', markAllRead);
router.patch('/:id/read', markNotificationRead);
router.delete('/:id', dismissNotification);

export default router;
