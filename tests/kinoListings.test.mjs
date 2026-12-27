import assert from "node:assert/strict";
import test from "node:test";
import { parseKinoListings } from "../src/lib/kinoListings.ts";

const html = `
<div class="theater-date-section" data-date="2026-12-26">
  <div class="col theater-movie-col" data-st-title="Dune: Part Three" data-st-runtime="140" data-st-poster-path="/dune.jpg">
    <div class="movie-tile" style="background-image: url('https://image.tmdb.org/t/p/w780/dune.jpg')"></div>
    <a class="showtime" href="https://www.theriveroakstheatre.com/movies/RiverOaks/DUNE-PART-THREE/RS766665064103-133871000017">
      <span class="showtime-line">11:00 AM</span>
    </a>
  </div>
</div>`;

test("kino listings keep official River Oaks ticket ids and local dates", () => {
  const movies = parseKinoListings(html);
  assert.equal(movies[0].slug, "DUNE-PART-THREE");
  assert.equal(movies[0].title, "Dune: Part Three");
  assert.equal(movies[0].showings[0].id, "RS766665064103-133871000017");
  assert.equal(movies[0].showings[0].date, "2026-12-26");
  assert.equal(movies[0].showings[0].time, "11:00 AM");
  assert.match(movies[0].showings[0].ticket ?? "", /theriveroakstheatre\.com/);
});
