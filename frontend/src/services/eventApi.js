import apiClient from './apiClient';
export const eventApi = {
  list: (params) => apiClient.get('/events', { params }),
  search: (params) => apiClient.get('/events/search', { params }),
  book: (eventId, details) => apiClient.post(`/events/${eventId}/book`, details),
  create: (details) => apiClient.post('/events', details),
  update: (eventId, details) => apiClient.patch(`/events/${eventId}`, details),
  remove: (eventId) => apiClient.delete(`/events/${eventId}`),
  addSeats: (eventId, details) => apiClient.post(`/events/${eventId}/add-seats`, details),
};
