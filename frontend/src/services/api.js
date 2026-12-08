import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

export const PORTAL_STORAGE_KEYS = {
  customer: { token: 'stqr_customer_token', user: 'stqr_customer_user' },
  admin: { token: 'stqr_admin_token', user: 'stqr_admin_user' },
  kitchen: { token: 'stqr_kitchen_token', user: 'stqr_kitchen_user' },
};

export const inferPortalFromRequest = (config) => {
  if (config?.portal && PORTAL_STORAGE_KEYS[config.portal]) {
    return config.portal;
  }
  const url = config?.url || '';
  if (url.startsWith('/admin') || url.startsWith('/dashboard')) return 'admin';
  if (url.startsWith('/kitchen')) return 'kitchen';
  if (url.startsWith('/customer')) return 'customer';

  const pathname = typeof window !== 'undefined' ? window.location.pathname : '';
  if (pathname.startsWith('/admin')) return 'admin';
  if (pathname.startsWith('/kitchen')) return 'kitchen';
  return 'customer';
};

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
});

api.interceptors.request.use(
  (config) => {
    const portal = inferPortalFromRequest(config);
    const keys = PORTAL_STORAGE_KEYS[portal];
    const token = keys ? localStorage.getItem(keys.token) : null;
    if (token && !config.headers.Authorization) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    config._portal = portal;
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error?.response?.status === 401) {
      const requestUrl = error?.config?.url || '';
      const isAuthAttempt =
        requestUrl.includes('/auth/login') || requestUrl.includes('/auth/register');
      if (!isAuthAttempt) {
        const portal = error?.config?._portal || inferPortalFromRequest(error?.config);
        const keys = PORTAL_STORAGE_KEYS[portal];
        if (keys) {
          localStorage.removeItem(keys.token);
          localStorage.removeItem(keys.user);
        }
      }
    }
    return Promise.reject(error);
  }
);

export default api;
