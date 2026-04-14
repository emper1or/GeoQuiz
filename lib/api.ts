import axios, { type AxiosError, type InternalAxiosRequestConfig } from "axios";

import { clearSession, getAccessToken, getRefreshToken, setSession } from "@/lib/auth";

/** Full base URL including `/api/v1` (e.g. http://localhost:8000/api/v1 or http://localhost/api/v1 behind Nginx). */
const baseURL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ||
  "http://localhost:8000/api/v1";

export const api = axios.create({
  baseURL,
  headers: { "Content-Type": "application/json" },
  withCredentials: true,
});

api.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

type RetryConfig = InternalAxiosRequestConfig & { _retry?: boolean };

let refreshPromise: Promise<string> | null = null;

async function refreshAccessToken(): Promise<string> {
  const rt = getRefreshToken();
  if (!rt) throw new Error("no refresh");
  const { data } = await axios.post<{ access_token: string; refresh_token: string }>(
    `${baseURL}/auth/refresh`,
    { refresh_token: rt },
    { headers: { "Content-Type": "application/json" }, withCredentials: true }
  );
  setSession(data.access_token, data.refresh_token);
  return data.access_token;
}

api.interceptors.response.use(
  (res) => res,
  async (error: AxiosError) => {
    const original = error.config as RetryConfig | undefined;
    const status = error.response?.status;
    if (!original || original._retry || status !== 401) {
      return Promise.reject(error);
    }
    if (original.url?.includes("/auth/refresh")) {
      clearSession();
      return Promise.reject(error);
    }
    if (!getRefreshToken()) {
      clearSession();
      return Promise.reject(error);
    }
    try {
      if (!refreshPromise) {
        refreshPromise = refreshAccessToken().finally(() => {
          refreshPromise = null;
        });
      }
      const newAccess = await refreshPromise;
      original._retry = true;
      original.headers.Authorization = `Bearer ${newAccess}`;
      return api(original);
    } catch {
      clearSession();
      return Promise.reject(error);
    }
  }
);
