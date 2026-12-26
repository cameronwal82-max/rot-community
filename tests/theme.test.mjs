import test from "node:test";
import assert from "node:assert/strict";

function movieTheme(title, description = "") {
  const text = `${title} ${description}`.toLowerCase();
  if (text.includes("winter wonderland") || /\b(christmas|holiday|noel)\b/.test(text)) return "holiday";
  if (/dune|star trek|blade runner|solaris|wall-e|forbidden planet|2001|ghost in the shell|black hole|zardoz|terminator|robocop|iron giant|wild robot|lawnmower man|johnny mnemonic|hackers|big hero 6|artificial/.test(text)) {
    return "scifi";
  }
  if (/phantom fest|werwulf|suspiria|rocky horror|frogman|insectasy|critter|evilspeak|devil|damnation|horror/.test(text)) {
    return "horror";
  }
  if (/ever after|you've got mail|romance|love lenses|carol/.test(text)) return "romance";
  return "default";
}

test("movie themes follow title cues for holiday, sci-fi, and horror", () => {
  assert.equal(movieTheme("Winter Wonderland: CAROL"), "holiday");
  assert.equal(movieTheme("DUNE PART THREE"), "scifi");
  assert.equal(movieTheme("OK Computer: GHOST IN THE SHELL"), "scifi");
  assert.equal(movieTheme("WERWULF", "A harrowing tale of devotion, damnation and the devil within."), "horror");
  assert.equal(movieTheme("Phantom Fest: SUSPIRIA with Live Score"), "horror");
});
