import axios from "axios";
import type { ErrorResponse } from "@/types/api";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "http://localhost:8000",
});

// Request interceptor - adiciona token de autenticação
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("access_token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor - trata erros globais
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Sessão expirada
      localStorage.removeItem("access_token");
      localStorage.removeItem("refresh_token");
      window.location.href = "/login";
      
      // Mostrar mensagem apenas se não estiver na página de login
      if (!window.location.pathname.includes("/login")) {
        // Toast será exibido pelo componente
      }
    }
    
    // Retornar erro com detail se disponível
    const errorMessage = (error.response?.data as ErrorResponse)?.detail || "Erro ao processar requisição";
    return Promise.reject({ message: errorMessage, status: error.response?.status });
  }
);

export default api;
