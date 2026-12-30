import axios from 'axios';
import { mockAdapter } from './mocks/mockAdapter';

// Fake data is used only while developing AND only when VITE_USE_MOCKS=true.
// A production build can never use it.
export const MOCKS_ENABLED = import.meta.env.DEV && import.meta.env.VITE_USE_MOCKS === 'true';

// Phones cannot reach "localhost" on your laptop, so by default the API address is
// built from the address the page was opened with (laptop: localhost, phone: laptop IP).
const baseURL =
  import.meta.env.VITE_API_URL ||
  `${window.location.protocol}//${window.location.hostname}:5000/api`;

const api = axios.create({ baseURL });

// Routes listed in src/mocks/handlers.js answer with fake data; everything else is real.
if (MOCKS_ENABLED) {
  api.defaults.adapter = mockAdapter;
}

// Attach the JWT token to every request
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

export default api;
