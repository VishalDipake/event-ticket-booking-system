const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const safeEvent = require('../utils/safeEvent');
const { addSeatsError, allowedEventFields, createEventError, updateEventError } = require('../validators/eventValidator');
const eventService = require('../services/eventService');
const bookingService = require('../services/bookingService');
const { bookingTicketsError } = require('../validators/bookingValidator');
const safeBooking = require('../utils/safeBooking');

const createEvent = asyncHandler(async (request, response) => {
  const validationError = createEventError(request.body);

  if (validationError) {
    throw new AppError(validationError, 400);
  }

  const event = await eventService.createEvent(allowedEventFields(request.body));
  response.status(201).json({ event: safeEvent(event) });
});

const listEvents = asyncHandler(async (request, response) => {
  const events = await eventService.listUpcomingEvents(request.query.search);
  response.status(200).json({ events: events.map(safeEvent) });
});

const searchEvents = asyncHandler(async (request, response) => {
  const events = await eventService.searchUpcomingEvents(request.query);
  response.status(200).json({ events: events.map(safeEvent) });
});

const getEvent = asyncHandler(async (request, response) => {
  const event = await eventService.getEvent(request.params.id);
  response.status(200).json({ event: safeEvent(event) });
});

const listAdminEvents = asyncHandler(async (request, response) => {
  const events = await eventService.listAdminEvents();
  response.status(200).json({ events: events.map(safeEvent) });
});

const getAdminStats = asyncHandler(async (request, response) => {
  response.status(200).json({ stats: await eventService.getAdminStats() });
});

const publishEvent = asyncHandler(async (request, response) => {
  const event = await eventService.publishEvent(request.params.id);
  response.status(200).json({ event: safeEvent(event) });
});

const cancelEvent = asyncHandler(async (request, response) => {
  const event = await eventService.cancelEvent(request.params.id);
  response.status(200).json({ event: safeEvent(event) });
});

const unpublishEvent = asyncHandler(async (request, response) => {
  const event = await eventService.unpublishEvent(request.params.id);
  response.status(200).json({ event: safeEvent(event) });
});

const completeEvent = asyncHandler(async (request, response) => {
  const event = await eventService.completeEvent(request.params.id);
  response.status(200).json({ event: safeEvent(event) });
});

const getEventAttendees = asyncHandler(async (request, response) => {
  const bookings = await eventService.getEventAttendees(request.params.id);
  response.status(200).json({
    attendees: bookings.map((booking) => ({
      id: booking.id,
      bookingReference: booking.id,
      tickets: booking.tickets,
      totalPrice: booking.totalPrice,
      status: booking.status,
      bookingDate: booking.bookingDate,
      attendee: booking.user ? { id: booking.user.id, name: booking.user.name, email: booking.user.email } : null,
    })),
  });
});

const updateEvent = asyncHandler(async (request, response) => {
  const validationError = updateEventError(request.body);

  if (validationError) {
    throw new AppError(validationError, 400);
  }

  const event = await eventService.updateEvent(request.params.id, allowedEventFields(request.body));
  response.status(200).json({ event: safeEvent(event) });
});

const deleteEvent = asyncHandler(async (request, response) => {
  await eventService.deleteEvent(request.params.id);
  response.status(204).send();
});

const addSeats = asyncHandler(async (request, response) => {
  const validationError = addSeatsError(request.body.seats);

  if (validationError) {
    throw new AppError(validationError, 400);
  }

  const event = await eventService.addSeats(request.params.id, request.body.seats);
  response.status(200).json({ event: safeEvent(event) });
});

const bookEvent = asyncHandler(async (request, response) => {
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

module.exports = {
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
};
