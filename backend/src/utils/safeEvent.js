function safeEvent(event) {
  return {
    id: event.id,
    name: event.name,
    code: event.code,
    date: event.date,
    venue: event.venue,
    category: event.category,
    description: event.description,
    shortDescription: event.shortDescription || event.description || '',
    detailedDescription: event.detailedDescription || event.description || '',
    coverImage: event.coverImage || '',
    address: event.address || event.location || event.venue || '',
    location: event.location || event.address || '',
    city: event.city || '',
    mapUrl: event.mapUrl || '',
    startTime: event.startTime || '',
    endTime: event.endTime || '',
    organizerName: event.organizerName || '',
    status: event.status || 'DRAFT',
    ticketPrice: event.ticketPrice,
    totalSeats: event.totalSeats,
    availableSeats: event.availableSeats,
  };
}

module.exports = safeEvent;
