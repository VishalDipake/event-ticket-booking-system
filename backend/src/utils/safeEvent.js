function safeEvent(event) {
  return {
    id: event.id,
    name: event.name,
    code: event.code,
    date: event.date,
    venue: event.venue,
    category: event.category,
    description: event.description,
    ticketPrice: event.ticketPrice,
    totalSeats: event.totalSeats,
    availableSeats: event.availableSeats,
  };
}

module.exports = safeEvent;
