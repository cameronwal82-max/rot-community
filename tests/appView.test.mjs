import assert from "node:assert/strict";
import test from "node:test";
import { defaultView, readView, sameView, viewSearch } from "../src/lib/appView.ts";

test("dashboard view round-trips through the query string", () => {
  const view = {
    ...defaultView(),
    tab: "community",
    chat: "dm",
    withId: "p_123",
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
});

test("community who's going and members restore from a direct link", () => {
  const going = readView("?tab=community");
  assert.equal(going.tab, "community");
  assert.equal(going.focus, "going");
  assert.equal(viewSearch(going, "").includes("focus="), false);
  const chat = readView("?tab=community&focus=chat");
  assert.equal(chat.focus, "chat");
  assert.match(viewSearch(chat, ""), /focus=chat/);
  const members = readView("?tab=community&focus=members");
  assert.equal(members.focus, "members");
  assert.equal(readView("?focus=going").focus, "chat");
});

test("keeps a share token when writing the dashboard view", () => {
  const search = viewSearch({ ...defaultView(), tab: "community", dialog: "join" }, "?token=abc");
  assert.match(search, /token=abc/);
  assert.match(search, /tab=community/);
  assert.match(search, /dialog=join/);
});
