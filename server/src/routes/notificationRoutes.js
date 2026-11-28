import { Router } from 'express';
import {
  listNotifications,
  syncNotifications,
  markNotificationRead,
  markAllRead,
  dismissNotification,
  unreadCount,
  downloadCalendar,
} from '../controllers/notificationController.js';
import { protect } from '../middleware/auth.js';

const router = Router();
router.use(protect);

router.get('/', listNotifications);
router.get('/unread-count', unreadCount);
router.get('/calendar.ics', downloadCalendar);
router.post('/sync', syncNotifications);
router.patch('/read-all', markAllRead);
router.patch('/:id/read', markNotificationRead);
router.delete('/:id', dismissNotification);

export default router;
