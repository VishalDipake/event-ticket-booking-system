const express = require('express');

const { createEvent, deleteEvent, getEvent, listEvents, updateEvent } = require('../controllers/eventController');
const { authenticate } = require('../middleware/authenticate');
const { authorize } = require('../middleware/authorize');

const router = express.Router();

router.get('/', listEvents);
router.get('/:id', getEvent);
router.post('/', authenticate, authorize('admin'), createEvent);
router.patch('/:id', authenticate, authorize('admin'), updateEvent);
router.delete('/:id', authenticate, authorize('admin'), deleteEvent);

module.exports = router;
