import axios from "axios";

const fallbackApiUrl = import.meta.env.PROD ? "/api" : "http://localhost:5001/api";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || fallbackApiUrl,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("automart_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default api;
