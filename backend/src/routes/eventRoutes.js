const express = require('express');

const {
  addSeats,
  bookEvent,
  cancelEvent,
  completeEvent,
  createEvent,
  deleteEvent,
  getAdminStats,
  getEvent,
  getEventAttendees,
  listAdminEvents,
  listEvents,
  publishEvent,
  searchEvents,
  unpublishEvent,
  updateEvent,
} = require('../controllers/eventController');
const { authenticate } = require('../middleware/authenticate');
const { authorize } = require('../middleware/authorize');

const router = express.Router();

router.get('/', listEvents);
router.get('/search', searchEvents);
router.get('/admin', authenticate, authorize('admin'), listAdminEvents);
router.get('/admin/stats', authenticate, authorize('admin'), getAdminStats);
router.get('/:id', getEvent);
router.post('/', authenticate, authorize('admin'), createEvent);
router.post('/:id/book', authenticate, bookEvent);
router.post('/:id/add-seats', authenticate, authorize('admin'), addSeats);
router.post('/:id/publish', authenticate, authorize('admin'), publishEvent);
router.post('/:id/unpublish', authenticate, authorize('admin'), unpublishEvent);
router.post('/:id/cancel', authenticate, authorize('admin'), cancelEvent);
router.post('/:id/complete', authenticate, authorize('admin'), completeEvent);
router.get('/:id/attendees', authenticate, authorize('admin'), getEventAttendees);
router.get('/:id/bookings', authenticate, authorize('admin'), getEventAttendees);
router.patch('/:id', authenticate, authorize('admin'), updateEvent);
router.put('/:id', authenticate, authorize('admin'), updateEvent);
router.delete('/:id', authenticate, authorize('admin'), deleteEvent);

module.exports = router;
