import axios from 'axios';

export const TOKEN_KEY = 'voyager_token';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  timeout: 30000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (
      error.response?.status === 401 &&
      localStorage.getItem(TOKEN_KEY) &&
      !String(error.config?.url || '').includes('/auth/login')
    ) {
      window.dispatchEvent(new Event('voyager:unauthorized'));
    }
    return Promise.reject(error);
  }
);

export const getApiError = (error) => {
  const response = error?.response?.data;
  if (response?.errors?.length) {
    return {
      message: response.message || 'Please correct the highlighted fields.',
      fieldErrors: response.errors.reduce((acc, row) => {
        if (row.field) acc[row.field] = row.message;
        return acc;
      }, {}),
    };
  }
  return {
    message: response?.message || error?.message || 'Something went wrong. Please try again.',
    fieldErrors: {},
  };
};

export const downloadIcs = async (url, filename) => {
  const response = await api.get(url, { responseType: 'blob' });
  const blob = new Blob([response.data], { type: 'text/calendar;charset=utf-8' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(link.href);
};

export const apiAsset = (path) => path || '';

export default api;
