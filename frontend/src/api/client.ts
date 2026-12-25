// frontend/src/api/client.ts
import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

// Alias for apiClient
export const apiClient = api;

// Request Interceptor: Attach JWT Token
api.interceptors.request.use(
  (config) => {
    const token =
      localStorage.getItem('sportshub_token') ||
      localStorage.getItem('token');

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response Interceptor: Handle 401 Unauthorized
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const isAuthRoute =
        error.config?.url?.includes('/auth/login') ||
        error.config?.url?.includes('/auth/register');

      if (!isAuthRoute) {
        localStorage.removeItem('sportshub_token');
        localStorage.removeItem('token');
        localStorage.removeItem('sportshub_active_sport_id');
        if (window.location.pathname !== '/login') {
          window.location.href = '/login';
        }
      }
    }
    return Promise.reject(error);
  }
);

// Readable error text for forms: shows server message + which fields failed
export const getApiError = (err: any, fallback: string): string => {
  if (!err?.response) {
    return `Server se connect nahi ho paya. Backend chal raha hai? (${err?.message ?? 'network error'})`;
  }
  const data = err.response.data;
  const fields = data?.errors && typeof data.errors === 'object'
    ? Object.entries(data.errors)
        .map(([key, val]) => `${key}: ${Array.isArray(val) ? val.join(', ') : String(val)}`)
        .join(' | ')
    : '';
  return [data?.message || data?.error || fallback, fields].filter(Boolean).join(' - ');
};