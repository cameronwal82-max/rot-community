export type Tab = "movies" | "community" | "plans" | "profile";
export type ChatMode = "group" | "dm";
export type Dialog = "" | "join" | "calendar" | "leave";

export type AppView = {
  tab: Tab;
  movie: string;
  showing: string;
  member: string;
  chat: ChatMode;
  withId: string;
  dialog: Dialog;
};

const TABS = new Set<Tab>(["movies", "community", "plans", "profile"]);
const DIALOGS = new Set<Dialog>(["join", "calendar", "leave"]);

export function defaultView(): AppView {
  return { tab: "movies", movie: "", showing: "", member: "", chat: "group", withId: "", dialog: "" };
}

export function readView(search: string): AppView {
  const params = new URLSearchParams(search.startsWith("?") ? search.slice(1) : search);
  const tab = params.get("tab") ?? "movies";
  const dialog = params.get("dialog") ?? "";
  const chat = params.get("chat") === "dm" ? "dm" : "group";
  return {
    tab: TABS.has(tab as Tab) ? (tab as Tab) : "movies",
    movie: params.get("movie") ?? "",
    showing: params.get("showing") ?? "",
    member: params.get("member") ?? "",
    chat,
    withId: chat === "dm" ? (params.get("with") ?? "") : "",
    dialog: DIALOGS.has(dialog as Dialog) ? (dialog as Dialog) : "",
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
  set("chat", view.chat === "dm" ? "dm" : "");
  set("with", view.chat === "dm" ? view.withId : "");
  set("dialog", view.dialog);
  const text = params.toString();
  return text ? `?${text}` : "";
}

export function viewHref(view: AppView, pathname: string, currentSearch: string, hash: string): string {
  return `${pathname}${viewSearch(view, currentSearch)}${hash}`;
}

export function sameView(a: AppView, b: AppView): boolean {
  return (
    a.tab === b.tab &&
    a.movie === b.movie &&
    a.showing === b.showing &&
    a.member === b.member &&
    a.chat === b.chat &&
    a.withId === b.withId &&
    a.dialog === b.dialog
  );
}
