import axios from 'axios';

// In production, set VITE_API_URL to your deployed backend origin (e.g. https://campus-api.onrender.com)
const API_ORIGIN = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');

export const apiOrigin = API_ORIGIN;

export function getImageUrl(imagePath) {
  if (!imagePath) return '';
  if (/^https?:\/\//i.test(imagePath)) return imagePath;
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

// Redirect to login on 401, but NOT for auth endpoints themselves
// (wrong password on /auth/login should show an error, not loop back to /login)
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const url = error.config?.url || '';
    const isAuthEndpoint = url.includes('/auth/login') || url.includes('/auth/register') || url.includes('/auth/register-admin');
    if (error.response?.status === 401 && !isAuthEndpoint) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default api;
