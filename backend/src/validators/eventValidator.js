function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function isFutureDate(value) {
  const date = new Date(value);
  return !Number.isNaN(date.getTime()) && date > new Date();
}

function isPositiveInteger(value) {
  return Number.isInteger(value) && value > 0;
}

function isPositivePrice(value) {
  return typeof value === 'number' && Number.isFinite(value) && value > 0;
}

function createEventError(event) {
  for (const field of ['name', 'code', 'venue', 'category']) {
    if (!isNonEmptyString(event[field])) {
      return `${field} is required.`;
    }
  }

  if (!isFutureDate(event.date)) {
    return 'Date must be in the future.';
  }

  if (event.description !== undefined && typeof event.description !== 'string') {
    return 'Description must be a string.';
  }

  if (!isPositivePrice(event.ticketPrice)) {
    return 'Ticket price must be greater than zero.';
  }

  if (!isPositiveInteger(event.totalSeats) || !isPositiveInteger(event.availableSeats)) {
    return 'Seat counts must be positive integers.';
  }

  if (event.availableSeats > event.totalSeats) {
    return 'Available seats cannot exceed total seats.';
  }

  return null;
}

function updateEventError(event) {
  const fields = ['name', 'code', 'date', 'venue', 'category', 'description', 'ticketPrice', 'totalSeats', 'availableSeats'];
  const updates = Object.fromEntries(Object.entries(event).filter(([key]) => fields.includes(key)));

  if (!Object.keys(updates).length) {
    return 'At least one event field is required.';
  }

  for (const field of ['name', 'code', 'venue', 'category']) {
    if (field in updates && !isNonEmptyString(updates[field])) {
      return `${field} must be a non-empty string.`;
    }
  }

  if ('date' in updates && !isFutureDate(updates.date)) {
    return 'Date must be in the future.';
  }

  if ('description' in updates && typeof updates.description !== 'string') {
    return 'Description must be a string.';
  }

  if ('ticketPrice' in updates && !isPositivePrice(updates.ticketPrice)) {
    return 'Ticket price must be greater than zero.';
  }

  for (const field of ['totalSeats', 'availableSeats']) {
    if (field in updates && !isPositiveInteger(updates[field])) {
      return 'Seat counts must be positive integers.';
    }
  }

  return null;
}

function allowedEventFields(event) {
  const fields = ['name', 'code', 'date', 'venue', 'category', 'description', 'ticketPrice', 'totalSeats', 'availableSeats'];
  return Object.fromEntries(Object.entries(event).filter(([key]) => fields.includes(key)));
}

function addSeatsError(seats) {
  return isPositiveInteger(seats) ? null : 'Seats must be a positive integer.';
}

module.exports = { addSeatsError, allowedEventFields, createEventError, updateEventError };
