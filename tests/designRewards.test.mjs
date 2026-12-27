import assert from "node:assert/strict";
import test from "node:test";
import { DESIGN_REWARDS, designForCard, designForEmblem, liveTagNeeded, rewardMonth } from "../src/lib/designCatalog.ts";
import { designProgressItems } from "../src/lib/designCatalog.ts";
import { progressHint, progressUnlocked } from "../src/lib/progression.ts";

test("each January movie design has a calling card and matching emblem", () => {
  const movies = DESIGN_REWARDS.filter((item) => item.movie);
  assert.equal(movies.length, 20);
  for (const item of movies) {
    assert.equal(designForCard(item.cardId)?.id, item.id);
    assert.equal(designForEmblem(item.emblemId)?.id, item.id);
    assert.match(item.cardSrc, /^\/designs\/cards\//);
    assert.match(item.emblemSrc, /^\/designs\/emblems\//);
  }
});

test("monthly rewards unlock after 3 distinct movies in that month", () => {
  const items = designProgressItems().filter((item) => item.month === "2026-12");
  assert.equal(items.length, 2);
  for (const item of items) {
    assert.equal(item.need, 3);
    assert.equal(progressUnlocked(item, 0, new Set(), 0, { "2026-12": 2 }), false);
    assert.equal(progressUnlocked(item, 0, new Set(), 0, { "2026-12": 3 }), true);
    assert.equal(progressHint(item), "See 3 movies in December 2026");
  }
  const january = designProgressItems().find((item) => item.id === "card-design-ok-computer");
  assert.ok(january);
  assert.equal(progressUnlocked(january, 9, new Set(), 0, { "2027-01": 2, "2026-12": 8 }), false);
  assert.equal(progressUnlocked(january, 0, new Set(), 0, { "2027-01": 3 }), true);
});

test("reward month uses the showing date and only infers a single movie month", () => {
  assert.equal(rewardMonth("2026-12-31", ["2027-01-02"]), "2026-12");
  assert.equal(rewardMonth(null, ["2027-01-03", "2027-01-18"]), "2027-01");
  assert.equal(rewardMonth(null, ["2026-12-30", "2027-01-02"]), null);
});

test("a custom gamer tag stays visible when it differs from the baked card title", () => {
  assert.equal(liveTagNeeded("Spice Walker", "card-design-spice-emperor"), true);
  assert.equal(liveTagNeeded("Spice Emperor", "card-design-spice-emperor"), false);
  assert.equal(liveTagNeeded("Midnight Projectionist", "card-ticket"), true);
});
