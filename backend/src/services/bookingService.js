const mongoose = require('mongoose');

const Booking = require('../models/Booking');
const Event = require('../models/Event');
const AppError = require('../utils/AppError');

function validateId(id, label) {
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError(`Invalid ${label} ID.`, 400);
  }
}

function eventNotFound() {
  return new AppError('Event not found.', 404);
}

async function createBooking({ userId, eventId, tickets }) {
  validateId(eventId, 'event');
  const session = await mongoose.startSession();
  let booking;

  try {
    await session.withTransaction(async () => {
      const event = await Event.findById(eventId).session(session);

      if (!event) {
        throw eventNotFound();
      }

      if (event.status !== 'PUBLISHED') {
        throw new AppError('Bookings are only available for published events.', 400);
      }

      if (event.date <= new Date()) {
        throw new AppError('Bookings are not allowed after an event has started.', 400);
      }

      const updatedEvent = await Event.findOneAndUpdate(
        { _id: eventId, date: { $gt: new Date() }, status: 'PUBLISHED', availableSeats: { $gte: tickets } },
        { $inc: { availableSeats: -tickets } },
        { returnDocument: 'after', session },
      );

      if (!updatedEvent) {
        throw new AppError('Not enough seats are available.', 400);
      }

      [booking] = await Booking.create(
        [
          {
            user: userId,
            event: eventId,
            tickets,
            ticketPrice: event.ticketPrice,
            totalPrice: event.ticketPrice * tickets,
          },
        ],
        { session },
      );
    });

    return booking;
  } finally {
    await session.endSession();
  }
}

async function getUserBookings(userId) {
  return Booking.find({ user: userId }).populate('event', 'name venue date').sort({ bookingDate: -1 });
}

async function cancelBooking({ userId, bookingId }) {
  validateId(bookingId, 'booking');
  const session = await mongoose.startSession();
  let cancelledBooking;

  try {
    await session.withTransaction(async () => {
      const booking = await Booking.findById(bookingId).session(session);

      if (!booking) {
        throw new AppError('Booking not found.', 404);
      }

      if (booking.user.toString() !== userId) {
        throw new AppError('You are not authorized to cancel this booking.', 403);
      }

      if (booking.status === 'cancelled') {
        throw new AppError('Booking has already been cancelled.', 409);
      }

      const event = await Event.findById(booking.event).session(session);

      if (!event) {
        throw eventNotFound();
      }

      if (event.date <= new Date()) {
        throw new AppError('Bookings cannot be cancelled after an event has started.', 400);
      }

      const updatedBooking = await Booking.findOneAndUpdate(
        { _id: bookingId, user: userId, status: 'confirmed' },
        { $set: { status: 'cancelled' } },
        { returnDocument: 'after', session },
      );

      if (!updatedBooking) {
        throw new AppError('Booking has already been cancelled.', 409);
      }

      const restoredEvent = await Event.findByIdAndUpdate(
        event._id,
        { $inc: { availableSeats: updatedBooking.tickets } },
        { returnDocument: 'after', session },
      );

      if (!restoredEvent) {
        throw eventNotFound();
      }

      cancelledBooking = updatedBooking;
    });

    return cancelledBooking;
  } finally {
    await session.endSession();
  }
}

module.exports = { cancelBooking, createBooking, getUserBookings };
