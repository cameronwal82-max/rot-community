import { creditActivity, POINT } from "./activity";
import { sql } from "./db";
import {
  QUOTE_MAX_GUESSES,
  publicQuote,
  quoteChoices,
  quoteForDate,
  revealQuote,
} from "./quotes";
import { chicagoToday } from "./time";

export type QuotePlayState = {
  date: string;
  quoteId: string;
  quote: string;
  choices: { id: string; label: string }[];
  points: number;
  maxGuesses: number;
  guesses: number;
  solved: boolean;
  revealed: boolean;
  awarded: boolean;
  locked: boolean;
  character?: string;
  movie?: string;
  year?: number;
};

type DailyRow = {
  quote_id: string;
  guesses: number;
  solved: boolean;
  revealed: boolean;
  awarded: boolean;
};

function today() {
  return chicagoToday();
}

async function readRow(profileId: string, date: string) {
  const rows = await sql<DailyRow>(
    `select quote_id, guesses, solved, revealed, awarded
     from quote_daily where profile_id = $1 and quote_date = $2`,
    [profileId, date],
  );
  return rows[0] ?? null;
}

function present(date: string, row: DailyRow | null): QuotePlayState {
  const base = publicQuote(date);
  const done = Boolean(row?.solved || row?.revealed);
  const state: QuotePlayState = {
    ...base,
    guesses: Number(row?.guesses ?? 0),
    solved: Boolean(row?.solved),
    revealed: Boolean(row?.revealed),
    awarded: Boolean(row?.awarded),
    locked: done,
  };
  if (done) Object.assign(state, revealQuote(date));
  return state;
}

export async function quoteState(profileId: string | null): Promise<QuotePlayState> {
  const date = today();
  if (!profileId) return present(date, null);
  return present(date, await readRow(profileId, date));
}

export async function answerQuote(profileId: string, choiceId: string): Promise<QuotePlayState & { correct: boolean; pointsAwarded: number }> {
  const date = today();
  const quote = quoteForDate(date);
  const choices = quoteChoices(quote, date);
  const choice = choices.find((item) => item.id === choiceId);
  if (!choice) throw new Error("Choose one of today's movies");

  await sql(
    `insert into quote_daily (profile_id, quote_date, quote_id, guesses, solved, revealed, awarded)
     values ($1, $2, $3, 0, false, false, false)
     on conflict do nothing`,
    [profileId, date, quote.id],
  );

  const current = await readRow(profileId, date);
  if (!current) throw new Error("Could not save today's quote");
  if (current.quote_id !== quote.id) throw new Error("Today's quote changed. Refresh and try again.");
  if (current.solved || current.revealed) {
    return { ...present(date, current), correct: Boolean(current.solved), pointsAwarded: 0 };
  }

  const guesses = Number(current.guesses) + 1;
  const correct = choice.label === quote.movie;
  const revealed = !correct && guesses >= QUOTE_MAX_GUESSES;
  let awarded = false;
  if (correct) {
    const credited = await creditActivity(profileId, "quote", date, { points: POINT.quote });
    const already = await sql<{ points: number }>(
      "select points from activity_credits where profile_id = $1 and kind = 'quote' and movie_key = $2 and reversed_at is null",
      [profileId, date],
    );
    awarded = credited || already.length > 0;
  }

  await sql(
    `update quote_daily
     set guesses = $3, solved = $4, revealed = $5, awarded = $6, last_choice = $7, updated_at = now()
     where profile_id = $1 and quote_date = $2 and solved = false and revealed = false`,
    [profileId, date, guesses, correct, revealed, awarded, choiceId],
  );

  const saved = await readRow(profileId, date);
  return {
    ...present(date, saved),
    correct,
    pointsAwarded: correct && awarded && !current.awarded ? POINT.quote : 0,
  };
}
