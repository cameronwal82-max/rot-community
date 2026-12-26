import { PROFILE_COOKIE } from "./constants";

export function profileCookie(token: string, crossSite = false): string {
  const secure = process.env.NODE_ENV === "production" || crossSite ? "; Secure" : "";
  const sameSite = crossSite ? "None" : "Lax";
  return `${PROFILE_COOKIE}=${token}; Path=/; HttpOnly; SameSite=${sameSite}; Max-Age=31536000${secure}`;
}
