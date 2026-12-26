export type MovieTheme = "horror" | "scifi" | "holiday" | "romance" | "comedy" | "animation" | "classic" | "default";

export function movieTheme(movie: { title: string; slug?: string; description?: string | null }): MovieTheme {
  const text = `${movie.title} ${movie.slug ?? ""} ${movie.description ?? ""}`.toLowerCase();
  if (text.includes("winter wonderland") || /\b(christmas|holiday|noel)\b/.test(text)) return "holiday";
  if (
    /dune|star trek|blade runner|solaris|wall-e|forbidden planet|2001|ghost in the shell|black hole|zardoz|terminator|robocop|iron giant|wild robot|lawnmower man|johnny mnemonic|hackers|big hero 6|artificial/.test(
      text,
    )
  ) {
    return "scifi";
  }
  if (/phantom fest|werwulf|suspiria|rocky horror|frogman|insectasy|critter|evilspeak|devil|damnation|horror/.test(text)) {
    return "horror";
  }
  if (/ever after|you've got mail|romance|love lenses|carol/.test(text)) return "romance";
  if (/office space|modern times|grand budapest|hudsucker|thin man|the debut|problemista|female trouble/.test(text)) {
    return "comedy";
  }
  if (/tangles|claude|mr mistif|animation/.test(text)) return "animation";
  if (/2046|paris, texas|diva|restoration|essentials|cecil b/.test(text)) return "classic";
  return "default";
}

export function themeEmoji(theme: MovieTheme): string {
  if (theme === "horror") return "👻";
  if (theme === "scifi") return "✨";
  if (theme === "holiday") return "❄️";
  if (theme === "romance") return "💌";
  if (theme === "comedy") return "😄";
  if (theme === "animation") return "🎨";
  if (theme === "classic") return "🎞️";
  return "🎬";
}

export function themeParticles(theme: MovieTheme): string[] {
  if (theme === "horror") return ["👻", "🕯️", "🌙", "👻"];
  if (theme === "scifi") return ["✨", "⭐", "🪐", "✨"];
  if (theme === "holiday") return ["❄️", "❅", "✨", "❄️"];
  if (theme === "romance") return ["💌", "✨", "🌹", "💌"];
  if (theme === "comedy") return ["😄", "🍿", "✨", "😄"];
  if (theme === "animation") return ["🎨", "✨", "⭐", "🎨"];
  if (theme === "classic") return ["🎞️", "📽️", "✨", "🎞️"];
  return ["🍿", "🎞️", "🎟️", "✨"];
}
