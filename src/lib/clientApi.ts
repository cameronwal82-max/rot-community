const API_BASE = (process.env.NEXT_PUBLIC_API_BASE ?? "").replace(/\/$/, "");
const BASE_PATH = (process.env.NEXT_PUBLIC_BASE_PATH ?? "").replace(/\/$/, "");
const TOKEN_KEY = "rot_session";

export function apiUrl(path: string): string {
  if (/^https?:\/\//.test(path)) return path;
  return `${API_BASE}${path}`;
}

export function assetUrl(path: string): string {
  if (/^https?:\/\//.test(path)) return path;
  return `${BASE_PATH}${path}`;
}

export function appPath(path: string): string {
  return `${BASE_PATH}${path}`;
}

function sessionToken(): string {
  if (typeof window === "undefined") return "";
  try {
    return sessionStorage.getItem(TOKEN_KEY) ?? "";
  } catch {
    return "";
  }
}

export function rememberSession(token: string) {
  if (typeof window === "undefined" || !token) return;
  try {
    sessionStorage.setItem(TOKEN_KEY, token);
  } catch {
    /* private mode can block storage */
  }
}

export async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers);
  if (init?.body && !headers.has("content-type")) headers.set("content-type", "application/json");
  const token = sessionToken();
  if (token && !headers.has("authorization")) headers.set("authorization", `Bearer ${token}`);
  const response = await fetch(apiUrl(url), {
    ...init,
    headers,
    credentials: API_BASE ? "include" : "same-origin",
  });
  const data = await response.json().catch(() => ({}));
  if (data && typeof data === "object" && typeof (data as { sessionToken?: unknown }).sessionToken === "string") {
    rememberSession((data as { sessionToken: string }).sessionToken);
  }
  if (!response.ok) throw new Error((data as { error?: string }).error || "Request failed");
  return data as T;
}
