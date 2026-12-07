import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000',
});

api.interceptors.request.use((config) => {
  const url = config.url || '';
  const customerRequest =
    url.startsWith('/api/customers/') ||
    url.startsWith('/api/wishlist/subscribe') ||
    url.startsWith('/api/wishlist/mine');
  const token = localStorage.getItem(customerRequest ? 'customerToken' : 'adminToken');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default api;