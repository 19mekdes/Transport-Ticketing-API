import axios from 'axios';
import { clearStoredAuth, getStoredToken } from '../utils/storage';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || '/TransportTicketingAPI/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

// Attach JWT Bearer token automatically to authenticated requests
api.interceptors.request.use(
  (config) => {
    const url = config.url || '';
    const isPublicAuth =
      url.endsWith('/auth/login') || url.endsWith('/auth/register');

    if (!isPublicAuth) {
      const token = getStoredToken();
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Handle 401 and 403 responses centrally
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const requestUrl = error?.config?.url || '';
    const isLoginAttempt = requestUrl.endsWith('/auth/login');

    if (status === 401 && !isLoginAttempt) {
      clearStoredAuth();
      window.dispatchEvent(
        new CustomEvent('auth:unauthorized', {
          detail: {
            message:
              error?.response?.data?.error ||
              'Your session expired or is invalid. Please sign in again.',
          },
        })
      );
    } else if (status === 403) {
      window.dispatchEvent(
        new CustomEvent('auth:forbidden', {
          detail: {
            message:
              error?.response?.data?.error ||
              (typeof error?.response?.data === 'string'
                ? error.response.data
                : 'You do not have permission to access this resource.'),
          },
        })
      );
    }

    return Promise.reject(error);
  }
);

export default api;
