import assert from "node:assert/strict";
import test from "node:test";
import {
  chicagoMonth,
  chicagoOffset,
  chicagoToday,
  formatChicagoStamp,
  formatWeek,
  toChicagoLocal,
  weekStartSunday,
} from "../src/lib/time.ts";
import { joinedBeforeStart } from "../src/lib/activityRules.ts";

test("today and month follow America/Chicago even when the clock is already the next UTC day", () => {
  const lateEvening = new Date("2026-12-27T01:30:00.000Z");
  assert.equal(chicagoToday(lateEvening), "2026-12-26");
  assert.equal(chicagoMonth(lateEvening), "2026-12");
  const afterMidnightChicago = new Date("2026-12-27T06:30:00.000Z");
  assert.equal(chicagoToday(afterMidnightChicago), "2026-12-27");
});

test("database timestamps convert to Chicago wall time", () => {
  assert.equal(toChicagoLocal("2026-12-27 01:14:20"), "2026-12-26T19:14:20");
  assert.equal(toChicagoLocal("2026-12-27T01:14:20.000Z"), "2026-12-26T19:14:20");
  assert.equal(toChicagoLocal("2026-12-27 01:14:20.822+00"), "2026-12-26T19:14:20");
  assert.equal(toChicagoLocal(new Date("2026-12-27T01:14:20.000Z")), "2026-12-26T19:14:20");
  assert.equal(toChicagoLocal("2026-12-26T19:00:00"), "2026-12-26T19:00:00");
  assert.equal(formatChicagoStamp("2026-12-27 01:14:20"), "Sat, Dec 26 · 7:14 PM CT");
});

test("joining before a Chicago showtime uses the stored instant, not the server zone", () => {
  const start = "2026-12-26T19:00:00";
  assert.equal(joinedBeforeStart("2026-12-27 00:30:00", start), true);
  assert.equal(joinedBeforeStart("2026-12-27 01:00:00", start), false);
  assert.equal(joinedBeforeStart("2026-12-27 01:14:20.822+00", start), false);
  assert.equal(joinedBeforeStart(new Date("2026-12-27T00:30:00.000Z"), start), true);
});

test("Chicago offsets cover standard time and daylight time", () => {
  assert.equal(chicagoOffset("2026-12-29T21:00:00"), "-06:00");
  assert.equal(chicagoOffset("2027-03-16T21:00:00"), "-05:00");
  assert.equal(chicagoOffset("2026-07-15T19:00:00"), "-05:00");
});

test("weeks that cross a month stay inside the selected month", () => {
  assert.equal(weekStartSunday("2026-12-31"), "2026-12-27");
  assert.equal(weekStartSunday("2027-01-01"), "2026-12-27");
  assert.equal(formatWeek("2026-12-27", "2026-12"), "Dec 27 – Dec 31");
  assert.equal(formatWeek("2026-12-27", "2027-01"), "Jan 1 – Jan 2");
  assert.equal(formatWeek("2027-01-31", "2027-01"), "Jan 31");
  assert.equal(formatWeek("2027-01-31", "2027-02"), "Feb 1 – Feb 6");
});

test("Tuesday 9 PM refresh stays on Chicago time", () => {
  assert.equal(new Date(`2026-12-29T21:00:00${chicagoOffset("2026-12-29T21:00:00")}`).toISOString(), "2026-12-30T03:00:00.000Z");
  assert.equal(new Date(`2027-03-16T21:00:00${chicagoOffset("2027-03-16T21:00:00")}`).toISOString(), "2027-03-17T02:00:00.000Z");
});
