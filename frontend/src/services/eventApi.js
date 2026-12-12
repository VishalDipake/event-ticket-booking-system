import apiClient from './apiClient';
export const eventApi = {
  list: (params) => apiClient.get('/events', { params }),
  search: (params) => apiClient.get('/events/search', { params }),
  get: (eventId) => apiClient.get(`/events/${eventId}`),
  adminList: () => apiClient.get('/events/admin'),
  stats: () => apiClient.get('/events/admin/stats'),
  publish: (eventId) => apiClient.post(`/events/${eventId}/publish`),
  unpublish: (eventId) => apiClient.post(`/events/${eventId}/unpublish`),
  cancel: (eventId) => apiClient.post(`/events/${eventId}/cancel`),
  attendees: (eventId) => apiClient.get(`/events/${eventId}/attendees`),
  book: (eventId, details) => apiClient.post(`/events/${eventId}/book`, details),
  create: (details) => apiClient.post('/events', details),
  update: (eventId, details) => apiClient.patch(`/events/${eventId}`, details),
  remove: (eventId) => apiClient.delete(`/events/${eventId}`),
  addSeats: (eventId, details) => apiClient.post(`/events/${eventId}/add-seats`, details),
};
