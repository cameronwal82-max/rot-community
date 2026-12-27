import assert from "node:assert/strict";
import test from "node:test";
import { PROGRESS_ITEMS, progressHint, progressUnlocked } from "../src/lib/progression.ts";

test("gold emblems unlock at 50 movies and jeweled emblems at 100", () => {
  const gold = PROGRESS_ITEMS.find((item) => item.id === "emblem-gold-ticket");
  const jewel = PROGRESS_ITEMS.find((item) => item.id === "emblem-jewel-star");
  const starter = PROGRESS_ITEMS.find((item) => item.id === "emblem-ticket");
  assert.ok(gold && jewel && starter);
  assert.equal(progressUnlocked(starter, 0, new Set()), true);
  assert.equal(progressUnlocked(gold, 49, new Set()), false);
  assert.equal(progressUnlocked(gold, 50, new Set()), true);
  assert.equal(progressUnlocked(jewel, 99, new Set()), false);
  assert.equal(progressUnlocked(jewel, 100, new Set()), true);
  assert.equal(progressHint(gold), "See 50 movies");
  assert.equal(progressHint(jewel), "See 100 movies");
});

test("prestige emblems stay locked until the matching prestige rank", () => {
  const encore = PROGRESS_ITEMS.find((item) => item.id === "emblem-prestige-encore");
  assert.ok(encore);
  assert.equal(progressUnlocked(encore, 80, new Set(), 0), false);
  assert.equal(progressUnlocked(encore, 80, new Set(), 1), true);
});
