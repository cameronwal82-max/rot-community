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

function addListedDate(dates, raw) {
  let value = String(raw || "").trim();
  try {
    value = decodeURIComponent(value);
  } catch {
    // Keep the raw value when it is not encoded.
  }
  const us = value.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (us) {
    const month = Number(us[1]);
    const day = Number(us[2]);
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      dates.add(`${us[3]}-${us[1].padStart(2, "0")}-${us[2].padStart(2, "0")}`);
    }
    return;
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) dates.add(value);
}

function parseDateLinks(html) {
  const dates = new Set();
  const linkRe = /[?&]date=([^"'&\s]+)/gi;
  let match;
  while ((match = linkRe.exec(html))) addListedDate(dates, match[1]);
  const dataRe = /data-date\s*=\s*["']([^"']+)["']/gi;
  while ((match = dataRe.exec(html))) addListedDate(dates, match[1]);
  return [...dates].sort();
}

function endOfUpcomingMonth(today) {
  const [year, month] = today.split("-").map(Number);
  return new Date(Date.UTC(year, month + 1, 0)).toISOString().slice(0, 10);
}

function datesThrough(from, to) {
  const dates = [];
  const [year, month, day] = from.split("-").map(Number);
  const cursor = new Date(Date.UTC(year, month - 1, day));
  while (cursor.toISOString().slice(0, 10) <= to) {
    dates.push(cursor.toISOString().slice(0, 10));
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return dates;
}

function listingDates(html, today) {
  const listed = parseDateLinks(html).filter((date) => date >= today);
  const end = endOfUpcomingMonth(today);
  if (listed.length === 0 || listed[listed.length - 1] < end) {
    return [...new Set([...listed, ...datesThrough(today, end)])].sort();
  }
  return listed;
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
  const dates = listingDates(indexHtml, today).slice(0, 120);
  if (!dates.length) throw new Error("No listing dates");
  const pages = [];
  for (const date of dates) {
    try {
      const html = await fetchHtml(`${THEATER_SITE}/theater/nowplaying?locationKey=RiverOaks&date=${dateParam(date)}`);
      pages.push({ date, html });
    } catch {
      // A day with no River Oaks page should not stop the rest of the week.
    }
  }
  if (!pages.length) throw new Error("No listing dates");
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
