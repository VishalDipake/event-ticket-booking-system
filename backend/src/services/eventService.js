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

module.exports = { createEvent, deleteEvent, getEvent, listUpcomingEvents, updateEvent };
