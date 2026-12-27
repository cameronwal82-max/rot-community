#!/usr/bin/env node
/**
 * Tuesday weekly check for a computer that can read the public River Oaks listings.
 * The hosted site cannot rely on that fetch. This script reads the public pages,
 * then sends them with the weekly check token. The site parses and saves them.
 *
 *   LISTINGS_INGEST_SECRET=... SITE_URL=https://rot-community.apps.grok.bot \
 *     node scripts/weekly-listings.mjs
 */
const THEATER_SITE = "https://www.theriveroakstheatre.com";
const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

const site = (process.env.SITE_URL || "https://rot-community.apps.grok.bot").replace(/\/$/, "");
const secret = process.env.LISTINGS_INGEST_SECRET?.trim() || "";
if (!secret) {
  console.error("Set LISTINGS_INGEST_SECRET from the app Secrets card.");
  process.exit(1);
}

function chicagoToday() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Chicago",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

function parseDateLinks(html) {
  const dates = new Set();
  const re = /[?&]date=(\d{1,2})\/(\d{1,2})\/(\d{4})/gi;
  let match;
  while ((match = re.exec(html))) {
    dates.add(`${match[3]}-${match[1].padStart(2, "0")}-${match[2].padStart(2, "0")}`);
  }
  return [...dates].sort();
}

function dateParam(iso) {
  const [year, month, day] = iso.split("-").map(Number);
  return `${month}/${day}/${year}`;
}

async function fetchHtml(url) {
  const response = await fetch(url, {
    headers: {
      "user-agent": UA,
      accept: "text/html,application/xhtml+xml",
      "accept-language": "en-US,en;q=0.9",
    },
    redirect: "follow",
  });
  const text = await response.text();
  if (!response.ok || /request has been blocked/i.test(text)) {
    throw new Error(`Theater fetch failed (${response.status})`);
  }
  return text;
}

async function theaterPages() {
  const today = chicagoToday();
  const indexHtml = await fetchHtml(`${THEATER_SITE}/movies`);
  const dates = parseDateLinks(indexHtml).filter((date) => date >= today).slice(0, 90);
  if (!dates.length) throw new Error("No listing dates");
  const pages = [];
  for (const date of dates) {
    const html = await fetchHtml(`${THEATER_SITE}/theater/nowplaying?locationKey=RiverOaks&date=${dateParam(date)}`);
    pages.push({ date, html });
  }
  return { weekly: true, pages };
}

async function kinoPayload() {
  const response = await fetch("https://kinocalendar.com/houston/theaters/river-oaks-theatre", {
    headers: { "user-agent": UA, accept: "text/html,application/xhtml+xml" },
  });
  const html = await response.text();
  if (!response.ok || html.length < 200) throw new Error(`Kino fetch failed (${response.status})`);
  return { weekly: true, kinoHtml: html };
}

let payload;
try {
  payload = await theaterPages();
} catch {
  payload = await kinoPayload();
}

const response = await fetch(`${site}/api/listings`, {
  method: "POST",
  headers: {
    authorization: `Bearer ${secret}`,
    "content-type": "application/json",
  },
  body: JSON.stringify(payload),
});
const result = await response.json().catch(() => ({}));
if (!response.ok || !result.ok) {
  console.error(result.error || `Listing upload failed (${response.status})`);
  process.exit(1);
}
console.log(`Saved ${result.movies} movies and ${result.showings} showtimes.`);
