const API_BASE = (process.env.NEXT_PUBLIC_API_BASE ?? "").replace(/\/$/, "");

export function destinationName(href: string): string {
  try {
    const url = new URL(href, typeof window === "undefined" ? "https://rot-community.apps.grok.bot" : window.location.href);
    if (url.pathname.includes("/api/google/start")) return "Google Calendar";
    const host = url.hostname.replace(/^www\./, "");
    if (host === "letterboxd.com" || host.endsWith(".letterboxd.com")) return "Letterboxd";
    if (host === "youtube.com" || host.endsWith(".youtube.com") || host === "youtu.be" || host === "youtube-nocookie.com") return "YouTube";
    if (host.includes("riveroakstheatre") || host.includes("riveroaks")) return "River Oaks Theater";
    if (host === "calendar.google.com" || host === "google.com" || host.endsWith(".google.com")) return "Google Calendar";
    if (host.includes("outlook") || host.includes("office.com") || host.includes("live.com")) return "Outlook";
    if (host === "rottentomatoes.com" || host.endsWith(".rottentomatoes.com")) return "Rotten Tomatoes";
    return host || "another website";
  } catch {
    return "another website";
  }
}

export function isExternalHref(href: string): boolean {
  if (!href || href.startsWith("#") || href.startsWith("mailto:") || href.startsWith("tel:")) return false;
  try {
    const url = new URL(href, window.location.href);
    if (url.protocol !== "http:" && url.protocol !== "https:") return false;
    if (url.pathname.includes("/api/google/start")) return true;
    if (url.origin === window.location.origin) return false;
    if (API_BASE) {
      const apiOrigin = new URL(API_BASE).origin;
      if (url.origin === apiOrigin) return false;
    }
    return true;
  } catch {
    return false;
  }
}

const URL_PATTERN = /https?:\/\/[^\s<]+/g;

export function splitMessageLinks(body: string): { text: string; href?: string }[] {
  const parts: { text: string; href?: string }[] = [];
  let last = 0;
  for (const match of body.matchAll(URL_PATTERN)) {
    const href = match[0].replace(/[),.;!?]+$/, "");
    const start = match.index ?? 0;
    if (start > last) parts.push({ text: body.slice(last, start) });
    parts.push({ text: href, href });
    last = start + href.length;
  }
  if (last < body.length) parts.push({ text: body.slice(last) });
  return parts.length ? parts : [{ text: body }];
}
