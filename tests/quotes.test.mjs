import assert from "node:assert/strict";
import test from "node:test";
import { MOVIE_QUOTES, publicQuote, quoteChoices, quoteForDate, revealQuote } from "../src/lib/quotes.ts";
import { chicagoToday } from "../src/lib/time.ts";

test("the quote bank keeps AFI as the core and adds verified newer films", () => {
  assert.equal(MOVIE_QUOTES.filter((item) => item.source === "AFI").length, 100);
  assert.ok(MOVIE_QUOTES.filter((item) => item.source === "Wikiquote").length >= 12);
  assert.equal(new Set(MOVIE_QUOTES.map((item) => item.id)).size, MOVIE_QUOTES.length);
  for (const item of MOVIE_QUOTES) {
    assert.ok(item.quote.trim(), item.id);
    assert.ok(item.character.trim(), item.id);
    assert.ok(item.movie.trim(), item.id);
    assert.ok(item.year >= 1927 && item.year <= 2026, item.id);
  }
  assert.equal(MOVIE_QUOTES[0].quote, "Frankly, my dear, I don't give a damn.");
  assert.equal(MOVIE_QUOTES[0].movie, "Gone with the Wind");
  assert.equal(MOVIE_QUOTES[0].year, 1939);
});

test("the daily quote stays the same for a Chicago date and hides the movie until reveal", () => {
  const date = "2026-12-28";
  const first = quoteForDate(date);
  const second = quoteForDate(date);
  assert.equal(first.id, second.id);
  const published = publicQuote(date);
  assert.equal(published.quote, first.quote);
  assert.equal("movie" in published, false);
  assert.equal("character" in published, false);
  assert.equal("year" in published, false);
  assert.equal(published.choices.length, 4);
  assert.equal(new Set(published.choices.map((choice) => choice.label)).size, 4);
  assert.ok(published.choices.some((choice) => choice.label === first.movie));
  const revealed = revealQuote(date);
  assert.equal(revealed.movie, first.movie);
  assert.equal(revealed.character, first.character);
  assert.equal(revealed.year, first.year);
  assert.notEqual(quoteForDate("2026-12-29").id === first.id && quoteForDate("2026-12-30").id === first.id, true);
});

test("quote choices stay stable for the same Chicago date", () => {
  const date = chicagoToday();
  const quote = quoteForDate(date);
  assert.deepEqual(quoteChoices(quote, date), quoteChoices(quote, date));
});
