export type Tab = "movies" | "community" | "plans" | "profile";
export type ChatMode = "group" | "dm";
export type CommunityFocus = "chat" | "going" | "members" | "picks" | "ranks";
export type Dialog = "" | "join" | "calendar" | "leave" | "welcome" | "edit" | "box" | "fact";

export type AppView = {
  tab: Tab;
  movie: string;
  showing: string;
  member: string;
  chat: ChatMode;
  withId: string;
  focus: CommunityFocus;
  dialog: Dialog;
  month: string;
  week: string;
};

const TABS = new Set<Tab>(["movies", "community", "plans", "profile"]);
const FOCUSES = new Set<CommunityFocus>(["chat", "going", "members", "picks", "ranks"]);
const DIALOGS = new Set<Dialog>(["join", "calendar", "leave", "welcome", "edit", "box", "fact"]);
const MONTH = /^\d{4}-\d{2}$/;
const WEEK = /^\d{4}-\d{2}-\d{2}$/;

export function defaultView(): AppView {
  return {
    tab: "movies",
    movie: "",
    showing: "",
    member: "",
    chat: "group",
    withId: "",
    focus: "chat",
    dialog: "",
    month: "",
    week: "",
  };
}

export function readView(search: string): AppView {
  const params = new URLSearchParams(search.startsWith("?") ? search.slice(1) : search);
  const tab = params.get("tab") ?? "movies";
  const dialog = params.get("dialog") ?? "";
  const chat = params.get("chat") === "dm" ? "dm" : "group";
  const focus = params.get("focus") ?? "";
  const communityTab = TABS.has(tab as Tab) && tab === "community";
  const month = params.get("month") ?? "";
  const week = params.get("week") ?? "";
  return {
    tab: TABS.has(tab as Tab) ? (tab as Tab) : "movies",
    movie: params.get("movie") ?? "",
    showing: params.get("showing") ?? "",
    member: params.get("member") ?? "",
    chat,
    withId: chat === "dm" ? (params.get("with") ?? "") : "",
    focus: communityTab ? (FOCUSES.has(focus as CommunityFocus) ? (focus as CommunityFocus) : "going") : "chat",
    dialog: DIALOGS.has(dialog as Dialog) ? (dialog as Dialog) : "",
    month: MONTH.test(month) ? month : "",
    week: WEEK.test(week) ? week : "",
  };
}

export function viewSearch(view: AppView, currentSearch: string): string {
  const params = new URLSearchParams(currentSearch.startsWith("?") ? currentSearch.slice(1) : currentSearch);
  const set = (key: string, value: string) => {
    if (value) params.set(key, value);
    else params.delete(key);
  };
  set("tab", view.tab === "movies" ? "" : view.tab);
  set("movie", view.movie);
  set("showing", view.movie ? view.showing : "");
  set("member", view.member);
  set("chat", view.tab === "community" && view.focus === "chat" && view.chat === "dm" ? "dm" : "");
  set("with", view.tab === "community" && view.focus === "chat" && view.chat === "dm" ? view.withId : "");
  set("focus", view.tab === "community" && view.focus !== "going" ? view.focus : "");
  set("going", "");
  set("dialog", view.dialog);
  set("month", view.tab === "movies" ? view.month : "");
  set("week", view.tab === "movies" ? view.week : "");
  const text = params.toString();
  return text ? `?${text}` : "";
}

export function viewHref(view: AppView, pathname: string, currentSearch: string, hash: string): string {
  return `${pathname}${viewSearch(view, currentSearch)}${hash}`;
}

export function historyAction(previous: AppView | null, view: AppView): "push" | "replace" {
  if (!previous) return "push";
  if (previous.dialog !== "fact" && view.dialog === "fact") return "push";
  const openingMember = previous.member === "" && view.member !== "";
  const communityBrowse =
    previous.tab === "community" &&
    view.tab === "community" &&
    previous.movie === view.movie &&
    previous.showing === view.showing &&
    previous.dialog === view.dialog &&
    !openingMember;
  const movieFilter =
    previous.tab === "movies" &&
    view.tab === "movies" &&
    previous.movie === view.movie &&
    previous.showing === view.showing &&
    previous.dialog === view.dialog &&
    (previous.month !== view.month || previous.week !== view.week);
  const showingWithinMovie =
    previous.tab === "movies" &&
    view.tab === "movies" &&
    previous.movie !== "" &&
    previous.movie === view.movie &&
    previous.dialog === view.dialog &&
    previous.showing !== view.showing;
  const dismissedDialog = previous.dialog !== "" && view.dialog === "" && previous.tab === view.tab && previous.movie === view.movie && previous.showing === view.showing && previous.member === view.member;
  const dialogOnly =
    previous.tab === view.tab &&
    previous.movie === view.movie &&
    previous.showing === view.showing &&
    previous.member === view.member &&
    previous.dialog !== view.dialog;
  if (communityBrowse || movieFilter || showingWithinMovie || dismissedDialog || dialogOnly) return "replace";
  return "push";
}

export function sameView(a: AppView, b: AppView): boolean {
  return (
    a.tab === b.tab &&
    a.movie === b.movie &&
    a.showing === b.showing &&
    a.member === b.member &&
    a.chat === b.chat &&
    a.withId === b.withId &&
    a.focus === b.focus &&
    a.dialog === b.dialog &&
    a.month === b.month &&
    a.week === b.week
  );
}
