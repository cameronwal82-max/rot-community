import assert from "node:assert/strict";
import test from "node:test";
import { endOfUpcomingMonth, listingDates, parseDateLinks } from "../src/lib/parse.ts";

const theaterDates = `
<div class="dates">
  <div class="dates__item active" data-date="12/26/2026" role="listitem">December 26 Today</div>
  <div class="dates__item" data-date="12/31/2026" role="listitem">December 31 Thursday</div>
  <div class="dates__item" data-date="1/1/2027" role="listitem">January 1 Friday</div>
  <div class="dates__item" data-date="1/31/2027" role="listitem">January 31 Sunday</div>
  <a href="/theater/nowplaying?locationKey=RiverOaks&date=2/1/2027">February 1</a>
</div>
`;

test("River Oaks dates come from data-date and date links", () => {
  assert.deepEqual(parseDateLinks(theaterDates), [
    "2026-12-26",
    "2026-12-31",
    "2027-01-01",
    "2027-01-31",
    "2027-02-01",
  ]);
});

test("missing dates fall back through the end of the upcoming month", () => {
  assert.equal(endOfUpcomingMonth("2026-12-26"), "2027-01-31");
  const dates = listingDates("<html><body>Now Playing</body></html>", "2026-12-26");
  assert.equal(dates[0], "2026-12-26");
  assert.equal(dates.at(-1), "2027-01-31");
  assert.equal(dates.includes("2027-01-01"), true);
});

test("listed dates stay in place when they already reach the upcoming month", () => {
  const dates = listingDates(theaterDates, "2026-12-26");
  assert.deepEqual(dates, ["2026-12-26", "2026-12-31", "2027-01-01", "2027-01-31", "2027-02-01"]);
});
