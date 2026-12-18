import axios, { type AxiosError, type InternalAxiosRequestConfig } from "axios";
import { toast } from "sonner";
import { clearToken, getToken } from "../auth/token";
import { queryClient } from "./queryClient";

// The one axios instance (contract §4). Base URL comes from VITE_API_BASE_URL; empty means
// same-origin, which the Vite dev proxy forwards from /api to http://localhost:5206.
const baseURL = (import.meta.env.VITE_API_BASE_URL ?? "").replace(/\/+$/, "");

export const api = axios.create({
  baseURL,
  timeout: 20_000,
  headers: { "Content-Type": "application/json" },
});

// ---------------------------------------------------------------------------
// Retry/backoff for Render's free tier: a slept instance answers 502/503 or
// times out while it wakes. Retry a couple of times with growing delay and a
// single quiet toast. POSTs are not retried after a timeout (the write may have
// reached the server); they are retried only on an explicit 502/503.
// ---------------------------------------------------------------------------
export const WAKING_TOAST_MESSAGE = "Server is waking up (free tier) - retrying...";
const WAKING_TOAST_ID = "server-waking";
const MAX_RETRIES = 2;
const RETRY_BASE_DELAY_MS = 1500;
const RETRY_ON_TIMEOUT = new Set(["get", "head", "put", "delete"]);

type RetryConfig = InternalAxiosRequestConfig & { _retryCount?: number; _wakingToast?: boolean };

function isTimeout(error: AxiosError): boolean {
  return error.code === "ECONNABORTED" || error.code === "ETIMEDOUT";
}

function shouldRetry(error: AxiosError, config: RetryConfig): boolean {
  if ((config._retryCount ?? 0) >= MAX_RETRIES) return false;
  const status = error.response?.status;
  if (status === 502 || status === 503) return true;
  return isTimeout(error) && RETRY_ON_TIMEOUT.has((config.method ?? "get").toLowerCase());
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

function isAuthEndpoint(url: string | undefined): boolean {
  return !!url && url.startsWith("/api/auth/");
}

// ---------------------------------------------------------------------------
// 401 handling. The API client cannot reach React context directly, so the
// AuthProvider registers a handler that clears the user summary and navigates.
// ---------------------------------------------------------------------------
type UnauthorizedHandler = (next: string) => void;
let unauthorizedHandler: UnauthorizedHandler | null = null;

export function setUnauthorizedHandler(handler: UnauthorizedHandler | null): () => void {
  unauthorizedHandler = handler;
  return () => {
    if (unauthorizedHandler === handler) unauthorizedHandler = null;
  };
}

function handleUnauthorized(): void {
  clearToken();
  queryClient.clear();
  const next = window.location.pathname + window.location.search;
  unauthorizedHandler?.(next);
}

api.interceptors.request.use((config) => {
  const token = getToken();
  // Auth endpoints (login/register/reset) never carry a stale bearer token.
  if (token && !isAuthEndpoint(config.url)) {
    config.headers.set("Authorization", `Bearer ${token}`);
  }
  return config;
});

api.interceptors.response.use(
  (response) => {
    if ((response.config as RetryConfig)._wakingToast) {
      toast.dismiss(WAKING_TOAST_ID);
    }
    return response;
  },
  async (error: AxiosError) => {
    const config = error.config as RetryConfig | undefined;

    if (config && shouldRetry(error, config)) {
      const attempt = config._retryCount ?? 0;
      config._retryCount = attempt + 1;
      if (!config._wakingToast) {
        config._wakingToast = true;
        // Fixed toast id: repeated retries update the same toast instead of stacking.
        toast(WAKING_TOAST_MESSAGE, { id: WAKING_TOAST_ID });
      }
      await sleep(RETRY_BASE_DELAY_MS * 2 ** attempt);
      return api.request(config);
    }

    if (error.response?.status === 401 && config && !isAuthEndpoint(config.url)) {
      handleUnauthorized();
    }

    return Promise.reject(error);
  },
);

export const NETWORK_ERROR_MESSAGE =
  "The API did not answer. Check that the server is running, then try again.";

/**
 * Error extraction (contract §4): backend errors are `{ message: string }` and are shown verbatim;
 * when the request never reached the API, return the plain network sentence.
 */
export function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const data: unknown = error.response?.data;
    if (data && typeof data === "object" && "message" in data) {
      const message = (data as { message?: unknown }).message;
      if (typeof message === "string" && message.trim().length > 0) return message;
    }
    if (!error.response) return NETWORK_ERROR_MESSAGE;
    if (error.response.status === 403) return "You do not have permission to do that.";
    return "The request failed. Try again.";
  }
  if (error instanceof Error && error.message) return error.message;
  return NETWORK_ERROR_MESSAGE;
}

/** True when the error is a 404 (used for "no mess yet" and an invalid invite link). */
export function isNotFound(error: unknown): boolean {
  return axios.isAxiosError(error) && error.response?.status === 404;
}
