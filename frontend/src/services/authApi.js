import apiClient from './apiClient';
export const authApi = { login: (credentials) => apiClient.post('/auth/login', credentials), register: (details) => apiClient.post('/auth/register', details), me: () => apiClient.get('/auth/me') };
