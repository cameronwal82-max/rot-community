const USER_RE = /^[A-Za-z0-9_]{2,30}$/;
const PROFILE_HOSTS = new Set(["letterboxd.com", "www.letterboxd.com"]);

export function cleanLetterboxdProfile(value: unknown): string | null {
  if (value == null || value === "") return null;
  if (typeof value !== "string") return null;
  const raw = value.trim();
  if (!raw) return null;

  let username = raw.replace(/^@/, "");
  if (/^https?:\/\//i.test(raw) || raw.includes("letterboxd.com/")) {
    try {
      const parsed = new URL(raw.startsWith("http") ? raw : `https://${raw}`);
      if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return null;
      if (!PROFILE_HOSTS.has(parsed.hostname)) return null;
      const parts = parsed.pathname.split("/").filter(Boolean);
      if (parts.length !== 1) return null;
      username = parts[0];
    } catch {
      return null;
    }
  }

  return USER_RE.test(username) ? username : null;
}

export function letterboxdProfileUrl(username: string): string {
  return `https://letterboxd.com/${username}/`;
}
