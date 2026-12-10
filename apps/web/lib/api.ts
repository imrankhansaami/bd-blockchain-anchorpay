import type { AuthResponse, MeResponse } from "./types";

const TOKEN_KEY = "anchorpay.token";

export class ApiError extends Error {
  status: number;
  code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string | null) {
  if (typeof window === "undefined") return;
  if (token) window.localStorage.setItem(TOKEN_KEY, token);
  else window.localStorage.removeItem(TOKEN_KEY);
}

export function notifyUnauthorized() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("anchorpay:unauthorized"));
  }
}

function normalizePath(path: string): string {
  if (path.startsWith("/api/") || path.startsWith("http")) return path;
  return `/api${path.startsWith("/") ? path : `/${path}`}`;
}

export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  const token = getToken();
  if (token) headers.set("Authorization", `Bearer ${token}`);
  if (init.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(normalizePath(path), {
    ...init,
    headers,
    cache: "no-store",
  });

  const text = await response.text();
  let body: unknown = null;
  if (text) {
    try {
      body = JSON.parse(text);
    } catch {
      body = text;
    }
  }

  if (!response.ok) {
    if (response.status === 401) {
      setToken(null);
      notifyUnauthorized();
    }
    const payload = body as { detail?: string | { msg?: string }[]; code?: string } | null;
    let message = "Something went wrong. Please try again.";
    if (typeof payload?.detail === "string") message = payload.detail;
    else if (Array.isArray(payload?.detail)) {
      message = payload.detail.map((item) => item.msg).filter(Boolean).join(", ") || message;
    }
    throw new ApiError(message, response.status, payload?.code);
  }
  return body as T;
}

export async function loginRequest(email: string, password: string): Promise<AuthResponse> {
  return apiFetch<AuthResponse>("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
}

export async function registerRequest(payload: {
  full_name: string;
  email: string;
  password: string;
  business_name: string;
  business_type: string;
  website?: string;
}): Promise<AuthResponse> {
  return apiFetch<AuthResponse>("/auth/register", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function meRequest(): Promise<MeResponse> {
  return apiFetch<MeResponse>("/auth/me");
}

export function apiBaseUrl(): string {
  if (typeof window === "undefined") return "http://localhost:8000";
  return `${window.location.origin}/api`;
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
