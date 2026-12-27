import assert from "node:assert/strict";
import test from "node:test";
import { artForTitle } from "../src/lib/titleCatalog.ts";

test("equipped titles keep their illustrated banner art", () => {
  assert.equal(artForTitle("Midnight Projectionist"), "moon");
  assert.equal(artForTitle("Director"), "clap");
  assert.equal(artForTitle("Spice Walker"), "dune");
  assert.equal(artForTitle("Sudden Spotlight"), "spotlight");
  assert.equal(artForTitle("Custom Tag"), "ticket");
});
