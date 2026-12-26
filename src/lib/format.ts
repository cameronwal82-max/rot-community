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
