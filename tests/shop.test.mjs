import assert from "node:assert/strict";
import test from "node:test";
import { itemUnlocked, shopItem } from "../src/lib/shopCatalog.ts";

test("shop items unlock by count or movie", () => {
  const reel = shopItem("frame-reel");
  const dune = shopItem("badge-dune");
  assert.ok(reel && dune);
  assert.equal(itemUnlocked(reel, 4, new Set()), false);
  assert.equal(itemUnlocked(reel, 5, new Set()), true);
  assert.equal(itemUnlocked(dune, 20, new Set()), false);
  assert.equal(itemUnlocked(dune, 1, new Set(["DUNE-PART-THREE"])), true);
});
