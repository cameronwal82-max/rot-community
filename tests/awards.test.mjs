import assert from "node:assert/strict";
import test from "node:test";
import { pickMonthlyWinner } from "../src/lib/awardPick.ts";

test("film of the month is the most-voted nomination, then the earlier recommendation", () => {
  const winner = pickMonthlyWinner([
    { id: "late", votes: 2, created_at: "2026-12-20" },
    { id: "early", votes: 2, created_at: "2026-12-02" },
    { id: "solo", votes: 1, created_at: "2026-12-01" },
    { id: "none", votes: 0, created_at: "2026-12-03" },
  ]);
  assert.equal(winner?.id, "early");
  assert.equal(pickMonthlyWinner([{ id: "none", votes: 0, created_at: "2026-12-01" }]), null);
});
