function safeEvent(event) {
  return {
    id: event.id,
    name: event.name,
    code: event.code,
    date: event.date,
    venue: event.venue,
    description: event.description,
    totalSeats: event.totalSeats,
    availableSeats: event.availableSeats,
  };
}

module.exports = safeEvent;
