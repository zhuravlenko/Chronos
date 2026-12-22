import axios from 'axios';

const axiosClient = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

axiosClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
);

axiosClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401 && error.config?.url !== '/auth/login') {
      localStorage.removeItem('token');
      if (window.location.pathname !== '/login') {
         window.location.replace('/login');
      }
    }
    return Promise.reject(error);
  },
);

export default axiosClient;
