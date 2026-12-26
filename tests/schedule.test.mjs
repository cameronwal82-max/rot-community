import test from "node:test";
import assert from "node:assert/strict";

function chicagoOffset(localIso) {
  const guess = new Date(`${localIso}-06:00`);
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Chicago",
    timeZoneName: "shortOffset",
    hour: "2-digit",
  }).formatToParts(guess);
  const name = parts.find((part) => part.type === "timeZoneName")?.value ?? "GMT-6";
  const match = name.match(/GMT([+-]\d{1,2})(?::?(\d{2}))?/);
  if (!match) return "-06:00";
  const hours = Number(match[1]);
  const mins = match[2] ?? "00";
  const sign = hours <= 0 ? "-" : "+";
  return `${sign}${String(Math.abs(hours)).padStart(2, "0")}:${mins}`;
}

test("Tuesday 9 PM Central uses standard time in winter and daylight time in summer", () => {
  assert.equal(chicagoOffset("2026-12-29T21:00:00"), "-06:00");
  assert.equal(new Date(`2026-12-29T21:00:00${chicagoOffset("2026-12-29T21:00:00")}`).toISOString(), "2026-12-30T03:00:00.000Z");
  assert.equal(chicagoOffset("2027-03-16T21:00:00"), "-05:00");
  assert.equal(new Date(`2027-03-16T21:00:00${chicagoOffset("2027-03-16T21:00:00")}`).toISOString(), "2027-03-17T02:00:00.000Z");
});
