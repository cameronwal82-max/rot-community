import assert from "node:assert/strict";
import test from "node:test";
import { cleanTagStyle, styleUnlocked, TAG_STYLES } from "../src/lib/tagStyles.ts";

test("gamer tag styles stay original cinema labels", () => {
  assert.equal(cleanTagStyle("film"), "film");
  assert.equal(cleanTagStyle("comic"), "comic");
  assert.equal(cleanTagStyle("Dune"), "ticket");
  assert.equal(cleanTagStyle(null), "ticket");
  assert.deepEqual(
    TAG_STYLES.map((style) => style.id),
    ["ticket", "film", "marquee", "clap", "poster", "vhs", "drivein", "neon", "noir", "drama", "comedy", "horror", "scifi", "romance", "animation", "thriller", "doc", "award", "comic"],
  );
});

test("special tag styles unlock by movies seen or the shop", () => {
  assert.equal(styleUnlocked("ticket", 0), true);
  assert.equal(styleUnlocked("comic", 4), false);
  assert.equal(styleUnlocked("comic", 5), true);
  assert.equal(styleUnlocked("award", 0, ["style-award"]), true);
});
