"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/clientApi";
import { displayTitle } from "@/lib/format";
import { formatDay } from "@/lib/time";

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
  display_name: string;
};

export function TicketRequestCard({
  movies,
  movieSlug,
  showingId: initialShowingId,
}: {
  movies: Movie[];
  movieSlug?: string;
  showingId?: string;
}) {
  const [showingId, setShowingId] = useState(initialShowingId ?? "");
  const [note, setNote] = useState("");
  const [open, setOpen] = useState(false);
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
          Ask a member for a ticket
        </button>
        {status ? <p className="hint">{status}</p> : null}
      </div>
    );
  }

  return (
    <div className="ticket-request stack">
      <strong>Ask a member for a ticket</strong>
      <p className="hint">This stays private. No password needed.</p>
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
        <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={280} placeholder="Anything they should know" />
      </label>
      <button
        className="primary"
        type="button"
        onClick={() =>
          void api("/api/tickets", {
            method: "POST",
            body: JSON.stringify({ showingId: showingId || null, note: note || null }),
          })
            .then(() => {
              setStatus("Your ask was sent privately.");
              setOpen(false);
              setNote("");
            })
            .catch((err) => setError(err.message))
        }
      >
        Send privately
      </button>
      <button className="ghost" type="button" onClick={() => setOpen(false)}>
        Cancel
      </button>
      {error ? <p className="error">{error}</p> : null}
    </div>
  );
}

export function TicketInbox({ isOwner }: { isOwner: boolean }) {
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

  return (
    <div className="stack">
      <p className="hint">{isOwner ? "Private ticket asks land here." : "Your private ticket ask."}</p>
      {requests.length === 0 ? <p className="hint">No ticket asks yet.</p> : null}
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
            <strong>{isOwner ? request.display_name : "Your ticket ask"}</strong>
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
