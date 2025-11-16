import axios from "axios";

const baseURL = import.meta.env.VITE_API_BASE_URL || "http://localhost:5000";

export const api = axios.create({ baseURL, timeout: 15000 });

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('accessToken');
    
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

api.interceptors.response.use(
  r => r,
  e => {
    if (e?.response?.status === 401) {
      console.error('🔒 Authentication failed - token may be expired');
      localStorage.removeItem('accessToken');
      window.location.reload();
    }
    
    return Promise.reject(
      new Error(e?.response?.data?.error || e?.response?.data?.message || e?.message || "Network error")
    );
  }
);