"use client";

import { useEffect, useState } from "react";
import { APP_NAME, NOTICE } from "@/lib/constants";
import { api, appPath, clearStaffSession, groupShareUrl } from "@/lib/clientApi";

type Overview = {
  role: "admin" | "coadmin";
  members: { id: string; display_name: string; groups: string }[];
  groups: { id: string; name: string; share_token?: string; members: string; isDefault?: boolean }[];
  messages: { id: string; group_name: string; display_name: string; body: string }[];
  recommendations: { id: string; group_name: string; display_name: string; title: string; note: string | null }[];
  tickets: { id: string; display_name: string; note: string | null; movie_title: string | null; time_label: string | null }[];
  coAdmins: { id: string; label: string; revoked_at: string | null }[];
  refresh: {
    movies: number;
    showings: number;
    lastError: string | null;
    weeklySchedule?: string;
    nextWeeklyRefresh?: string;
  };
  featureGates?: {
    messages: boolean;
    attendance: boolean;
    seen: boolean;
    recommendations: boolean;
    googleCalendar: boolean;
  };
};

export function StaffDesk({ mode }: { mode: "admin" | "coadmin" }) {
  const [role, setRole] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [overview, setOverview] = useState<Overview | null>(null);
  const [inviteLabel, setInviteLabel] = useState("");
  const [freshInvite, setFreshInvite] = useState("");
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const [gates, setGates] = useState({
    messages: true,
    attendance: true,
    seen: true,
    recommendations: true,
    googleCalendar: true,
  });

  async function load() {
    const session = await api<{ role: string | null }>("/api/admin/session");
    setRole(session.role);
    if (session.role === mode || (mode === "admin" && session.role === "admin") || (mode === "coadmin" && session.role === "coadmin")) {
      const next = await api<Overview>("/api/admin/overview");
      setOverview(next);
      if (next.featureGates) setGates(next.featureGates);
    } else {
      setOverview(null);
    }
  }

  useEffect(() => {
    void load().catch((err) => setError(err instanceof Error ? err.message : "Could not load"));
  }, [mode]);

  async function act(payload: Record<string, unknown>) {
    setError("");
    const result = await api<Record<string, unknown>>("/api/admin/action", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    await load();
    return result;
  }

  const signedIn = role === mode;

  return (
    <div className="shell">
      <div className="notice">{NOTICE}</div>
      <div className="browse-shell">
        <p className="eyebrow">{APP_NAME}</p>
        <h2>{mode === "admin" ? "Admin" : "Co-admin"}</h2>
        {!signedIn ? (
          <div className="welcome stack">
            <p className="hint">
              {mode === "admin"
                ? "Sign in with the admin code from the Secrets card."
                : "Sign in with a single-use invitation from the admin."}
            </p>
            <input
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder={mode === "admin" ? "Admin code" : "Invitation code"}
            />
            <button
              className="primary"
              type="button"
              onClick={() =>
                void api(mode === "admin" ? "/api/admin/login" : "/api/coadmin/login", {
                  method: "POST",
                  body: JSON.stringify(mode === "admin" ? { code } : { invite: code }),
                })
                  .then(() => {
                    setCode("");
                    return load();
                  })
                  .catch((err) => setError(err.message))
              }
            >
              Sign in
            </button>
          </div>
        ) : overview ? (
          <div className="community">
            <div className="share-card">
              <p className="hint">
                {overview.refresh.movies} movies · {overview.refresh.showings} showtimes
                {overview.refresh.weeklySchedule ? ` · ${overview.refresh.weeklySchedule}` : ""}
                {overview.refresh.lastError ? " · last refresh kept the saved listings" : ""}
              </p>
              <button className="primary" type="button" onClick={() => void act({ action: "refresh" }).catch((err) => setError(err.message))}>
                Refresh movie listings
              </button>
              <button
                className="ghost"
                type="button"
                onClick={() =>
                  void api(mode === "admin" ? "/api/admin/logout" : "/api/coadmin/logout", { method: "POST", body: "{}" }).then(() => {
                    clearStaffSession();
                    setOverview(null);
                    setRole(null);
                  })
                }
              >
                Sign out
              </button>
            </div>

            <div className="share-card">
              <h3>Members</h3>
              {overview.members.map((member) => (
                <div className="plan-row" key={member.id}>
                  <strong>{member.display_name}</strong>
                  <div className="muted">{member.groups || "No group yet"}</div>
                  <button className="ghost" type="button" onClick={() => void act({ action: "remove-member", profileId: member.id }).catch((err) => setError(err.message))}>
                    Remove from groups
                  </button>
                </div>
              ))}
            </div>

            <div className="share-card">
              <h3>Group chat</h3>
              <p className="hint">Direct messages stay private.</p>
              {overview.messages.map((message) => (
                <div className="plan-row" key={message.id}>
                  <strong>{message.display_name}</strong> · {message.group_name}
                  <div>{message.body}</div>
                  <button className="ghost" type="button" onClick={() => void act({ action: "delete-message", id: message.id }).catch((err) => setError(err.message))}>
                    Remove message
                  </button>
                </div>
              ))}
            </div>

            <div className="share-card">
              <h3>Recommendations</h3>
              {overview.recommendations.map((pick) => (
                <div className="plan-row" key={pick.id}>
                  <strong>{pick.title}</strong> · {pick.display_name}
                  {pick.note ? <div className="muted">{pick.note}</div> : null}
                  <button className="ghost" type="button" onClick={() => void act({ action: "delete-recommendation", id: pick.id }).catch((err) => setError(err.message))}>
                    Remove recommendation
                  </button>
                </div>
              ))}
            </div>

            {mode === "admin" ? (
              <>
                <div className="share-card stack">
                  <h3>Free extra features</h3>
                  <p className="hint">Everything stays free. Checked items need an optional password. Unchecked items stay open with no password.</p>
                  {(
                    [
                      ["messages", "Direct messages and group chat"],
                      ["attendance", "Sharing attendance and who's going"],
                      ["seen", "Seen-it tracking"],
                      ["recommendations", "Recommendations"],
                      ["googleCalendar", "Direct Google Calendar connection"],
                    ] as const
                  ).map(([key, label]) => (
                    <label className="label" key={key}>
                      <span>
                        <input
                          type="checkbox"
                          checked={gates[key]}
                          onChange={(e) => setGates((current) => ({ ...current, [key]: e.target.checked }))}
                        />{" "}
                        {label} needs a password
                      </span>
                    </label>
                  ))}
                  <button
                    className="primary"
                    type="button"
                    onClick={() => void act({ action: "feature-gates", gates }).catch((err) => setError(err.message))}
                  >
                    Save feature access
                  </button>
                </div>
                <div className="share-card">
                  <h3>Share links</h3>
                  {overview.groups.map((group) => {
                    const mainGroup = Boolean(group.isDefault);
                    const shareLink = group.share_token ? groupShareUrl(group.share_token, mainGroup) : "";
                    return (
                      <div className="plan-row" key={group.id}>
                        <strong>{mainGroup ? "ROT Community (main group)" : "ROT Community (separate group)"}</strong>
                        <p className="hint">
                          {mainGroup
                            ? "Everyone who joins now goes here. This is the link to share."
                            : group.name && group.name !== "ROT Community"
                              ? `This group is separate from the main group. Its saved name is ${group.name}.`
                              : "This group is separate from the main group."}
                        </p>
                        {shareLink ? <p className="share">{shareLink}</p> : null}
                        <button
                          className="ghost"
                          type="button"
                          onClick={() =>
                            void act({ action: "rotate-share", groupId: group.id })
                              .then((result) => {
                                const token = String(result.shareToken ?? "");
                                setNote(token ? `New share link: ${groupShareUrl(token, mainGroup)}` : "Share link updated");
                              })
                              .catch((err) => setError(err.message))
                          }
                        >
                          Make a new share link
                        </button>
                      </div>
                    );
                  })}
                </div>

                <div className="share-card">
                  <h3>Extra-ticket requests</h3>
                  <p className="hint">These stay private to the admin.</p>
                  {overview.tickets.length === 0 ? <p className="hint">No ticket requests yet.</p> : null}
                  {overview.tickets.map((ticket) => (
                    <div className="plan-row" key={ticket.id}>
                      <strong>{ticket.display_name}</strong>
                      <div className="muted">
                        {ticket.movie_title ?? "No showing selected"} {ticket.time_label ?? ""}
                      </div>
                      {ticket.note ? <div>{ticket.note}</div> : null}
                    </div>
                  ))}
                </div>

                <div className="share-card stack">
                  <h3>Co-admins</h3>
                  <input value={inviteLabel} onChange={(e) => setInviteLabel(e.target.value)} placeholder="Co-admin name" />
                  <button
                    className="primary"
                    type="button"
                    onClick={() =>
                      void act({ action: "invite-coadmin", label: inviteLabel || "Co-admin" })
                        .then((result) => {
                          setFreshInvite(String(result.invite ?? ""));
                          setInviteLabel("");
                        })
                        .catch((err) => setError(err.message))
                    }
                  >
                    Create single-use invitation
                  </button>
                  {freshInvite ? <p className="share">Share this invitation once: {freshInvite}</p> : null}
                  {overview.coAdmins.map((person) => (
                    <div className="plan-row" key={person.id}>
                      <strong>{person.label}</strong>
                      <div className="muted">{person.revoked_at ? "Revoked" : "Active"}</div>
                      {!person.revoked_at ? (
                        <button className="ghost" type="button" onClick={() => void act({ action: "revoke-coadmin", id: person.id }).catch((err) => setError(err.message))}>
                          Revoke access
                        </button>
                      ) : null}
                    </div>
                  ))}
                </div>
              </>
            ) : null}
          </div>
        ) : null}
        {note ? <p className="hint">{note}</p> : null}
        {error ? <p className="error">{error}</p> : null}
        <p className="footer-links">
          <a href={appPath("/")}>Back to ROT Community</a>
        </p>
      </div>
    </div>
  );
}
