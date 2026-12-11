const mongoose = require('mongoose');

const Event = require('../models/Event');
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
  const query = { date: { $gte: new Date() } };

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

  const query = { date };
  addRegexFilter(query, 'name', filters.name);
  addRegexFilter(query, 'venue', filters.venue);
  addRegexFilter(query, 'category', filters.category);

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
  const event = await Event.findById(id);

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
  const availableSeats = updates.availableSeats ?? event.availableSeats;

  if (updates.totalSeats !== undefined && totalSeats < bookedSeats) {
    throw new AppError('Total seats cannot be lower than booked seats.', 400);
  }

  if (availableSeats > totalSeats) {
    throw new AppError('Available seats cannot exceed total seats.', 400);
  }

  Object.assign(event, updates);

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

module.exports = { addSeats, createEvent, deleteEvent, getEvent, listUpcomingEvents, searchUpcomingEvents, updateEvent };
