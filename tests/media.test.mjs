import test from "node:test";
import assert from "node:assert/strict";

const {
  titlesMatch,
  trailerMatches,
  yearCompatible,
  youtubeSearchUrl,
} = await import("../src/lib/mediaMatch.ts");

test("remakes do not match a different year", () => {
  assert.equal(trailerMatches("Dune", 2021, "Dune (1984) Official Trailer"), false);
  assert.equal(trailerMatches("Dune", 2021, "Dune (2021) Official Trailer"), true);
  assert.equal(yearCompatible(2021, "Dune 1984 trailer"), false);
});

test("title match ignores punctuation and event prefixes", () => {
  assert.equal(titlesMatch("Essentials: MODERN TIMES", "Modern Times"), true);
  assert.equal(titlesMatch("Modern Times", "Match Me How To Find Love In Modern Times"), false);
  assert.equal(titlesMatch("Modern Times", "Modern Times Positive Women"), false);
  assert.equal(trailerMatches("Modern Times", 1936, "Modern Times (1936) ORIGINAL TRAILER [HD]"), true);
});

test("missing trailer falls back to a search link", () => {
  assert.match(youtubeSearchUrl("Werwulf", 2026), /youtube\.com\/results\?search_query=/);
});
