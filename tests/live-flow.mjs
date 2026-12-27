const base = process.env.APP_URL || "http://127.0.0.1:3000";

function jar() {
  let cookie = "";
  return {
    async fetch(path, init = {}) {
      const headers = {
        "content-type": "application/json",
        "sec-fetch-site": "same-origin",
        origin: base,
        ...(init.headers || {}),
      };
      if (cookie) headers.cookie = cookie;
      const response = await fetch(base + path, { ...init, headers });
      const setCookie = response.headers.getSetCookie?.() ?? (response.headers.get("set-cookie") ? [response.headers.get("set-cookie")] : []);
      for (const item of setCookie) {
        const pair = item.split(";")[0];
        const name = pair.split("=")[0];
        const kept = cookie
          .split("; ")
          .filter((part) => part && !part.startsWith(`${name}=`));
        kept.push(pair);
        cookie = kept.join("; ");
      }
      const text = await response.text();
      let data = {};
      try { data = JSON.parse(text); } catch { data = { text }; }
      return { response, data, text };
    },
  };
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

const catalog = await fetch(base + "/api/catalog").then((r) => r.json());
assert(catalog.movies.length === 68, "catalog should include all 68 movies");
assert(catalog.movies.reduce((n, movie) => n + movie.showings.length, 0) === 275, "catalog should include all 275 showtimes");
assert(catalog.movies.some((movie) => movie.slug === "WERWULF" && movie.showings.length === 50), "Werwulf and all of its showtimes should be listed");
assert(catalog.movies.some((movie) => movie.poster_url), "movies should include posters");
const showing = catalog.movies.flatMap((movie) => movie.showings)[0];
assert(showing?.id, "catalog should include showtimes");

const calendar = await fetch(base + `/api/calendar/${encodeURIComponent(showing.id)}`).then((r) => r.json());
assert(calendar.google.includes("calendar.google.com"), "google calendar link missing");
assert(calendar.outlook.includes("outlook.live.com"), "outlook link missing");
assert(calendar.start && calendar.end, "calendar should use runtime window");
const ics = await fetch(base + calendar.ics).then((r) => r.text());
assert(ics.includes("BEGIN:VCALENDAR"), "ics missing");
assert(ics.includes("TZID:America/Chicago"), "ics should use Central time");
assert(ics.includes("DTSTART;TZID=America/Chicago:"), "ics start missing");

const blockedRefresh = await fetch(base + "/api/refresh", {
  method: "POST",
  headers: { "content-type": "application/json", "sec-fetch-site": "same-origin", origin: base },
  body: "{}",
});
assert(blockedRefresh.status === 401, "manual refresh requires admin sign-in");
assert(catalog.refresh?.weeklySchedule === "Tuesdays at 9:00 PM America/Chicago", "weekly schedule is reported");
const after = await fetch(base + "/api/catalog").then((r) => r.json());
assert(after.movies.length === 68, "failed refresh must keep last good listings");
assert(after.movies.reduce((n, movie) => n + movie.showings.length, 0) === 275, "all showtimes remain after a failed refresh");

const alex = jar();
const blair = jar();
const outsider = jar();

const alexProfile = await alex.fetch("/api/profile", {
  method: "POST",
  body: JSON.stringify({ firstName: "Alex", nickname: "Al", bio: "Front row", favoriteGenre: "Horror", cinemaSavant: true }),
});
assert(alexProfile.response.ok, "alex profile");
assert(alexProfile.data.profile.display_name === 'Alex "Al"', "nickname is shown with the first name");
const group = await alex.fetch("/api/community");
assert(group.data.group?.shareToken, "default community token");
assert(group.data.group?.name === "ROT Community", "default group is ROT Community");
const token = group.data.group.shareToken;
assert(group.data.members?.some((member) => member.display_name === 'Alex "Al"'), "new profile joins ROT Community");

const blairProfile = await blair.fetch("/api/profile", {
  method: "POST",
  body: JSON.stringify({ firstName: "Blair", cinemaSavant: true }),
});
assert(blairProfile.response.ok, "blair profile");
assert(blairProfile.data.profile.display_name === "Blair", "first name alone is shown when there is no nickname");
const lockedAttendance = await alex.fetch(`/api/groups/${token}/attendance`, {
  method: "POST",
  body: JSON.stringify({ showingId: showing.id, status: "going" }),
});
assert(lockedAttendance.response.status === 403, "passwordless profile cannot share attendance");
const lockedChat = await alex.fetch(`/api/groups/${token}/messages`);
assert(lockedChat.response.status === 403, "passwordless profile cannot use messages");
const alexPassword = await alex.fetch("/api/profile/password", { method: "POST", body: JSON.stringify({ password: "alex-pass-1" }) });
assert(alexPassword.response.ok, "alex can set a password");
const blairPassword = await blair.fetch("/api/profile/password", { method: "POST", body: JSON.stringify({ password: "blair-pass-1" }) });
assert(blairPassword.response.ok, "blair can set a password");
const duplicate = jar();
await duplicate.fetch("/api/profile", { method: "POST", body: JSON.stringify({ firstName: "Alex", nickname: "Al", cinemaSavant: true }) });
const duplicatePassword = await duplicate.fetch("/api/profile/password", {
  method: "POST",
  body: JSON.stringify({ password: "other-pass-1" }),
});
assert(duplicatePassword.response.status === 400, "duplicate password names are rejected");
const blairCommunity = await blair.fetch("/api/community");
assert(blairCommunity.data.group?.shareToken === token, "blair joins the same ROT Community group");
assert(blairCommunity.data.members?.some((member) => member.display_name === "Blair"), "blair is in the default group");
const joined = await blair.fetch(`/api/groups/${token}/join`, { method: "POST", body: "{}" });
assert(joined.data.members?.length >= 2, "blair should join");

const going = await alex.fetch(`/api/groups/${token}/attendance`, {
  method: "POST",
  body: JSON.stringify({ showingId: showing.id, status: "going" }),
});
assert(going.data.attendance?.some((row) => row.display_name === 'Alex "Al"' && row.status === "going"), "alex going");

const steal = await blair.fetch(`/api/groups/${token}/attendance`, {
  method: "POST",
  body: JSON.stringify({ showingId: showing.id, status: "interested", profileId: alexProfile.data.profile.id }),
});
assert(steal.response.status === 403, "cannot edit another person's attendance");

const joinFriend = await blair.fetch(`/api/groups/${token}/attendance`, {
  method: "POST",
  body: JSON.stringify({ showingId: showing.id, status: "going" }),
});
assert(joinFriend.data.attendance?.filter((row) => row.showing_id === showing.id).length === 2, "blair joined showing");
assert(joinFriend.data.attendance?.filter((row) => row.showing_id === showing.id && row.status === "going").length === 2, "who's-going count");

const seen = await alex.fetch(`/api/groups/${token}/watched`, {
  method: "POST",
  body: JSON.stringify({ movieSlug: showing.movie_slug, seen: true }),
});
assert(seen.data.watched?.some((row) => row.display_name === 'Alex "Al"' && row.movie_slug === showing.movie_slug), "alex marked seen");
const blairSees = await blair.fetch(`/api/groups/${token}`);
assert(blairSees.data.watched?.some((row) => row.display_name === 'Alex "Al"'), "group can see watched movies");

const pick = await blair.fetch(`/api/groups/${token}/recommendations`, {
  method: "POST",
  body: JSON.stringify({ movieSlug: showing.movie_slug, note: "Track this one" }),
});
assert(pick.data.recommendations?.some((row) => row.display_name === "Blair"), "blair nominated a film");
const blockedPick = await blair.fetch(`/api/groups/${token}/recommendations`, {
  method: "POST",
  body: JSON.stringify({ title: "Example IMAX screening" }),
});
assert(blockedPick.response.status === 400, "format-specific recommendations are rejected");

await alex.fetch(`/api/groups/${token}/messages`, {
  method: "POST",
  body: JSON.stringify({ body: "See you in the lobby" }),
});
const chat = await blair.fetch(`/api/groups/${token}/messages`);
assert(chat.data.messages?.some((message) => message.body === "See you in the lobby"), "group chat");

await alex.fetch(`/api/groups/${token}/messages`, {
  method: "POST",
  body: JSON.stringify({ body: "Private note", recipientId: blairProfile.data.profile.id }),
});
const dm = await blair.fetch(`/api/groups/${token}/messages?with=${alexProfile.data.profile.id}`);
assert(dm.data.messages?.some((message) => message.body === "Private note"), "dm visible to recipient");

await outsider.fetch("/api/profile", { method: "POST", body: JSON.stringify({ firstName: "Casey", cinemaSavant: true }) });
const outsiderGroup = await outsider.fetch("/api/groups", { method: "POST", body: JSON.stringify({ name: "Other" }) });
assert(outsiderGroup.data.group?.shareToken === token, "group create opens the shared ROT Community group");
const leaked = await outsider.fetch(`/api/groups/${token}/messages?with=${blairProfile.data.profile.id}`);
assert(leaked.response.status === 403, "passwordless member cannot read messages");
const leakedPlans = await outsider.fetch(`/api/groups/${token}`);
assert(Array.isArray(leakedPlans.data.attendance) && leakedPlans.data.attendance.length === 0, "passwordless member cannot read who's going");
const anonymous = await fetch(base + `/api/groups/${token}`).then((r) => r.json());
assert(anonymous.needsJoin === true, "signed-out visitor cannot read group plans");

const removed = await alex.fetch(`/api/groups/${token}/attendance`, {
  method: "POST",
  body: JSON.stringify({ showingId: showing.id, status: null }),
});
assert(!removed.data.attendance?.some((row) => row.display_name === 'Alex "Al"'), "alex removed choice");

const letterboxd = await alex.fetch("/api/letterboxd", {
  method: "POST",
  body: JSON.stringify({ profile: "https://letterboxd.com/dave/" }),
});
assert(letterboxd.data.letterboxdProfile === "https://letterboxd.com/dave/", "letterboxd profile saved");

const unanswered = jar();
const missingAnswer = await unanswered.fetch("/api/profile", {
  method: "POST",
  body: JSON.stringify({ firstName: "No Answer" }),
});
assert(missingAnswer.response.status === 400, "cinema savant confirmation required");
const declined = jar();
const declinedJoin = await declined.fetch("/api/profile", {
  method: "POST",
  body: JSON.stringify({ firstName: "Declined", cinemaSavant: false }),
});
assert(declinedJoin.response.status === 400, "normal join requires Cinema Savant confirmation");
const memberTicket = await blair.fetch("/api/tickets", {
  method: "POST",
  body: JSON.stringify({ showingId: showing.id, note: "Could use one more seat" }),
});
assert(memberTicket.response.status === 403, "regular members cannot send ticket requests");

const ownerCode = process.env.OWNER_CLAIM_CODE;
if (ownerCode) {
  const claimed = await alex.fetch("/api/owner/claim", {
    method: "POST",
    body: JSON.stringify({ code: ownerCode }),
  });
  assert(claimed.response.ok, "owner claim");
}

const googleStart = await alex.fetch("/api/google/start");
assert(googleStart.response.status === 503 || googleStart.response.status === 302, "google connect stays optional");
const signedIn = jar();
const signIn = await signedIn.fetch("/api/profile/signin", {
  method: "POST",
  body: JSON.stringify({ firstName: "Alex", nickname: "Al", password: "alex-pass-1" }),
});
assert(signIn.response.ok && signIn.data.profile?.display_name === 'Alex "Al"', "password sign-in restores the same profile");
const badSignIn = await jar().fetch("/api/profile/signin", {
  method: "POST",
  body: JSON.stringify({ firstName: "Alex", nickname: "Al", password: "wrong-password" }),
});
assert(badSignIn.response.status === 403, "wrong password is rejected");

if (ownerCode) {
  const admin = jar();
  const denied = await admin.fetch("/api/admin/overview");
  assert(denied.response.status === 401, "admin area requires sign-in");
  const login = await admin.fetch("/api/admin/login", { method: "POST", body: JSON.stringify({ code: ownerCode }) });
  assert(login.response.ok, "admin sign-in");
  const overview = await admin.fetch("/api/admin/overview");
  assert(overview.data.role === "admin", "admin role");
  assert(Array.isArray(overview.data.tickets), "admin can view ticket requests");
  assert(overview.data.ticketInvite, "admin can see the special ticket invite");
  const guest = jar();
  const guestJoin = await guest.fetch("/api/profile", {
    method: "POST",
    body: JSON.stringify({ firstName: "Guest", ticketInvite: overview.data.ticketInvite, cinemaSavant: false }),
  });
  assert(guestJoin.response.ok, "special invite can join");
  const ticket = await guest.fetch("/api/tickets", {
    method: "POST",
    body: JSON.stringify({ showingId: showing.id, note: "Could use one more seat", invite: overview.data.ticketInvite }),
  });
  assert(ticket.response.ok && ticket.data.id, "special invite can request a ticket");
  const alexTickets = await alex.fetch("/api/tickets");
  assert(!alexTickets.data.requests?.some((row) => row.id === ticket.data.id), "regular members cannot see ticket requests");
  const guestTickets = await guest.fetch("/api/tickets");
  assert(guestTickets.data.requests?.some((row) => row.id === ticket.data.id), "guest can see their ticket request");
  const stolenThread = await alex.fetch(`/api/tickets/${ticket.data.id}`);
  assert(stolenThread.response.status === 404, "regular members cannot read another ticket thread");
  const adminTickets = await admin.fetch("/api/admin/overview");
  assert(adminTickets.data.tickets?.some((row) => row.id === ticket.data.id), "admin sees ticket requests");
  assert((adminTickets.data.ticketUnread ?? 0) >= 1, "admin sees unread ticket requests");
  const adminRefresh = await admin.fetch("/api/admin/action", { method: "POST", body: JSON.stringify({ action: "refresh" }) });
  assert(adminRefresh.data.keptLastGood === true || adminRefresh.data.ok === true, "admin manual refresh keeps last good data");
  const invite = await admin.fetch("/api/admin/action", {
    method: "POST",
    body: JSON.stringify({ action: "invite-coadmin", label: "Helper" }),
  });
  assert(invite.data.invite, "admin can create a co-admin invitation");
  const helper = jar();
  const helperLogin = await helper.fetch("/api/coadmin/login", {
    method: "POST",
    body: JSON.stringify({ invite: invite.data.invite }),
  });
  assert(helperLogin.response.ok, "co-admin sign-in");
  const reuse = await jar().fetch("/api/coadmin/login", {
    method: "POST",
    body: JSON.stringify({ invite: invite.data.invite }),
  });
  assert(reuse.response.status === 403, "invitation is single-use");
  const helperOverview = await helper.fetch("/api/admin/overview");
  assert(helperOverview.data.role === "coadmin", "co-admin role");
  assert(helperOverview.data.tickets?.length === 0, "co-admin cannot view ticket requests");
  assert(!helperOverview.data.ticketInvite, "co-admin cannot see the special ticket invite");
  const helperShare = await helper.fetch("/api/admin/action", {
    method: "POST",
    body: JSON.stringify({ action: "rotate-share", groupId: group.data.group.id }),
  });
  assert(helperShare.response.status === 403, "co-admin cannot manage share links");
  const helperInvite = await helper.fetch("/api/admin/action", {
    method: "POST",
    body: JSON.stringify({ action: "invite-coadmin", label: "Nope" }),
  });
  assert(helperInvite.response.status === 403, "co-admin cannot grant co-admin access");
  const helperGates = await helper.fetch("/api/admin/action", {
    method: "POST",
    body: JSON.stringify({ action: "feature-gates", gates: { messages: false } }),
  });
  assert(helperGates.response.status === 403, "co-admin cannot change feature access");
  const adminGates = await admin.fetch("/api/admin/action", {
    method: "POST",
    body: JSON.stringify({
      action: "feature-gates",
      gates: { messages: true, attendance: true, seen: true, recommendations: true, googleCalendar: true },
    }),
  });
  assert(adminGates.response.ok, "admin can save feature access");
}

const restoreOwner = jar();
const restoreProfile = await restoreOwner.fetch("/api/profile", {
  method: "POST",
  body: JSON.stringify({ firstName: "Riley", cinemaSavant: true }),
});
assert(restoreProfile.data.restoreCode, "new profile includes a restore code");
const restored = jar();
const restoreOnce = await restored.fetch("/api/profile/restore", {
  method: "POST",
  body: JSON.stringify({ restoreCode: restoreProfile.data.restoreCode }),
});
assert(restoreOnce.response.ok && restoreOnce.data.restoreCode && restoreOnce.data.restoreCode !== restoreProfile.data.restoreCode, "restore issues a new code");
const restoreReuse = await jar().fetch("/api/profile/restore", {
  method: "POST",
  body: JSON.stringify({ restoreCode: restoreProfile.data.restoreCode }),
});
assert(restoreReuse.response.status === 404, "used restore code cannot be reused");
const restoredMe = await restored.fetch("/api/me");
assert(restoredMe.data.profile?.display_name === "Riley", "restore signs the same profile back in");

console.log("live-flow ok", { movies: catalog.movies.length, showing: showing.id, token });
