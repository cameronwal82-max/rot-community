import { TitleBanner } from "@/components/TitleBanner";
import { artForTitle } from "@/lib/titleCatalog";

export function actualName(person: { first_name?: string | null; display_name: string }): string {
  const first = person.first_name?.trim();
  if (first) return first;
  return person.display_name.replace(/\s+"[^"]*"\s*$/, "").trim() || person.display_name;
}

export function GamerTicket({
  tag,
  compact = false,
}: {
  tag?: string | null;
  style?: string | null;
  background?: string;
  compact?: boolean;
}) {
  const text = tag?.trim();
  if (!text) return null;
  return <TitleBanner name={text} art={artForTitle(text)} compact={compact} />;
}
