import axios from 'axios';

// In production, set VITE_API_URL to your deployed backend origin (e.g. https://campus-api.onrender.com)
const API_ORIGIN = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');

export const apiOrigin = API_ORIGIN;
export const isApiConfigured = Boolean(API_ORIGIN) || import.meta.env.DEV;

export function getImageUrl(imagePath) {
  if (!imagePath) return '';
  if (/^(https?:|data:)/i.test(imagePath)) return imagePath;
  return `${API_ORIGIN}${imagePath}`;
}

const api = axios.create({
  baseURL: API_ORIGIN ? `${API_ORIGIN}/api` : '/api',
  timeout: 15000, // 15 seconds — allows cold start on free-tier hosting while still failing fast
});

// Attach JWT token to every request if present
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Reject HTML responses on API calls (e.g. SPA fallback rewrite when VITE_API_URL is unset)
// and redirect to login on 401 for non-auth endpoints.
api.interceptors.response.use(
  (response) => {
    const contentType = String(response.headers?.['content-type'] || '');
    const isHtml = contentType.includes('text/html') ||
      (typeof response.data === 'string' && response.data.trimStart().toLowerCase().startsWith('<!doctype html'));
    if (isHtml) {
      const err = new Error('API server is not configured. Set VITE_API_URL to your deployed backend URL.');
      err.code = 'API_NOT_CONFIGURED';
      return Promise.reject(err);
    }
    return response;
  },
  (error) => {
    const url = error.config?.url || '';
    const isAuthEndpoint = url.includes('/auth/login') || url.includes('/auth/register') || url.includes('/auth/register-admin');
    if (!API_ORIGIN && error.response?.status === 405) {
      const cfgErr = new Error('Backend API is not connected yet. Vercel is only hosting the frontend — deploy backend/ + MongoDB Atlas and set VITE_API_URL in Vercel.');
      cfgErr.code = 'API_NOT_CONFIGURED';
      return Promise.reject(cfgErr);
    }
    if (error.response?.status === 401 && !isAuthEndpoint) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default api;
