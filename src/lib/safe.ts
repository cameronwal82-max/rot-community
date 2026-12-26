const THEATER_HOSTS = new Set(["www.theriveroakstheatre.com", "theriveroakstheatre.com"]);

export function cleanName(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const name = value.replace(/\s+/g, " ").trim();
  if (name.length < 1 || name.length > 40) return null;
  if (/[\u0000-\u001f]/.test(name)) return null;
  return name;
}

export function cleanBio(value: unknown): string | null {
  if (value == null || value === "") return null;
  if (typeof value !== "string") return null;
  const bio = value.replace(/\s+/g, " ").trim();
  if (!bio) return null;
  if (bio.length > 160 || /[\u0000-\u001f]/.test(bio)) return null;
  return bio;
}

export function cleanBody(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const body = value.replace(/\r\n/g, "\n").trim();
  if (body.length < 1 || body.length > 2000) return null;
  return body;
}

export function safeHttps(url: unknown, hosts?: Set<string>): string | null {
  if (typeof url !== "string" || url.length > 500) return null;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:") return null;
    if (hosts && !hosts.has(parsed.hostname)) return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

export function safeTicket(url: unknown): string | null {
  return safeHttps(url, THEATER_HOSTS);
}

export function safeLetterboxd(url: unknown): string | null {
  const href = safeHttps(url, new Set(["letterboxd.com", "www.letterboxd.com"]));
  if (!href) return null;
  const path = new URL(href).pathname;
  if (!path.startsWith("/film/")) return null;
  return href;
}

export function safePoster(url: unknown): string | null {
  return safeHttps(url);
}

export function cleanSeat(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const seat = value.replace(/\s+/g, "").toUpperCase();
  if (!/^[A-Z]{1,3}\d{1,3}$/.test(seat)) return null;
  return seat;
}

export function safeShareToken(value: unknown): string | null {
  if (typeof value !== "string") return null;
  if (!/^[A-Za-z0-9_-]{16,80}$/.test(value)) return null;
  return value;
}
