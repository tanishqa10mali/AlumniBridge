import axios from 'axios';

// 1. Create a real connection to your Node.js backend
const api = axios.create({
  baseURL: 'http://localhost:5000/api', 
});

// 2. Automatically attach the JWT Token to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
}, (error) => {
  return Promise.reject(error);
});

export default api;