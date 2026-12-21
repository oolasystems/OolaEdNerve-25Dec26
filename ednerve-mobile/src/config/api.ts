
import {
  create,
  type AxiosError,
  type AxiosInstance,
  type InternalAxiosRequestConfig,
} from "axios";
import Constants from "expo-constants";

import {
  ApiError,
  getApiErrorMessage,
  getRetryAfterSeconds,
} from "@/lib/api-error";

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

function normalizeApiError(error: AxiosError): ApiError {
  return new ApiError(getApiErrorMessage(error), {
    status: error.response?.status,
    code: error.code,
    details: error.response?.data,
    retryAfterSeconds: getRetryAfterSeconds(error),
  });
}

/* ======================================================
   RESPONSE INTERCEPTOR
====================================================== */

api.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    if (error instanceof ApiError) {
      return Promise.reject(error);
    }

    return Promise.reject(normalizeApiError(error));
  },
);

export default api;
