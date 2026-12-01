import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = sessionStorage.getItem('pms_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
            const isLoginOrRegisterRequest = ['/auth/login', '/auth/register'].some(
            (endpoint) => error.config?.url?.includes(endpoint)
        );

        if (error.response?.status === 401 && !isLoginOrRegisterRequest) {
            sessionStorage.removeItem('pms_token');
            window.dispatchEvent(new Event('pms:unauthorized'));
        }
    return Promise.reject(error);
  }
);

export const extractErrorMessage = (err, fallback = 'Operation failed. Please try again.') => {
  return (
    err?.response?.data?.message ||
    err?.response?.data?.error ||
    err?.message ||
    fallback
  );
};

export default api;
