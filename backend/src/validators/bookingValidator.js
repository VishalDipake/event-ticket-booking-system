function bookingTicketsError(tickets) {
  if (typeof tickets !== 'number' || !Number.isInteger(tickets) || tickets < 1) {
    return 'Tickets must be a whole number of at least 1.';
  }

  return null;
}

module.exports = { bookingTicketsError };
