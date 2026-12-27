import assert from "node:assert/strict";
import test from "node:test";
import { blockedRecommendation } from "../src/lib/recommendRules.ts";

test("recommendations reject 70mm and IMAX labels", () => {
  assert.equal(blockedRecommendation("Dune Part Three"), false);
  assert.equal(blockedRecommendation("Dune 70mm"), true);
  assert.equal(blockedRecommendation("Dune IMAX"), true);
  assert.equal(blockedRecommendation("See it in 70 mm"), true);
});
