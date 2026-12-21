
import {
  create,
  type AxiosError,
  type AxiosInstance,
  type InternalAxiosRequestConfig,
} from "axios";
import Constants from "expo-constants";

/* ======================================================
   BASE URL
====================================================== */

const API_BASE_URL: string =
  (process.env.EXPO_PUBLIC_API_BASE_URL as string) ??
  (Constants.expoConfig?.extra?.EXPO_PUBLIC_API_BASE_URL as string) ??
  "http://127.0.0.1:8000/api";

/* ======================================================
   TOKEN PROVIDER
====================================================== */

let getAccessToken: (() => Promise<string | null>) | null = null;

export const setAccessTokenProvider = (
  provider: () => Promise<string | null>,
): void => {
  getAccessToken = provider;
};

/* ======================================================
   AXIOS INSTANCE
====================================================== */

const api: AxiosInstance = create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    Accept: "application/json",
  },
});

/* ======================================================
   REQUEST INTERCEPTOR
====================================================== */

api.interceptors.request.use(
  async (config: InternalAxiosRequestConfig) => {
    try {
      const token = await getAccessToken?.();

      if (token) {
        config.headers.set("Authorization", `Bearer ${token}`);
      }

      if (
        typeof FormData !== "undefined" &&
        config.data instanceof FormData
      ) {
        config.headers.delete("Content-Type");
      }
    } catch (error) {
      console.warn("[API] Request interceptor error:", error);
    }

    return config;
  },
  (error: AxiosError) => Promise.reject(error),
);

/* ======================================================
   RESPONSE INTERCEPTOR
====================================================== */

api.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    if (error.response) {
      console.log(
        "[API] Error:",
        error.response.status,
        error.config?.method?.toUpperCase(),
        error.config?.url,
        JSON.stringify(error.response.data, null, 2),
      );
    } else {
      console.log("[API] Network error:", error.message);
    }

    return Promise.reject(error);
  },
);

export default api;
