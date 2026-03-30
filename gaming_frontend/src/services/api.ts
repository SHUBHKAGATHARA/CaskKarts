import axios, { type AxiosError, type AxiosInstance } from "axios";
import { auth } from "./firebase";
import type { ApiResponse } from "@/types";

// All API calls go through Next.js rewrites → backend, avoiding CORS issues
const API_BASE = "/api";


async function getIdToken(): Promise<string | null> {
  const user = auth.currentUser;
  if (!user) return null;
  try {
    return await user.getIdToken(true);
  } catch {
    return null;
  }
}

const api: AxiosInstance = axios.create({
  baseURL: API_BASE,
  headers: { "Content-Type": "application/json" },
});

function normalizeErrorMessage(err: unknown): string {
  const fallback = "Request failed";
  if (!err) return fallback;

  if (axios.isAxiosError(err)) {
    const axiosErr = err as AxiosError<{ message?: unknown }>;
    const rawMessage = axiosErr.response?.data?.message ?? axiosErr.message;

    if (Array.isArray(rawMessage)) {
      const first = rawMessage[0];
      if (typeof first === "string") return first;
      if (first == null) return fallback;
      return String(first);
    }

    if (typeof rawMessage === "string" && rawMessage.trim()) {
      return rawMessage;
    }
    if (rawMessage != null) {
      return String(rawMessage);
    }
    return fallback;
  }

  if (err instanceof Error && err.message.trim()) {
    return err.message;
  }

  return String(err);
}

api.interceptors.request.use(async (config) => {
  const token = await getIdToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    return Promise.reject(new Error(normalizeErrorMessage(err)));
  }
);

export async function apiGet<T>(url: string): Promise<ApiResponse<T>> {
  const { data } = await api.get<ApiResponse<T>>(url);
  return data;
}

export async function apiPost<T>(url: string, body?: unknown): Promise<ApiResponse<T>> {
  const { data } = await api.post<ApiResponse<T>>(url, body);
  return data;
}

export async function apiPut<T>(url: string, body?: unknown): Promise<ApiResponse<T>> {
  const { data } = await api.put<ApiResponse<T>>(url, body);
  return data;
}

export async function apiPatch<T>(url: string, body?: unknown): Promise<ApiResponse<T>> {
  const { data } = await api.patch<ApiResponse<T>>(url, body);
  return data;
}

export async function apiDelete<T>(url: string): Promise<ApiResponse<T>> {
  const { data } = await api.delete<ApiResponse<T>>(url);
  return data;
}

export function getApiBaseUrl(): string {
  return API_BASE;
}

export default api;
