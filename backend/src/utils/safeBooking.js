function safeBooking(booking) {
  const event = booking.event && typeof booking.event === 'object' ? booking.event : null;

  return {
    id: booking.id,
    event: event
      ? {
          id: event.id,
          name: event.name,
          venue: event.venue,
          date: event.date,
        }
      : booking.event,
    tickets: booking.tickets,
    ticketPrice: booking.ticketPrice,
    totalPrice: booking.totalPrice,
    bookingDate: booking.bookingDate,
    status: booking.status,
  };
}

module.exports = safeBooking;
