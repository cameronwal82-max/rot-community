import assert from "node:assert/strict";
import test from "node:test";
import { readIngestMovies } from "../src/lib/listingsIngest.ts";
import { generatedBadge } from "../src/lib/movieExtraRules.ts";
import { chicagoToday } from "../src/lib/time.ts";

const today = chicagoToday();

test("listing upload keeps River Oaks movies and rejects other ticket hosts", () => {
  const movies = readIngestMovies({
    movies: [
      {
        slug: "WERWULF",
        title: "WERWULF",
        link: "https://www.theriveroakstheatre.com/movie/RiverOaks/WERWULF",
        runtime: 120,
        rating: "R",
        posterUrl: "https://cdn.theatertoolkit.com/poster.jpg",
        showings: [
          {
            date: today,
            time: "7:45 PM",
            auditorium: "1",
            soldOut: false,
            ticket: "https://www.theriveroakstheatre.com/movies/RiverOaks/WERWULF/123",
            start: `${today}T19:45:00`,
            end: `${today}T21:45:00`,
          },
        ],
      },
    ],
  });
  assert.equal(movies[0].slug, "WERWULF");
  assert.equal(movies[0].showings[0].id, "123");
  assert.throws(
    () =>
      readIngestMovies({
        movies: [
          {
            slug: "WERWULF",
            title: "WERWULF",
            showings: [
              {
                date: today,
                time: "7:45 PM",
                ticket: "https://example.com/tickets",
                start: `${today}T19:45:00`,
              },
            ],
          },
        ],
      }),
    /River Oaks/,
  );
});

test("new River Oaks movies get a shop badge and no title-based gamer tags", () => {
  const badge = generatedBadge("WERWULF", "WERWULF");
  assert.equal(badge.movie, "WERWULF");
  assert.equal(badge.slot, "badge");
});
