const editableFields = ['name', 'code', 'date', 'venue', 'category', 'description', 'ticketPrice', 'totalSeats', 'availableSeats'];

function localDateTimeValue(value) {
  const date = new Date(value);
  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return localDate.toISOString().slice(0, 16);
}

export function eventToFormValues(event) {
  if (!event) {
    return {
      name: '',
      code: '',
      date: '',
      venue: '',
      category: '',
      description: '',
      ticketPrice: '',
      totalSeats: '',
      availableSeats: '',
    };
  }

  return {
    name: event.name,
    code: event.code,
    date: localDateTimeValue(event.date),
    venue: event.venue,
    category: event.category,
    description: event.description || '',
    ticketPrice: String(event.ticketPrice),
    totalSeats: String(event.totalSeats),
    availableSeats: String(event.availableSeats),
  };
}

export function validateEventForm(values, event = null) {
  const errors = {};

  for (const field of ['name', 'code', 'venue', 'category']) {
    if (!values[field].trim()) errors[field] = `${field[0].toUpperCase()}${field.slice(1)} is required.`;
  }

  const date = new Date(values.date);
  if (!values.date || Number.isNaN(date.getTime()) || date <= new Date()) {
    errors.date = 'Date must be in the future.';
  }

  const ticketPrice = Number(values.ticketPrice);
  if (!Number.isFinite(ticketPrice) || ticketPrice <= 0) {
    errors.ticketPrice = 'Ticket price must be greater than zero.';
  }

  const totalSeats = Number(values.totalSeats);
  const availableSeats = Number(values.availableSeats);
  if (!Number.isInteger(totalSeats) || totalSeats <= 0) {
    errors.totalSeats = 'Total seats must be a positive integer.';
  }
  if (!Number.isInteger(availableSeats) || availableSeats <= 0) {
    errors.availableSeats = 'Available seats must be a positive integer.';
  }
  if (Number.isInteger(totalSeats) && Number.isInteger(availableSeats) && availableSeats > totalSeats) {
    errors.availableSeats = 'Available seats cannot exceed total seats.';
  }

  if (event && Number.isInteger(totalSeats)) {
    const bookedSeats = event.totalSeats - event.availableSeats;
    if (totalSeats < bookedSeats) {
      errors.totalSeats = 'Total seats cannot be lower than booked seats.';
    }
  }

  return errors;
}

function toApiValue(field, value) {
  if (field === 'date') return new Date(value).toISOString();
  if (field === 'ticketPrice' || field === 'totalSeats' || field === 'availableSeats') return Number(value);
  return value;
}

export function eventFormPayload(values) {
  return Object.fromEntries(editableFields.map((field) => [field, toApiValue(field, values[field])]));
}

export function changedEventFields(values, originalValues) {
  return Object.fromEntries(
    editableFields
      .filter((field) => values[field] !== originalValues[field])
      .map((field) => [field, toApiValue(field, values[field])]),
  );
}
