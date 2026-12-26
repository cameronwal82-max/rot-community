import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

test("seed has 68 movies and 275 showtimes", async () => {
  const seed = JSON.parse(await readFile(new URL("../data/seed.json", import.meta.url), "utf8"));
  assert.equal(seed.movies.length, 68);
  assert.equal(seed.movies.reduce((n, movie) => n + movie.showings.length, 0), 275);
});

test("seed includes Werwulf, Monday and Wednesday showtimes, and special events", async () => {
  const seed = JSON.parse(await readFile(new URL("../data/seed.json", import.meta.url), "utf8"));
  const werwulf = seed.movies.find((movie) => movie.slug === "WERWULF");
  assert.ok(werwulf);
  assert.equal(werwulf.showings.length, 50);
  const days = new Set(seed.movies.flatMap((movie) => movie.showings.map((showing) => new Date(`${showing.date}T12:00:00Z`).getUTCDay())));
  assert.equal(days.has(1), true);
  assert.equal(days.has(3), true);
  assert.equal(seed.movies.some((movie) => /QA|FEST|PREMIERE|LIVE|SHOWCASE|RERUN|revival/i.test(movie.title) || /QA|FEST|PREMIERE/.test(movie.slug)), true);
});

test("letterboxd map only uses verified film URLs", async () => {
  const links = JSON.parse(await readFile(new URL("../data/letterboxd.json", import.meta.url), "utf8"));
  const seed = JSON.parse(await readFile(new URL("../data/seed.json", import.meta.url), "utf8"));
  const slugs = new Set(seed.movies.map((movie) => movie.slug));
  for (const [slug, url] of Object.entries(links)) {
    assert.equal(slugs.has(slug), true);
    assert.match(url, /^https:\/\/letterboxd\.com\/film\//);
  }
  assert.equal(Object.keys(links).length, 49);
});
