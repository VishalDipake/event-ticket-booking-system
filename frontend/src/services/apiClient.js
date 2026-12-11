import axios from 'axios';
import { getAuthToken } from '../utils/authToken';

const apiClient = axios.create({ baseURL: import.meta.env.VITE_API_URL, headers: { 'Content-Type': 'application/json' } });
apiClient.interceptors.request.use((config) => {
  const token = getAuthToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});
apiClient.interceptors.response.use((response) => response, (error) => Promise.reject(new Error(error.response?.data?.message || 'Unable to complete the request. Please try again.', { cause: error })));

export default apiClient;
