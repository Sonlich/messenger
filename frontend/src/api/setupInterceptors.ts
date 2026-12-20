import type { AxiosError } from "axios";
import { useAuthStore } from "../stores/authStore";
import { http } from "./client";

export function setupInterceptors(): void {
  http.interceptors.request.use((config) => {
    const token = useAuthStore.getState().token;
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
  });

  http.interceptors.response.use(
    (res) => res,
    (error: AxiosError) => {
      const isAuthCall = error.config?.url?.startsWith("/auth/");
      if (error.response?.status === 401 && !isAuthCall)
        useAuthStore.getState().logout();
      return Promise.reject(error);
    },
  );
}
