"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/clientApi";
import { displayTitle } from "@/lib/format";
import { formatChicagoStamp, formatDay } from "@/lib/time";

type Movie = {
  slug: string;
  title: string;
  showings: { id: string; show_date: string; time_label: string; auditorium: string | null }[];
};

type TicketRequest = {
  id: string;
  requester_id: string;
  display_name: string;
  movie_title: string | null;
  show_date: string | null;
  time_label: string | null;
  note: string | null;
};

type TicketMessage = {
  id: string;
  sender_id: string;
  body: string;
  created_at: string;
  display_name: string;
};

export function TicketRequestCard({
  movies,
  movieSlug,
  showingId: initialShowingId,
  invite,
}: {
  movies: Movie[];
  movieSlug?: string;
  showingId?: string;
  invite?: string;
}) {
  const [showingId, setShowingId] = useState(initialShowingId ?? "");
  const [note, setNote] = useState("");
  const [open, setOpen] = useState(Boolean(invite));
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const selectedMovie = movies.find((movie) => movie.slug === movieSlug) ?? movies[0] ?? null;

  useEffect(() => {
    setShowingId(initialShowingId ?? "");
  }, [movieSlug, initialShowingId]);

  if (!open) {
    return (
      <div className="ticket-request">
        <button className="primary" type="button" onClick={() => setOpen(true)}>
          Request a ticket
        </button>
        {status ? <p className="hint">{status}</p> : null}
      </div>
    );
  }

  return (
    <div className="ticket-request stack">
      <strong>Request a ticket</strong>
      <p className="hint">This stays private and goes to the admin. Everything here is free.</p>
      {selectedMovie ? <p className="hint">{displayTitle(selectedMovie.title)}</p> : null}
      <label className="label">
        Showtime
        <select value={showingId} onChange={(e) => setShowingId(e.target.value)} disabled={!selectedMovie}>
          <option value="">Choose a showtime</option>
          {(selectedMovie?.showings ?? []).map((showing) => (
            <option key={showing.id} value={showing.id}>
              {formatDay(showing.show_date)} · {showing.time_label}
              {showing.auditorium ? ` · Theater ${showing.auditorium}` : ""}
            </option>
          ))}
        </select>
      </label>
      <label className="label">
        Short note, optional
        <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={280} placeholder="Anything the admin should know" />
      </label>
      <button
        className="primary"
        type="button"
        onClick={() =>
          void api("/api/tickets", {
            method: "POST",
            body: JSON.stringify({ showingId: showingId || null, note: note || null, invite: invite || null }),
          })
            .then(() => {
              setStatus("Your request was sent privately.");
              setOpen(Boolean(invite));
              setNote("");
            })
            .catch((err) => setError(err.message))
        }
      >
        Send privately
      </button>
      {invite ? null : (
        <button className="ghost" type="button" onClick={() => setOpen(false)}>
          Cancel
        </button>
      )}
      {status ? <p className="hint">{status}</p> : null}
      {error ? <p className="error">{error}</p> : null}
    </div>
  );
}

export function TicketInbox({ guest = false }: { guest?: boolean; isOwner?: boolean }) {
  const [requests, setRequests] = useState<TicketRequest[]>([]);
  const [active, setActive] = useState("");
  const [messages, setMessages] = useState<TicketMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");

  async function loadList() {
    const data = await api<{ requests: TicketRequest[] }>("/api/tickets");
    setRequests(data.requests);
  }

  async function loadThread(id: string) {
    const data = await api<{ messages: TicketMessage[] }>(`/api/tickets/${id}`);
    setMessages(data.messages);
  }

  useEffect(() => {
    void loadList().catch((err) => setError(err.message));
    const timer = setInterval(() => {
      void loadList().catch(() => undefined);
      if (active) void loadThread(active).catch(() => undefined);
    }, 4000);
    return () => clearInterval(timer);
  }, [active]);

  if (!guest) return null;

  return (
    <div className="stack">
      <p className="hint">Your private ticket requests.</p>
      {requests.length === 0 ? <p className="hint">No ticket requests yet.</p> : null}
      <div className="member-grid">
        {requests.map((request) => (
          <button
            key={request.id}
            className="member-card"
            type="button"
            onClick={() => {
              setActive(request.id);
              void loadThread(request.id).catch((err) => setError(err.message));
            }}
          >
            <strong>Your ticket request</strong>
            <span className="muted">
              {request.movie_title
                ? `${displayTitle(request.movie_title)} · ${request.show_date ? formatDay(request.show_date) : ""} ${request.time_label ?? ""}`
                : "No showing selected"}
            </span>
          </button>
        ))}
      </div>
      {active ? (
        <>
          <div className="messages">
            {messages.map((message) => (
              <div className="message" key={message.id}>
                <strong>{message.display_name}</strong>
                <div>{message.body}</div>
                <time className="message-time" dateTime={message.created_at}>{formatChicagoStamp(message.created_at)}</time>
              </div>
            ))}
          </div>
          <div className="composer">
            <textarea value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Write a reply" />
            <button
              className="primary"
              type="button"
              onClick={() =>
                void api(`/api/tickets/${active}`, { method: "POST", body: JSON.stringify({ body: draft }) })
                  .then(() => {
                    setDraft("");
                    return loadThread(active);
                  })
                  .catch((err) => setError(err.message))
              }
            >
              Send
            </button>
          </div>
        </>
      ) : null}
      {error ? <p className="error">{error}</p> : null}
    </div>
  );
}
