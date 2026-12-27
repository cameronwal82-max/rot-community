"use client";

import { useEffect, useState } from "react";
import { TicketInbox, TicketRequestCard } from "@/components/TicketDesk";
import { APP_NAME, NOTICE } from "@/lib/constants";
import { api } from "@/lib/clientApi";

type Movie = {
  slug: string;
  title: string;
  showings: { id: string; show_date: string; time_label: string; auditorium: string | null }[];
};

export function GuestTicketApp({ invite }: { invite: string }) {
  const [ready, setReady] = useState(false);
  const [valid, setValid] = useState(false);
  const [name, setName] = useState("");
  const [profileName, setProfileName] = useState("");
  const [movies, setMovies] = useState<Movie[]>([]);
  const [movieSlug, setMovieSlug] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    void (async () => {
      try {
        await api(`/api/tickets/invite?invite=${encodeURIComponent(invite)}`);
        setValid(true);
        const catalog = await api<{ movies: Movie[] }>("/api/catalog");
        setMovies(catalog.movies ?? []);
        setMovieSlug(catalog.movies?.[0]?.slug ?? "");
        const me = await api<{ profile: { display_name: string; ticket_guest?: boolean } | null }>("/api/me");
        if (me.profile) {
          await api("/api/profile", {
            method: "POST",
            body: JSON.stringify({
              firstName: me.profile.display_name.replace(/\s+"[^"]*"\s*$/, ""),
              ticketInvite: invite,
              cinemaSavant: false,
            }),
          }).catch(() => undefined);
          setProfileName(me.profile.display_name);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "This ticket link is not valid");
      } finally {
        setReady(true);
      }
    })();
  }, [invite]);

  async function join() {
    setError("");
    try {
      const data = await api<{ profile: { display_name: string } }>("/api/profile", {
        method: "POST",
        body: JSON.stringify({ firstName: name, ticketInvite: invite, cinemaSavant: false }),
      });
      setProfileName(data.profile.display_name);
      await api("/api/community");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not join");
    }
  }

  return (
    <div className="shell">
      <div className="notice">{NOTICE}</div>
      <div className="browse-shell">
        <p className="eyebrow">{APP_NAME}</p>
        <h2>Ticket request</h2>
        <p className="hint">ROT Community is free. This private request goes to the admin.</p>
        {!ready ? <p className="hint">Opening…</p> : null}
        {ready && !valid ? <p className="error">{error || "This ticket link is not valid"}</p> : null}
        {valid && !profileName ? (
          <div className="welcome stack">
            <label className="label">
              First name
              <input value={name} onChange={(event) => setName(event.target.value)} maxLength={40} />
            </label>
            <button className="primary" type="button" disabled={!name.trim()} onClick={() => void join()}>
              Join ROT Community
            </button>
          </div>
        ) : null}
        {valid && profileName ? (
          <div className="stack">
            <p className="hint">Joined as {profileName}. Choose a movie and showing.</p>
            <label className="label">
              Movie
              <select value={movieSlug} onChange={(event) => setMovieSlug(event.target.value)}>
                {movies.map((movie) => (
                  <option key={movie.slug} value={movie.slug}>
                    {movie.title}
                  </option>
                ))}
              </select>
            </label>
            <TicketRequestCard movies={movies} movieSlug={movieSlug} invite={invite} />
            <TicketInbox guest />
          </div>
        ) : null}
        {error && valid ? <p className="error">{error}</p> : null}
      </div>
    </div>
  );
}
