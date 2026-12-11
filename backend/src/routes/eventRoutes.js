const express = require('express');

const { addSeats, bookEvent, createEvent, deleteEvent, getEvent, listEvents, searchEvents, updateEvent } = require('../controllers/eventController');
const { authenticate } = require('../middleware/authenticate');
const { authorize } = require('../middleware/authorize');

const router = express.Router();

router.get('/', listEvents);
router.get('/search', searchEvents);
router.get('/:id', getEvent);
router.post('/', authenticate, authorize('admin'), createEvent);
router.post('/:id/book', authenticate, bookEvent);
router.post('/:id/add-seats', authenticate, authorize('admin'), addSeats);
router.patch('/:id', authenticate, authorize('admin'), updateEvent);
router.put('/:id', authenticate, authorize('admin'), updateEvent);
router.delete('/:id', authenticate, authorize('admin'), deleteEvent);

module.exports = router;
