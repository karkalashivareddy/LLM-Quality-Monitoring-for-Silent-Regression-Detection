import { QueryClient } from "@tanstack/react-query";

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, // 5 minutes
      retry: (failureCount, error) => {
        const status = (error as { status?: unknown }).status;
        return failureCount < 1 && (typeof status !== "number" || status >= 500);
      },
      refetchOnWindowFocus: false,
    },
  },
});

const API_BASE = import.meta.env.VITE_API_BASE || "/api/v1";
const API_REQUEST_TIMEOUT_MS = 15_000;

class ApiError extends Error {
  status: number;
  data: any;

  constructor(status: number, data: any, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.data = data;
  }
}

async function readSuccess<T>(response: Response): Promise<T> {
  if (response.status === 204) return undefined as T;
  const body = await response.text();
  if (!body.trim()) return undefined as T;
  return JSON.parse(body) as T;
}

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const url = `${API_BASE}${endpoint}`;
  
  const headers: HeadersInit = {
    "Content-Type": "application/json",
    ...options.headers,
  };
  const signal = options.signal ?? AbortSignal.timeout(API_REQUEST_TIMEOUT_MS);

  // Access token is stored in memory, sent via Authorization header
  const accessToken = getAccessToken();
  if (accessToken) {
    (headers as Record<string, string>)["Authorization"] = `Bearer ${accessToken}`;
  }

  const response = await fetch(url, {
    ...options,
    headers,
    credentials: "include", // For refresh cookie
    signal,
  });

  if (response.status === 401 && !endpoint.startsWith('/auth/')) {
    try {
      const newToken = await refreshAccessToken();
      const retryHeaders: HeadersInit = { ...headers, Authorization: `Bearer ${newToken}` };
      const retry = await fetch(url, { ...options, headers: retryHeaders, credentials: 'include', signal });
      if (!retry.ok) {
        let data: any;
        try { data = await retry.json(); } catch { data = { detail: retry.statusText }; }
        throw new ApiError(retry.status, data, data?.detail || data?.message || `HTTP ${retry.status}`);
      }
      return readSuccess<T>(retry);
    } catch (e) {
      if (e instanceof ApiError) throw e;
    }
  }

  if (!response.ok) {
    let data: any;
    try {
      data = await response.json();
    } catch {
      data = { detail: response.statusText };
    }
    throw new ApiError(response.status, data, data?.detail || data?.message || `HTTP ${response.status}`);
  }

  return readSuccess<T>(response);
}

let accessToken: string | null = null;
let accessTokenGeneration = 0;
let refreshPromise: Promise<string> | null = null;

export function setAccessToken(token: string | null) {
  accessToken = token;
  accessTokenGeneration += 1;
}

export function getAccessToken(): string | null {
  return accessToken;
}

export async function clearSessionData() {
  await queryClient.cancelQueries();
  queryClient.clear();
  accessToken = null;
  accessTokenGeneration += 1;
  refreshPromise = null;
}

export async function refreshAccessToken(): Promise<string> {
  if (refreshPromise) return refreshPromise;
  const startedGeneration = accessTokenGeneration;
  const promise: Promise<string> = (async (): Promise<string> => {
    const response = await fetch(`${API_BASE}/auth/refresh`, {
      method: "POST",
      credentials: "include",
    });
    
    if (!response.ok) {
      if (startedGeneration !== accessTokenGeneration && accessToken) return accessToken;
      if (startedGeneration === accessTokenGeneration) {
        accessToken = null;
        accessTokenGeneration += 1;
      }
      throw new ApiError(response.status, await response.json().catch(() => ({})), "Session expired");
    }
    
    const data = await response.json();
    if (startedGeneration !== accessTokenGeneration && accessToken) return accessToken;
    const refreshedToken = data.accessToken ?? data.access_token ?? null;
    if (!refreshedToken) throw new Error("No access token in response");
    accessToken = refreshedToken;
    accessTokenGeneration += 1;
    return refreshedToken;
  })();
  
  refreshPromise = promise;
  
  try {
    const token = await refreshPromise;
    if (!token) throw new Error("No token received");
    return token;
  } finally {
    if (refreshPromise === promise) refreshPromise = null;
  }
}

export const api = {
  get: <T>(endpoint: string) => request<T>(endpoint, { method: "GET" }),
  post: <T>(endpoint: string, body: any) => request<T>(endpoint, { method: "POST", body: JSON.stringify(body) }),
  put: <T>(endpoint: string, body: any) => request<T>(endpoint, { method: "PUT", body: JSON.stringify(body) }),
  patch: <T>(endpoint: string, body: any) => request<T>(endpoint, { method: "PATCH", body: JSON.stringify(body) }),
  delete: <T>(endpoint: string) => request<T>(endpoint, { method: "DELETE" }),
};

export { ApiError };
