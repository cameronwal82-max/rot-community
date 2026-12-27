import assert from "node:assert/strict";
import test from "node:test";
import {
  hintRevealsAnswer,
  listingFact,
  PREPARED_FACTS,
  publicFact,
  retryDelayMs,
  shuffleChoices,
} from "../src/lib/movieFacts.ts";

const CATALOG = [
  "Winter-Wonderland-2046",
  "Advance-Screening-TANGLES---Presented-by-the-Queer-Movie-Club",
  "ALL-OF-A-SUDDEN",
  "Phantom-Fest-AMOGHA-NA-Premiere---YOU-ARE-THE-FILM-Texas-Premiere-Double-Feature",
  "ARTIFICIAL",
  "BRAINS-ON-LIVE-YOUR-BRAIN-IS-MAGIC",
  "CABALI-AND-THE-TIKI-MUG-OBSESSION-with-Filmmaker-QA",
  "CAMERON-WINTER-AT-CARNEGIE-HALL",
  "Winter-Wonderland-CAROL",
  "Cinema-Spelunking--18",
  "Cozy-Cinema-EVER-AFTER-A-CINDERELLA-STORY",
  "DUNE-PART-THREE",
  "EDIE-ARNOLD-IS-A-LOSER-with-Filmmaker-QA",
  "FILMMAKER-SHOWCASE-0127",
  "FROGMAN--FROGMAN-RETURNS--QA-w-Anthony-Cousins",
  "Winter-Wonderland-FEMALE-TROUBLE",
  "OK-Computer-FORBIDDEN-PLANET",
  "French-Premiere-Presents-CLAUDE-MR-MISTIF",
  "Phantom-Fest-INSECTASY",
  "JANE-ELLIOT-AGAINST-THE-WORLD",
  "LIGHT-PILLAR",
  "LOVE-LENSES---World-Premiere--Cast-and-Crew-QA",
  "Live-Event-HUNTING-THE-IRISH-HEIRESS",
  "MINOTAUR",
  "Essentials-MODERN-TIMES",
  "New-Restoration-CECIL-B-DEMENTED",
  "New-Restoration-GOODBYE-SOUTH-GOODBYE",
  "OK-Computer-2001-A-SPACE-ODYSSEY",
  "OK-Computer-BIG-HERO-6",
  "OK-Computer-BLADE-RUNNER-2049-Presented-by-Bedrock-City-Comics-Co",
  "OK-Computer-BLADE-RUNNER-THE-FINAL-CUT-Presented-by-Bedrock-City-Comics-Co",
  "OK-Computer-DIRE-DUPLICITY",
  "OK-Computer-EVILSPEAK",
  "OK-Computer-GHOST-IN-THE-SHELL",
  "OK-Computer-HACKERS",
  "OK-Computer-JOHNNY-MNEMONIC-IN-BLACK-AND-WHITE",
  "OK-Computer-THE-WILD-ROBOT",
  "OK-Computer-OFFICE-SPACE",
  "PHANTOM-FEST-Enter-the-Woo-niverse-A-FACEOFF-30th-Anniversary-Screening--Blowout",
  "ISHIDA-Dance-Company-Presents-PARIS-TEXAS",
  "Phantom-Fest-REMOTE-Houston-Premiere--QA-with-director-Steven-DeGennaro",
  "Phantom-Fest-SUSPIRIA-with-Live-Score",
  "Phantom-Fest-YOU-ARE-NOW-ENTERING-THE-CRITTER-DIMENSION",
  "Poison-Girl-Presents-DIVA",
  "OK-Computer-PROBLEMISTA",
  "ROCKY-HORROR-PICTURE-SHOW-with-The-Royal-Mystic-Order-of-CHAOS",
  "OK-Computer-ROBOCOP",
  "OK-Computer-SNEAKERS",
  "OK-Computer-SOLARIS",
  "OK-Computer-STAR-TREK-FIRST-CONTACT",
  "STRAIGHT-CIRCLE",
  "TANGLES",
  "THE-BULLDOGS-with-Filmmaker-QA",
  "OK-Computer-THE-BLACK-HOLE",
  "THE-DEBUT",
  "Winter-Wonderland-THE-GRAND-BUDAPEST-HOTEL",
  "Winter-Wonderland-THE-HUDSUCKER-PROXY",
  "OK-Computer-THE-IRON-GIANT",
  "OK-Computer-THE-LAWNMOWER-MAN",
  "OK-Computer-THE-SOCIAL-NETWORK",
  "OK-Computer-THE-TERMINATOR",
  "Winter-Wonderland-THE-THIN-MAN",
  "TUTU",
  "UGLY-CRY",
  "OK-Computer-WALL-E",
  "WERWULF",
  "x",
  "OK-Computer-YOUVE-GOT-MAIL",
  "OK-Computer-ZARDOZ",
];

test("every current catalog movie has one verified question and a hint that does not give away the answer", () => {
  assert.equal(CATALOG.length, 69);
  for (const slug of CATALOG) {
    const question = PREPARED_FACTS[slug];
    assert.ok(question, slug);
    assert.equal(new Set([question.correct, ...question.wrong]).size, 4, slug);
    assert.equal(question.wrong.includes(question.correct), false, slug);
    assert.ok(question.hint.trim(), slug);
    assert.equal(hintRevealsAnswer(question), false, `${slug}: ${question.hint}`);
  }
});

test("prepared movie facts are multiple choice and do not include the answer or hint in the public payload", () => {
  const question = PREPARED_FACTS["DUNE-PART-THREE"];
  assert.ok(question);
  assert.equal(question.correct, "Denis Villeneuve");
  const shuffled = shuffleChoices(question, ["a", "b", "c", "d"]);
  const published = publicFact("fq_test", question.prompt, shuffled.choices);
  assert.equal(published.choices.length, 4);
  assert.equal("correct" in published, false);
  assert.equal("hint" in published, false);
  assert.equal(JSON.stringify(published).includes(question.hint), false);
  const withHint = publicFact("fq_test", question.prompt, shuffled.choices, question.hint);
  assert.equal(withHint.hint, question.hint);
});

test("listing fallback for future movies includes a hint that does not give away the answer", () => {
  const question = listingFact({ title: "A New River Oaks Film", runtime: 108, rating: "NR" });
  assert.equal(question.correct, "108 minutes");
  assert.equal(question.source, "River Oaks listing");
  assert.equal(new Set([question.correct, ...question.wrong]).size, 4);
  assert.equal(hintRevealsAnswer(question), false);
  assert.equal(question.hint.includes("108"), false);
});

test("rate limiting still allows three misses and another answer", () => {
  assert.equal(retryDelayMs(1), 800);
  assert.equal(retryDelayMs(3), 800);
  assert.equal(retryDelayMs(4), 800);
  assert.equal(retryDelayMs(8), 20_000);
});
