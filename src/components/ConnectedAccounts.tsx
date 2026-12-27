"use client";

import { useEffect, useState } from "react";
import { api, apiUrl } from "@/lib/clientApi";

type Connections = {
  googleConfigured: boolean;
  googleConnected: boolean;
  calendarId: string | null;
  calendarSummary: string | null;
  letterboxdUsername: string | null;
  letterboxdProfile: string | null;
};

export function ConnectedAccounts({
  onChange,
  googleLocked = false,
}: {
  onChange?: (connections: Connections) => void;
  googleLocked?: boolean;
}) {
  const [connections, setConnections] = useState<Connections | null>(null);
  const [letterboxd, setLetterboxd] = useState("");
  const [calendars, setCalendars] = useState<{ id: string; summary: string }[]>([]);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");

  async function load() {
    const data = await api<Connections>("/api/connections");
    setConnections(data);
    setLetterboxd(data.letterboxdProfile ?? "");
    onChange?.(data);
    if (data.googleConnected) {
      const listed = await api<{ calendars: { id: string; summary: string }[] }>("/api/google/calendars").catch(() => ({
        calendars: [],
      }));
      setCalendars(listed.calendars);
    } else {
      setCalendars([]);
    }
  }

  useEffect(() => {
    void load().catch((err) => setError(err instanceof Error ? err.message : "Could not load accounts"));
    const params = new URLSearchParams(window.location.search);
    if (params.get("google") === "connected") setNote("Google Calendar connected.");
    if (params.get("google") === "error") setError("Google Calendar could not be connected.");
  }, []);

  return (
    <div className="accounts stack">
      <p className="eyebrow">Connected accounts</p>
      <p className="hint">Optional extras. A display name is still all you need to join.</p>

      <div className="account-card">
        <strong>Google Calendar</strong>
        <p className="hint">
          Connect your own Google account, choose a calendar, and add a showing as an event. Calendar links still work without connecting.
        </p>
        {googleLocked ? (
          <p className="hint">Create an optional login to save your profile and connect Google Calendar. Calendar links still work without a login. Everything stays free.</p>
        ) : !connections?.googleConfigured ? (
          <p className="hint">Google Calendar connection is not set up on this site yet. Use the calendar links on each showing.</p>
        ) : connections.googleConnected ? (
          <>
            <p className="hint">
              Connected{connections.calendarSummary ? ` · ${connections.calendarSummary}` : " · choose a calendar"}
            </p>
            <select
              value={connections.calendarId ?? ""}
              onChange={(e) =>
                void api("/api/google/calendar", {
                  method: "POST",
                  body: JSON.stringify({ calendarId: e.target.value }),
                })
                  .then(() => load())
                  .catch((err) => setError(err.message))
              }
            >
              <option value="">Choose a calendar</option>
              {calendars.map((calendar) => (
                <option key={calendar.id} value={calendar.id}>
                  {calendar.summary}
                </option>
              ))}
            </select>
            <button
              className="ghost"
              type="button"
              onClick={() =>
                void api("/api/google/disconnect", { method: "POST", body: "{}" })
                  .then(() => load())
                  .catch((err) => setError(err.message))
              }
            >
              Disconnect Google Calendar
            </button>
          </>
        ) : (
          <a className="primary account-link" href={apiUrl("/api/google/start")}>
            Connect Google Calendar
          </a>
        )}
      </div>

      <div className="account-card">
        <strong>Letterboxd</strong>
        <p className="hint">
          Save your Letterboxd profile link. Open a movie’s verified Letterboxd page to add it to your watchlist, rate it, or review it.
        </p>
        <label className="label">
          Profile link, optional
          <input
            value={letterboxd}
            onChange={(e) => setLetterboxd(e.target.value)}
            placeholder="https://letterboxd.com/yourname/"
          />
        </label>
        <div className="account-actions">
          <button
            className="primary"
            type="button"
            onClick={() =>
              void api("/api/letterboxd", {
                method: "POST",
                body: JSON.stringify({ profile: letterboxd }),
              })
                .then(() => load())
                .then(() => setNote("Letterboxd profile saved."))
                .catch((err) => setError(err.message))
            }
          >
            Save Letterboxd profile
          </button>
          {connections?.letterboxdProfile ? (
            <>
              <a href={connections.letterboxdProfile} target="_blank" rel="noreferrer">
                Open profile
              </a>
              <button
                className="ghost"
                type="button"
                onClick={() =>
                  void api("/api/letterboxd", { method: "POST", body: JSON.stringify({ profile: "" }) })
                    .then(() => {
                      setLetterboxd("");
                      return load();
                    })
                    .catch((err) => setError(err.message))
                }
              >
                Remove
              </button>
            </>
          ) : null}
        </div>
      </div>
      {note ? <p className="hint">{note}</p> : null}
      {error ? <p className="error">{error}</p> : null}
    </div>
  );
}
