const API_BASE = (process.env.NEXT_PUBLIC_API_BASE ?? "").replace(/\/$/, "");
const BASE_PATH = (process.env.NEXT_PUBLIC_BASE_PATH ?? "").replace(/\/$/, "");
const TOKEN_KEY = "rot_session";
const STAFF_KEY = "rot_staff";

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

export function siteUrl(): string {
  if (typeof window === "undefined") return "";
  return `${window.location.origin}${BASE_PATH}/`;
}

export function ticketInviteUrl(token: string): string {
  if (typeof window === "undefined" || !token) return "";
  const root = `${window.location.origin}${BASE_PATH}`;
  return `${root}/tickets/?invite=${encodeURIComponent(token)}`;
}

export function groupShareUrl(token: string, mainGroup: boolean): string {
  if (typeof window === "undefined" || !token) return "";
  if (mainGroup) return siteUrl();
  const root = `${window.location.origin}${BASE_PATH}`;
  if (BASE_PATH) return `${root}/g/?token=${encodeURIComponent(token)}`;
  return `${root}/g/${encodeURIComponent(token)}`;
}

function readStored(key: string): string {
  if (typeof window === "undefined") return "";
  try {
    return sessionStorage.getItem(key) ?? "";
  } catch {
    return "";
  }
}

function sessionToken(): string {
  return readStored(TOKEN_KEY);
}

function staffToken(): string {
  return readStored(STAFF_KEY);
}

function staffRequest(url: string): boolean {
  return url.startsWith("/api/admin") || url.startsWith("/api/coadmin");
}

function remember(key: string, token: string) {
  if (typeof window === "undefined" || !token) return;
  try {
    sessionStorage.setItem(key, token);
  } catch {
    /* private mode can block storage */
  }
}

export function rememberSession(token: string) {
  remember(TOKEN_KEY, token);
}

export function rememberStaffSession(token: string) {
  remember(STAFF_KEY, token);
}

export function clearStaffSession() {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.removeItem(STAFF_KEY);
  } catch {
    /* private mode can block storage */
  }
}

export async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers);
  if (init?.body && !(init.body instanceof FormData) && !headers.has("content-type")) headers.set("content-type", "application/json");
  const token = staffRequest(url) ? staffToken() || sessionToken() : sessionToken();
  if (token && !headers.has("authorization")) headers.set("authorization", `Bearer ${token}`);
  const response = await fetch(apiUrl(url), {
    ...init,
    headers,
    credentials: API_BASE ? "include" : "same-origin",
  });
  const data = await response.json().catch(() => ({}));
  if (data && typeof data === "object" && typeof (data as { sessionToken?: unknown }).sessionToken === "string") {
    const next = (data as { sessionToken: string }).sessionToken;
    if (staffRequest(url)) rememberStaffSession(next);
    else rememberSession(next);
  }
  if (!response.ok) throw new Error((data as { error?: string }).error || "Request failed");
  return data as T;
}
