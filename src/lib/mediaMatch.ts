const PREFIX = /^(?:advance screening|cozy cinema|essentials|ok computer|winter wonderland|cinema spelunking|phantom fest|ishida dance company presents|new restoration|live event|poison girl presents|french premiere presents)\s*[:#-]?\s*/i;

export function filmTitle(title: string): string {
  const stripped = title
    .replace(/\s+with filmmaker q&a\s*$/i, "")
    .replace(PREFIX, "")
    .replace(/\s+/g, " ")
    .trim();
  return stripped || title.trim();
}

export function normalizeTitle(title: string): string {
  return filmTitle(title)
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\b(the|a|an)\b/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function titlesMatch(movieTitle: string, candidateTitle: string): boolean {
  const movie = normalizeTitle(movieTitle);
  const candidate = normalizeTitle(candidateTitle.replace(/\(\d{4}\)/g, " "));
  if (!movie || !candidate) return false;
  return movie === candidate;
}

export function yearsIn(text: string): number[] {
  return [...text.matchAll(/\b(19\d{2}|20\d{2})\b/g)].map((match) => Number(match[1]));
}

export function yearCompatible(expected: number | null, text: string): boolean {
  if (expected == null) return true;
  const years = yearsIn(text);
  if (years.length === 0) return true;
  return years.includes(expected);
}

export function trailerLooksOfficial(title: string, author: string): boolean {
  const text = `${title} ${author}`.toLowerCase();
  return /\bofficial\b/.test(text) || /\btrailer\b/.test(text);
}

export function trailerMatches(movieTitle: string, year: number | null, videoTitle: string): boolean {
  const cleaned = videoTitle
    .replace(/\b(official|original|hd|4k|trailer|teaser|video)\b/gi, " ")
    .replace(/\[[^\]]*\]/g, " ");
  if (!titlesMatch(movieTitle, cleaned)) return false;
  if (!yearCompatible(year, videoTitle)) return false;
  if (year != null && yearsIn(videoTitle).length > 0 && !yearsIn(videoTitle).includes(year)) return false;
  return /\b(trailer|official)\b/i.test(videoTitle);
}

export function youtubeId(url: string): string | null {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^www\./, "");
    if (host === "youtu.be") {
      const id = parsed.pathname.split("/").filter(Boolean)[0] ?? "";
      return /^[\w-]{11}$/.test(id) ? id : null;
    }
    if (host === "youtube.com" || host === "m.youtube.com" || host === "youtube-nocookie.com") {
      const id = parsed.searchParams.get("v") || parsed.pathname.split("/").filter(Boolean).pop() || "";
      return /^[\w-]{11}$/.test(id) ? id : null;
    }
    return null;
  } catch {
    return null;
  }
}

export function youtubeWatchUrl(id: string): string {
  return `https://www.youtube.com/watch?v=${id}`;
}

export function youtubeSearchUrl(title: string, year: number | null): string {
  const query = [filmTitle(title), year ? String(year) : "", "trailer"].filter(Boolean).join(" ");
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;
}
