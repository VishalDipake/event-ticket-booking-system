const bookingService = require('../services/bookingService');
const asyncHandler = require('../utils/asyncHandler');
const AppError = require('../utils/AppError');
const safeBooking = require('../utils/safeBooking');
const { bookingTicketsError } = require('../validators/bookingValidator');

const createBooking = asyncHandler(async (request, response) => {
  const validationError = bookingTicketsError(request.body.tickets);

  if (validationError) {
    throw new AppError(validationError, 400);
  }

  const booking = await bookingService.createBooking({
    userId: request.user.id,
    eventId: request.params.id,
    tickets: request.body.tickets,
  });
  response.status(201).json({ booking: safeBooking(booking) });
});

const listMyBookings = asyncHandler(async (request, response) => {
  const bookings = await bookingService.getUserBookings(request.user.id);
  response.status(200).json({ bookings: bookings.map(safeBooking) });
});

const cancelBooking = asyncHandler(async (request, response) => {
  const booking = await bookingService.cancelBooking({
    userId: request.user.id,
    bookingId: request.params.id,
  });
  response.status(200).json({ booking: safeBooking(booking) });
});

module.exports = { cancelBooking, createBooking, listMyBookings };
