import assert from "node:assert/strict";
import test from "node:test";
import { destinationName, splitMessageLinks } from "../src/lib/externalLink.ts";

test("names the destination for common outside sites", () => {
  assert.equal(destinationName("https://letterboxd.com/film/dune-part-two/"), "Letterboxd");
  assert.equal(destinationName("https://www.youtube.com/watch?v=abcdefghijk"), "YouTube");
  assert.equal(destinationName("https://calendar.google.com/calendar/render?action=TEMPLATE"), "Google Calendar");
  assert.equal(destinationName("https://rot-community.apps.grok.bot/api/google/start"), "Google Calendar");
});

test("splits chat text into plain text and links", () => {
  const parts = splitMessageLinks("See https://letterboxd.com/film/dune-part-two/ tonight.");
  assert.equal(parts[0].text, "See ");
  assert.equal(parts[1].href, "https://letterboxd.com/film/dune-part-two/");
  assert.equal(parts[2].text, " tonight.");
});
