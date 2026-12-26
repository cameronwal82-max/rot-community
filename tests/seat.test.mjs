import assert from "node:assert/strict";
import test from "node:test";
import { cleanSeat } from "../src/lib/safe.ts";

test("seat labels keep a row and number", () => {
  assert.equal(cleanSeat(" h12 "), "H12");
  assert.equal(cleanSeat("AA4"), "AA4");
  assert.equal(cleanSeat("seat 4"), null);
  assert.equal(cleanSeat("H"), null);
});
