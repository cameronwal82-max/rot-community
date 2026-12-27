import { CharacterMark } from "@/components/CharacterMark";
import { characterForTag } from "@/lib/ranks";
import { cleanTagStyle } from "@/lib/tagStyles";

export function actualName(person: { first_name?: string | null; display_name: string }): string {
  const first = person.first_name?.trim();
  if (first) return first;
  return person.display_name.replace(/\s+"[^"]*"\s*$/, "").trim() || person.display_name;
}

export function GamerTicket({
  tag,
  style,
  background,
}: {
  tag?: string | null;
  style?: string | null;
  background?: string;
}) {
  const text = tag?.trim();
  if (!text) return null;
  const look = cleanTagStyle(style);
  const character = characterForTag(text);
  return (
    <span className={`gamer-label style-${look} ${background ? `bg-${background}` : ""}`}>
      <span className="gamer-label-art" aria-hidden="true" />
      {character ? <CharacterMark icon={character.icon} /> : null}
      <span className="gamer-label-text">{text}</span>
    </span>
  );
}
