import assert from "node:assert/strict";
import test from "node:test";
import { icsFile } from "../src/lib/calendar.ts";

test("apple calendar file uses the movie name, Chicago times, and River Oaks location", () => {
  const ics = icsFile(
    {
      title: "Dune Part Three",
      start: "2026-12-27T11:15:00",
      end: "2026-12-27T13:35:00",
      auditorium: "1",
      ticket: "https://www.theriveroakstheatre.com/movies/example",
      rating: "PG-13",
      runtime: 140,
    },
    "show-1",
  );
  assert.match(ics, /BEGIN:VCALENDAR/);
  assert.match(ics, /TZID:America\/Chicago/);
  assert.match(ics, /DTSTART;TZID=America\/Chicago:20261227T111500/);
  assert.match(ics, /DTEND;TZID=America\/Chicago:20261227T133500/);
  assert.match(ics, /SUMMARY:Dune Part Three/);
  assert.match(ics, /LOCATION:The River Oaks Theatre\\, 2009 W Gray St\\, Houston\\, TX 77019/);
  assert.match(ics, /\r\n/);
});
