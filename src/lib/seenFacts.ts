import { sql } from "./db";
import { newId } from "./ids";
import {
  listingFact,
  PREPARED_FACTS,
  publicFact,
  retryDelayMs,
  shuffleChoices,
  type FactQuestion,
  type PublicFact,
} from "./movieFacts";

const CHALLENGE_MS = 20 * 60 * 1000;
const HINT_AFTER_MISSES = 3;

function stampMs(value: string | null | undefined) {
  if (!value) return NaN;
  const normalized = value.includes("T") ? value : `${value.replace(" ", "T")}Z`;
  return Date.parse(normalized);
}

type MovieRow = {
  slug: string;
  title: string;
  runtime: number | null;
  rating: string | null;
};

async function movieRow(slug: string) {
  const rows = await sql<MovieRow>("select slug, title, runtime, rating from movies where slug = $1", [slug]);
  return rows[0] ?? null;
}

export async function questionForMovie(slug: string): Promise<FactQuestion> {
  const prepared = PREPARED_FACTS[slug];
  if (prepared) return prepared;
  const movie = await movieRow(slug);
  if (!movie) throw new Error("Unknown movie");
  const others = await sql<{ title: string }>("select title from movies where slug <> $1 order by title limit 8", [slug]);
  return listingFact(movie, others.map((row) => row.title));
}

async function attemptRow(profileId: string, movieSlug: string) {
  const rows = await sql<{ wrong_count: number; last_attempt_at: string | null; locked_until: string | null }>(
    "select wrong_count, last_attempt_at, locked_until from seen_fact_attempts where profile_id = $1 and movie_slug = $2",
    [profileId, movieSlug],
  );
  return rows[0] ?? { wrong_count: 0, last_attempt_at: null, locked_until: null };
}

function lockedMessage(until: string | null) {
  if (!until) return "";
  const wait = stampMs(until) - Date.now();
  if (!Number.isFinite(wait) || wait <= 0) return "";
  const seconds = Math.max(1, Math.ceil(wait / 1000));
  return `Wait ${seconds} seconds before trying again.`;
}

function hintFor(question: FactQuestion, wrongCount: number) {
  return wrongCount >= HINT_AFTER_MISSES ? question.hint : undefined;
}

export async function issueFactChallenge(profileId: string, movieSlug: string): Promise<PublicFact & { retryAfter?: number }> {
  const movie = await movieRow(movieSlug);
  if (!movie) throw new Error("Unknown movie");
  const attempt = await attemptRow(profileId, movieSlug);
  const locked = lockedMessage(attempt.locked_until);
  if (locked) throw new Error(locked);
  const question = await questionForMovie(movieSlug);
  const ids = [newId("ch_"), newId("ch_"), newId("ch_"), newId("ch_")];
  const shuffled = shuffleChoices(question, ids);
  const challengeId = newId("fq_");
  await sql(
    `insert into seen_fact_challenges (id, profile_id, movie_slug, prompt, choices_json, correct_id)
     values ($1, $2, $3, $4, $5, $6)`,
    [challengeId, profileId, movieSlug, question.prompt, JSON.stringify(shuffled.choices), shuffled.correctId],
  );
  return publicFact(challengeId, question.prompt, shuffled.choices, hintFor(question, Number(attempt.wrong_count ?? 0)));
}

export async function answerFactChallenge(profileId: string, movieSlug: string, challengeId: string, choiceId: string) {
  const attempt = await attemptRow(profileId, movieSlug);
  const locked = lockedMessage(attempt.locked_until);
  if (locked) return { correct: false, error: locked, hint: hintFor(await questionForMovie(movieSlug), Number(attempt.wrong_count ?? 0)) };
  if (attempt.last_attempt_at) {
    const elapsed = Date.now() - stampMs(attempt.last_attempt_at);
    if (Number.isFinite(elapsed) && elapsed < 800) return { correct: false, error: "Wait a moment before trying again." };
  }
  const rows = await sql<{
    id: string;
    movie_slug: string;
    choices_json: string;
    correct_id: string;
    created_at: string;
    solved_at: string | null;
  }>(
    "select id, movie_slug, choices_json, correct_id, created_at, solved_at from seen_fact_challenges where id = $1 and profile_id = $2",
    [challengeId, profileId],
  );
  const challenge = rows[0];
  if (!challenge || challenge.movie_slug !== movieSlug) return { correct: false, error: "That question expired. Open it again." };
  const age = Date.now() - stampMs(challenge.created_at);
  if (!Number.isFinite(age) || age > CHALLENGE_MS) return { correct: false, error: "That question expired. Open it again." };
  let choices: { id: string; label: string }[] = [];
  try {
    choices = JSON.parse(challenge.choices_json) as { id: string; label: string }[];
  } catch {
    choices = [];
  }
  if (!choices.some((choice) => choice.id === choiceId)) return { correct: false, error: "Choose one answer." };
  const correct = choiceId === challenge.correct_id;
  if (correct) {
    await sql("update seen_fact_challenges set solved_at = now() where id = $1 and profile_id = $2", [challengeId, profileId]);
    await sql(
      `insert into seen_fact_attempts (profile_id, movie_slug, wrong_count, last_attempt_at, locked_until)
       values ($1, $2, 0, now(), null)
       on conflict (profile_id, movie_slug) do update set wrong_count = 0, last_attempt_at = now(), locked_until = null`,
      [profileId, movieSlug],
    );
    return { correct: true };
  }
  const wrongCount = Number(attempt.wrong_count ?? 0) + 1;
  const delay = retryDelayMs(wrongCount);
  const lockedUntil = delay >= 20_000 ? new Date(Date.now() + delay).toISOString() : null;
  await sql(
    `insert into seen_fact_attempts (profile_id, movie_slug, wrong_count, last_attempt_at, locked_until)
     values ($1, $2, $3, now(), $4)
     on conflict (profile_id, movie_slug) do update set wrong_count = excluded.wrong_count, last_attempt_at = now(), locked_until = excluded.locked_until`,
    [profileId, movieSlug, wrongCount, lockedUntil],
  );
  const question = await questionForMovie(movieSlug);
  return {
    correct: false,
    error: lockedUntil ? lockedMessage(lockedUntil) || "Not quite. Try again." : "Not quite. Try again.",
    hint: hintFor(question, wrongCount),
  };
}

export async function requireSolvedFact(profileId: string, movieSlug: string, challengeId: string) {
  if (!challengeId) throw new Error("Answer a fact about this movie first.");
  const rows = await sql<{ movie_slug: string; solved_at: string | null; created_at: string }>(
    "select movie_slug, solved_at, created_at from seen_fact_challenges where id = $1 and profile_id = $2",
    [challengeId, profileId],
  );
  const challenge = rows[0];
  if (!challenge || challenge.movie_slug !== movieSlug || !challenge.solved_at) {
    throw new Error("Answer a fact about this movie first.");
  }
  const age = Date.now() - stampMs(challenge.solved_at);
  if (!Number.isFinite(age) || age > CHALLENGE_MS) throw new Error("That answer expired. Answer the fact again.");
}
