import apiClient from './apiClient';
export const bookingApi = { mine: () => apiClient.get('/bookings/me'), cancel: (bookingId) => apiClient.post(`/bookings/${bookingId}/cancel`) };
