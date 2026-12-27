import assert from "node:assert/strict";
import test from "node:test";
import { characterForTag, DEFAULT_TAGS, prestigeFor, prestigeLevel, rankFor, rankPoints, shuffleTags, TAG_CATEGORIES, TITLE_TAGS } from "../src/lib/ranks.ts";
import { titleSets, titleUnlocked } from "../src/lib/titleCatalog.ts";

test("going with others earns the most, then movies seen and reviews", () => {
  assert.equal(rankPoints(1, 0), 8);
  assert.equal(rankPoints(0, 1), 5);
  assert.equal(rankPoints(0, 0, 0, 0, 1), 12);
  assert.ok(rankPoints(0, 0, 0, 0, 1) > rankPoints(1, 0));
  assert.ok(rankPoints(1, 0) > rankPoints(0, 1));
  assert.ok(rankPoints(0, 1) > rankPoints(0, 0, 1));
  assert.equal(rankFor(0).title, "Extra");
  assert.equal(rankFor(30).title, "Director");
  assert.equal(rankFor(80).title, "Showstopper");
  assert.equal(rankFor(160).title, "Oscar Winner");
  assert.equal(rankFor(500).next, null);
  assert.ok(rankFor(40).progress > 0);
  assert.equal(prestigeFor(49).prestige, 0);
  assert.equal(prestigeFor(50).prestige, 1);
  assert.equal(prestigeFor(52).label, "Prestige 1 · 52 movies");
  assert.equal(prestigeFor(100).prestige, 2);
  assert.equal(prestigeFor(150).prestige, 3);
  assert.equal(prestigeFor(12).label, "12 movies");
});

test("prestige rises every 50 River Oaks movies and never depends on a reset", () => {
  assert.equal(prestigeLevel(0), 0);
  assert.equal(prestigeLevel(50), 1);
  assert.equal(prestigeLevel(99), 1);
  assert.equal(prestigeLevel(100), 2);
  assert.equal(prestigeLevel(200), 4);
});

test("title banners stay in movie-themed sets of three", () => {
  const comedy = titleSets("comedy");
  assert.equal(comedy[0].length, 3);
  assert.equal(titleUnlocked({ id: "x", name: "Director", theme: "prestige", art: "clap", seen: 3 }, 2, new Set()), false);
  assert.equal(titleUnlocked({ id: "y", name: "Encore", theme: "prestige", art: "gold", prestige: 1 }, 50, new Set(), 1), true);
});

test("default tags are fun movie titles and character categories stay available", () => {
  assert.deepEqual([...DEFAULT_TAGS], ["Director", "Showstopper", "Oscar Winner"]);
  assert.ok(TITLE_TAGS.includes("Director"));
  assert.equal(TAG_CATEGORIES.some((category) => category.tags.includes("Row") || category.tags.includes("Seat")), false);
  assert.equal(characterForTag("Batman")?.emoji, "🦇");
  assert.equal(characterForTag("Indiana Jones")?.category, "movies");
  assert.equal(characterForTag("The Mask")?.icon, "grin");
  assert.equal(characterForTag("Pennywise")?.category, "horror");
  assert.ok(TAG_CATEGORIES.find((category) => category.id === "horror")?.tags.includes("Freddy Krueger"));
  assert.ok(TAG_CATEGORIES.find((category) => category.id === "creative")?.tags.includes("Popcorn Phantom"));
});

test("tag shuffle returns a short unique set", () => {
  const tags = shuffleTags(["A", "B", "C", "D"], 3);
  assert.equal(tags.length, 3);
  assert.equal(new Set(tags).size, 3);
});
