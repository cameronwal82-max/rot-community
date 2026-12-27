const SMALL = new Set(["a", "an", "and", "as", "at", "but", "by", "for", "in", "of", "on", "or", "the", "to", "with"]);

export function formatMemberName(firstName: string, nickname?: string | null): string {
  const first = firstName.trim();
  const nick = nickname?.trim();
  return nick ? `${first} "${nick}"` : first;
}

export function displayTitle(title: string): string {
  if (title !== title.toUpperCase()) return title;
  return title
    .toLowerCase()
    .split(/(\s+|[-/:])/)
    .map((part, index) => {
      if (!/[a-z0-9]/i.test(part)) return part;
      if (index > 0 && SMALL.has(part)) return part;
      return part.charAt(0).toUpperCase() + part.slice(1);
    })
    .join("");
}

export function unlockMovieName(title: string): string {
  let text = title
    .replace(/\s*\([^)]*presented by[^)]*\)/gi, "")
    .replace(/\s+with\s+.+$/i, "")
    .replace(/\s+-\s+Presented by\s+.+$/i, "")
    .replace(/\s+Presented by\s+.+$/i, "")
    .replace(/^(OK Computer|Phantom Fest|New Restoration|Essentials|Cozy Cinema|Advance Screening|French Premiere Presents|Poison Girl Presents)\s*:?\s*/i, "")
    .replace(/^Cinema Spelunking\s*:?\s*/i, "Cinema Spelunking ")
    .replace(/[\s:–-]+$/g, "")
    .trim();
  text = displayTitle(text);
  if (/carnegie hall/i.test(text) || /carnegie hall/i.test(title)) return "Carnegie Hall";
  return text || displayTitle(title);
}
