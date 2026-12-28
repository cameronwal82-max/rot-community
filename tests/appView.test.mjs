import assert from "node:assert/strict";
import test from "node:test";
import { defaultView, historyAction, readView, sameView, viewSearch } from "../src/lib/appView.ts";

test("dashboard view round-trips through the query string", () => {
  const view = {
    ...defaultView(),
    tab: "community",
    chat: "dm",
    withId: "p_123",
    thread: true,
    member: "p_123",
    focus: "chat",
  };
  const search = viewSearch(view, "?token=share");
  assert.match(search, /token=share/);
  assert.equal(sameView(readView(search), view), true);
});

test("movie and showtime restore from a direct link", () => {
  const view = readView("?movie=WERWULF&showing=show-1");
  assert.equal(view.tab, "movies");
  assert.equal(view.movie, "WERWULF");
  assert.equal(view.showing, "show-1");
  assert.equal(view.focus, "chat");
  assert.equal(viewSearch(view, ""), "?movie=WERWULF&showing=show-1");
});

test("month and week stay with the movies view", () => {
  const view = { ...defaultView(), month: "2027-01", week: "2026-12-27", movie: "WERWULF" };
  const search = viewSearch(view, "");
  assert.match(search, /month=2027-01/);
  assert.match(search, /week=2026-12-27/);
  assert.equal(sameView(readView(search), view), true);
  assert.equal(viewSearch({ ...view, tab: "profile", dialog: "edit" }, "").includes("month="), false);
  assert.match(viewSearch({ ...defaultView(), tab: "plans", dialog: "box" }, ""), /dialog=box/);
});

test("movie filters, showtimes, and dismissed dialogs replace history", () => {
  const grid = { ...defaultView(), month: "2026-12", week: "2026-12-20" };
  const movie = { ...grid, movie: "DUNE-PART-THREE" };
  const showing = { ...movie, showing: "show-1" };
  const calendar = { ...showing, dialog: "calendar" };
  assert.equal(historyAction(grid, { ...grid, week: "2026-12-27" }), "replace");
  assert.equal(historyAction(grid, movie), "push");
  assert.equal(historyAction(movie, showing), "replace");
  assert.equal(historyAction(showing, calendar), "replace");
  assert.equal(historyAction(calendar, showing), "replace");
});

test("community focus replaces history and a member profile pushes", () => {
  const going = { ...defaultView(), tab: "community", focus: "going" };
  const chat = { ...going, focus: "chat" };
  const profile = { ...chat, focus: "members", member: "p_123" };
  assert.equal(historyAction(going, chat), "replace");
  assert.equal(historyAction(chat, profile), "push");
  assert.equal(historyAction(profile, chat), "replace");
  assert.equal(historyAction(profile, { ...profile, dialog: "leave" }), "replace");
  assert.equal(historyAction({ ...profile, dialog: "leave" }, profile), "replace");
});

test("community chat and members restore from a direct link", () => {
  const chat = readView("?tab=community");
  assert.equal(chat.tab, "community");
  assert.equal(chat.focus, "chat");
  assert.equal(chat.thread, false);
  assert.equal(viewSearch(chat, "").includes("focus="), false);
  const groupThread = readView("?tab=community&chat=group");
  assert.equal(groupThread.thread, true);
  assert.equal(groupThread.chat, "group");
  assert.match(viewSearch(groupThread, ""), /chat=group/);
  const going = readView("?tab=community&focus=going");
  assert.equal(going.focus, "going");
  assert.match(viewSearch(going, ""), /focus=going/);
  const members = readView("?tab=community&focus=members");
  assert.equal(members.focus, "members");
  const picks = readView("?tab=community&focus=picks");
  assert.equal(picks.focus, "picks");
  assert.match(viewSearch(picks, ""), /focus=picks/);
  assert.equal(readView("?focus=going").focus, "chat");
});

test("the seen-fact dialog restores from the query string and pushes history", () => {
  const movie = { ...defaultView(), movie: "DUNE-PART-THREE" };
  const fact = { ...movie, dialog: "fact" };
  assert.equal(readView("?movie=DUNE-PART-THREE&dialog=fact").dialog, "fact");
  assert.equal(historyAction(movie, fact), "push");
  assert.equal(historyAction(fact, movie), "replace");
});

test("keeps a share token when writing the dashboard view", () => {
  const search = viewSearch({ ...defaultView(), tab: "community", dialog: "join" }, "?token=abc");
  assert.match(search, /token=abc/);
  assert.match(search, /tab=community/);
  assert.match(search, /dialog=join/);
});
