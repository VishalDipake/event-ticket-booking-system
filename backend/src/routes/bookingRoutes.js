const express = require('express');

const { cancelBooking, listMyBookings } = require('../controllers/bookingController');
const { authenticate } = require('../middleware/authenticate');

const router = express.Router();

router.get('/me', authenticate, listMyBookings);
router.post('/:id/cancel', authenticate, cancelBooking);

module.exports = router;
