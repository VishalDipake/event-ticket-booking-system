import apiClient from './apiClient';
export const eventApi = { list: (params) => apiClient.get('/events', { params }), search: (params) => apiClient.get('/events/search', { params }) };
