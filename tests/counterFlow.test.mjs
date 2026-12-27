import assert from "node:assert/strict";
import test from "node:test";
import { compareCounterItems, planNeedsTicket } from "../src/lib/counterFlow.ts";

test("need ticket is true until a ticket is saved", () => {
  assert.equal(planNeedsTicket(false), true);
  assert.equal(planNeedsTicket(null), true);
  assert.equal(planNeedsTicket(true), false);
});

test("counter flow keeps going first, then interested, and need-ticket items first", () => {
  const rows = [
    { status: "interested", hasTicket: false, start: "2026-12-27T10:15" },
    { status: "going", hasTicket: true, start: "2027-01-14T18:00" },
    { status: "going", hasTicket: false, start: "2026-12-27T11:15" },
    { status: "interested", hasTicket: false, start: "2026-12-28T19:00" },
  ];
  const ordered = [...rows].sort(compareCounterItems);
  assert.deepEqual(
    ordered.map((row) => `${row.status}:${row.hasTicket ? "ticket" : "need"}:${row.start}`),
    [
      "going:need:2026-12-27T11:15",
      "going:ticket:2027-01-14T18:00",
      "interested:need:2026-12-27T10:15",
      "interested:need:2026-12-28T19:00",
    ],
  );
});
