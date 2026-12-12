const mongoose = require('mongoose');

const Event = require('../models/Event');
const Booking = require('../models/Booking');
const AppError = require('../utils/AppError');

function eventNotFound() {
  return new AppError('Event not found.', 404);
}

function validateEventId(id) {
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError('Invalid event ID.', 400);
  }
}

async function createEvent(event) {
  try {
    return await Event.create(event);
  } catch (error) {
    if (error.code === 11000) {
      throw new AppError('Event code is already registered.', 409);
    }

    throw error;
  }
}

async function listUpcomingEvents(search) {
  const query = { date: { $gte: new Date() }, status: 'PUBLISHED' };

  if (search) {
    const escapedSearch = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    query.$or = ['name', 'code', 'venue'].map((field) => ({ [field]: { $regex: escapedSearch, $options: 'i' } }));
  }

  return Event.find(query).sort({ date: 1 });
}

function addRegexFilter(query, field, value) {
  if (value) {
    const escapedValue = value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    query[field] = { $regex: escapedValue, $options: 'i' };
  }
}

function parseDateFilter(value, field) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    throw new AppError(`${field} must be a valid date.`, 400);
  }

  return date;
}

function parsePriceFilter(value, field) {
  const price = Number(value);

  if (!Number.isFinite(price) || price < 0) {
    throw new AppError(`${field} must be a non-negative number.`, 400);
  }

  return price;
}

async function searchUpcomingEvents(filters) {
  const date = { $gte: new Date() };

  if (filters.fromDate) {
    const fromDate = parseDateFilter(filters.fromDate, 'fromDate');
    date.$gte = fromDate > date.$gte ? fromDate : date.$gte;
  }

  if (filters.toDate) {
    date.$lte = parseDateFilter(filters.toDate, 'toDate');
  }

  if (date.$lte && date.$lte < date.$gte) {
    throw new AppError('toDate must be on or after fromDate.', 400);
  }

  const query = { date, status: 'PUBLISHED' };
  addRegexFilter(query, 'name', filters.name);
  addRegexFilter(query, 'venue', filters.venue);
  addRegexFilter(query, 'category', filters.category);
  addRegexFilter(query, 'city', filters.city);

  if (filters.minPrice || filters.maxPrice) {
    query.ticketPrice = {};

    if (filters.minPrice) {
      query.ticketPrice.$gte = parsePriceFilter(filters.minPrice, 'minPrice');
    }

    if (filters.maxPrice) {
      query.ticketPrice.$lte = parsePriceFilter(filters.maxPrice, 'maxPrice');
    }

    if (query.ticketPrice.$gte !== undefined && query.ticketPrice.$lte !== undefined && query.ticketPrice.$gte > query.ticketPrice.$lte) {
      throw new AppError('maxPrice must be greater than or equal to minPrice.', 400);
    }
  }

  return Event.find(query).sort({ date: 1 });
}

async function getEvent(id) {
  validateEventId(id);
  const event = await Event.findOne({ _id: id, status: 'PUBLISHED' });

  if (!event) {
    throw eventNotFound();
  }

  return event;
}

async function updateEvent(id, updates) {
  validateEventId(id);
  const event = await Event.findById(id);

  if (!event) {
    throw eventNotFound();
  }

  const bookedSeats = event.totalSeats - event.availableSeats;
  const totalSeats = updates.totalSeats ?? event.totalSeats;

  if (updates.totalSeats !== undefined && totalSeats < bookedSeats) {
    throw new AppError('Total seats cannot be lower than booked seats.', 400);
  }

  const availableSeats = totalSeats - bookedSeats;
  if (updates.availableSeats !== undefined && updates.availableSeats !== availableSeats) {
    throw new AppError('Available seats are managed by bookings and capacity changes.', 400);
  }

  Object.assign(event, updates);
  event.availableSeats = availableSeats;

  try {
    return await event.save();
  } catch (error) {
    if (error.code === 11000) {
      throw new AppError('Event code is already registered.', 409);
    }

    throw error;
  }
}

async function deleteEvent(id) {
  validateEventId(id);
  const event = await Event.findByIdAndDelete(id);

  if (!event) {
    throw eventNotFound();
  }
}

async function addSeats(id, seats) {
  validateEventId(id);
  const event = await Event.findById(id);

  if (!event) {
    throw eventNotFound();
  }

  event.totalSeats += seats;
  event.availableSeats += seats;
  return event.save();
}

async function listAdminEvents() {
  return Event.find({}).sort({ date: 1 });
}

async function setEventStatus(id, status) {
  validateEventId(id);
  const event = await Event.findById(id);
  if (!event) throw eventNotFound();
  event.status = status;
  return event.save();
}

async function publishEvent(id) {
  return setEventStatus(id, 'PUBLISHED');
}

async function unpublishEvent(id) {
  return setEventStatus(id, 'DRAFT');
}

async function cancelEvent(id) {
  return setEventStatus(id, 'CANCELLED');
}

async function completeEvent(id) {
  return setEventStatus(id, 'COMPLETED');
}

async function getEventAttendees(id) {
  validateEventId(id);
  if (!(await Event.exists({ _id: id }))) throw eventNotFound();
  return Booking.find({ event: id }).populate('user', 'name email').sort({ bookingDate: -1 });
}

async function getAdminStats() {
  const [events, bookings, revenueRows] = await Promise.all([
    Event.find({}, 'status totalSeats availableSeats').lean(),
    Booking.find({}, 'tickets status ticketPrice totalPrice').lean(),
    Booking.aggregate([
      { $match: { status: 'confirmed' } },
      { $group: { _id: null, revenue: { $sum: '$totalPrice' }, ticketsSold: { $sum: '$tickets' }, count: { $sum: 1 } } },
    ]),
  ]);
  const revenue = revenueRows[0] || { revenue: 0, ticketsSold: 0, count: 0 };
  const eventStatus = (event) => event.status || 'DRAFT';
  return {
    totalEvents: events.length,
    publishedEvents: events.filter((event) => eventStatus(event) === 'PUBLISHED').length,
    draftEvents: events.filter((event) => eventStatus(event) === 'DRAFT').length,
    cancelledEvents: events.filter((event) => eventStatus(event) === 'CANCELLED').length,
    completedEvents: events.filter((event) => eventStatus(event) === 'COMPLETED').length,
    totalTicketsSold: revenue.ticketsSold,
    remainingSeats: events.reduce((sum, event) => sum + event.availableSeats, 0),
    totalBookingCount: bookings.length,
    revenue: revenue.revenue,
  };
}

module.exports = {
  addSeats,
  cancelEvent,
  completeEvent,
  createEvent,
  deleteEvent,
  getAdminStats,
  getEvent,
  getEventAttendees,
  listAdminEvents,
  listUpcomingEvents,
  publishEvent,
  unpublishEvent,
  searchUpcomingEvents,
  updateEvent,
};
