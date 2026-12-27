import assert from "node:assert/strict";
import test from "node:test";
import { nextCelebration } from "../src/lib/celebration.ts";

test("celebrations rotate through popcorn, spotlight, and star", () => {
  assert.equal(nextCelebration(null), "popcorn");
  assert.equal(nextCelebration("popcorn"), "spotlight");
  assert.equal(nextCelebration("spotlight"), "star");
  assert.equal(nextCelebration("star"), "popcorn");
});
