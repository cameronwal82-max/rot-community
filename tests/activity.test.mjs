import assert from "node:assert/strict";
import test from "node:test";
import { joinedBeforeStart, showingHasEnded, showingsOverlap, showDateOf } from "../src/lib/activityRules.ts";

const evening = {
  id: "s1",
  movie_slug: "WERWULF",
  start_local: "2026-12-20T19:00:00",
  end_local: "2026-12-20T21:00:00",
};

test("movie credit requires joining before start and waiting until the showing ends", () => {
  assert.equal(joinedBeforeStart("2026-12-20T18:00:00", evening.start_local), true);
  assert.equal(joinedBeforeStart("2026-12-20T19:00:00", evening.start_local), false);
  assert.equal(showingHasEnded(evening, "2026-12-20T20:59:00"), false);
  assert.equal(showingHasEnded(evening, "2026-12-20T21:00:00"), true);
  assert.equal(showDateOf(evening), "2026-12-20");
});

test("overlapping showings cannot both earn attendance credit", () => {
  const later = { ...evening, id: "s2", start_local: "2026-12-20T20:00:00", end_local: "2026-12-20T22:00:00" };
  const nextDay = { ...evening, id: "s3", start_local: "2026-12-21T19:00:00", end_local: "2026-12-21T21:00:00" };
  assert.equal(showingsOverlap(evening, later), true);
  assert.equal(showingsOverlap(evening, nextDay), false);
});
