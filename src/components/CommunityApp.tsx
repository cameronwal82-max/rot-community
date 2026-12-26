"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ConnectedAccounts } from "@/components/ConnectedAccounts";
import { api, apiUrl, appPath, assetUrl, siteUrl } from "@/lib/clientApi";
import { defaultView, readView, sameView, viewHref, type AppView, type ChatMode, type CommunityFocus, type Tab } from "@/lib/appView";
import { destinationName, isExternalHref, splitMessageLinks } from "@/lib/externalLink";
import { prefersReducedMotion, TheaterFx, type FxBurst } from "@/components/TheaterFx";
import { TicketInbox, TicketRequestCard } from "@/components/TicketDesk";
import { APP_ABOUT, APP_NAME, APP_SUBTITLE, AVATAR_COLORS, AVATAR_EMOJI, GENRES, NOTICE } from "@/lib/constants";
import { displayTitle, formatMemberName } from "@/lib/format";
import { movieTheme, themeEmoji } from "@/lib/movieTheme";
import { formatDay, formatMonth, formatWeek, monthDays, weekStartSunday } from "@/lib/time";

type Profile = {
  id: string;
  display_name: string;
  first_name?: string | null;
  nickname?: string | null;
  avatar_emoji: string | null;
  avatar_color: string;
  bio: string | null;
  favorite_genre: string | null;
  letterboxd_username?: string | null;
  cinema_savant?: boolean | null;
  has_password?: boolean;
};

type FeatureAccess = {
  messages: boolean;
  attendance: boolean;
  seen: boolean;
  recommendations: boolean;
  googleCalendar: boolean;
};

type Showing = {
  id: string;
  movie_slug: string;
  show_date: string;
  time_label: string;
  auditorium: string | null;
  sold_out: boolean;
  ticket_url: string | null;
  start_local: string;
  end_local: string | null;
};

type Movie = {
  slug: string;
  title: string;
  runtime: number | null;
  rating: string | null;
  description: string | null;
  poster_url: string | null;
  letterboxd_url: string | null;
  release_year?: number | null;
  trailer_url?: string | null;
  trailer_title?: string | null;
  trailer_search_url?: string | null;
  rt_score?: number | null;
  rt_url?: string | null;
  lb_score?: number | null;
  lb_url?: string | null;
  isNew: boolean;
  showings: Showing[];
};

type Attendance = {
  showing_id: string;
  profile_id: string;
  status: "going" | "interested";
  display_name: string;
  seat?: string | null;
};

type Watched = {
  movie_slug: string;
  profile_id: string;
  display_name: string;
};

type Recommendation = {
  id: string;
  profile_id: string;
  display_name: string;
  movie_slug: string | null;
  title: string;
  note: string | null;
  poster_url: string | null;
};

type GroupState = {
  group: { id: string; name: string; shareToken: string };
  me: Profile;
  members: Profile[];
  attendance: Attendance[];
  watched: Watched[];
  recommendations: Recommendation[];
  featureAccess?: FeatureAccess;
};

type Message = {
  id: string;
  sender_id: string;
  recipient_id: string | null;
  body: string;
  created_at: string;
  display_name: string;
  avatar_emoji: string | null;
  avatar_color: string;
};

type Connections = {
  googleConfigured: boolean;
  googleConnected: boolean;
  calendarId: string | null;
  calendarSummary: string | null;
  letterboxdUsername: string | null;
  letterboxdProfile: string | null;
};

function Avatar({
  profile,
  size = 28,
}: {
  profile: Pick<Profile, "display_name" | "first_name" | "avatar_emoji" | "avatar_color">;
  size?: number;
}) {
  return (
    <span className="avatar" style={{ background: profile.avatar_color, width: size, height: size }}>
      {profile.avatar_emoji || (profile.first_name || profile.display_name).slice(0, 1).toUpperCase()}
    </span>
  );
}

function faceFor(members: Profile[], profileId: string, displayName: string) {
  const member = members.find((item) => item.id === profileId);
  return {
    display_name: displayName,
    first_name: member?.first_name ?? displayName,
    avatar_emoji: member?.avatar_emoji ?? null,
    avatar_color: member?.avatar_color ?? AVATAR_COLORS[0],
  };
}

function AttendeeFaces({
  rows,
  members,
  limit = 4,
}: {
  rows: Attendance[];
  members: Profile[];
  limit?: number;
}) {
  if (rows.length === 0) return null;
  const ordered = [...rows].sort((a, b) => Number(a.status !== "going") - Number(b.status !== "going"));
  const shown = ordered.slice(0, limit);
  const extra = ordered.length - shown.length;
  return (
    <span className="attendee-faces">
      {shown.map((row) => (
        <span className={`attendee-face ${row.status}`} key={`${row.profile_id}-${row.showing_id}-${row.status}`}>
          <Avatar profile={faceFor(members, row.profile_id, row.display_name)} size={22} />
          <span className="attendee-name">{row.display_name}</span>
          {row.status === "going" && row.seat ? <span className="attendee-seat">{row.seat}</span> : null}
          <span className="attendee-status">{row.status === "going" ? "Going" : "Interested"}</span>
        </span>
      ))}
      {extra > 0 ? <span className="attendee-more">+{extra}</span> : null}
    </span>
  );
}

export function CommunityApp({ shareToken }: { shareToken?: string }) {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [name, setName] = useState("");
  const [nickname, setNickname] = useState("");
  const [password, setPassword] = useState("");
  const [signFirst, setSignFirst] = useState("");
  const [signNick, setSignNick] = useState("");
  const [signPassword, setSignPassword] = useState("");
  const [featureAccess, setFeatureAccess] = useState<FeatureAccess>({
    messages: false,
    attendance: false,
    seen: false,
    recommendations: false,
    googleCalendar: false,
  });
  const [emoji, setEmoji] = useState("");
  const [color, setColor] = useState(AVATAR_COLORS[0]);
  const [bio, setBio] = useState("");
  const [genre, setGenre] = useState("");
  const [pickTitle, setPickTitle] = useState("");
  const [pickSlug, setPickSlug] = useState("");
  const [pickNote, setPickNote] = useState("");
  const [cinemaSavant, setCinemaSavant] = useState<"" | "yes" | "no">("");
  const [isOwner, setIsOwner] = useState(false);
  const [ownerCode, setOwnerCode] = useState("");
  const [ownerClaimConfigured, setOwnerClaimConfigured] = useState(false);
  const [editing, setEditing] = useState(false);
  const [showJoin, setShowJoin] = useState(false);
  const [restore, setRestore] = useState("");
  const [showRestore, setShowRestore] = useState(false);
  const [restoreOut, setRestoreOut] = useState("");
  const [movies, setMovies] = useState<Movie[]>([]);
  const [today, setToday] = useState("");
  const [group, setGroup] = useState<GroupState | null>(null);
  const [needsJoin, setNeedsJoin] = useState(Boolean(shareToken));
  const [inviteName, setInviteName] = useState("ROT Community");
  const [communityToken, setCommunityToken] = useState(shareToken ?? "");
  const [tab, setTab] = useState<Tab>("movies");
  const [chatMode, setChatMode] = useState<ChatMode>("group");
  const [dmWith, setDmWith] = useState("");
  const [communityFocus, setCommunityFocus] = useState<CommunityFocus>("going");
  const [seatDraft, setSeatDraft] = useState("");
  const seatShowing = useRef("");
  const [leavePrompt, setLeavePrompt] = useState<{ href: string; name: string; newTab: boolean } | null>(null);
  const [calendarPrompt, setCalendarPrompt] = useState(false);
  const historyReady = useRef(false);
  const applyingHistory = useRef(false);
  const [dateFilter, setDateFilter] = useState("all");
  const [movieFilter, setMovieFilter] = useState("all");
  const [theaterFilter, setTheaterFilter] = useState("all");
  const [selectedSlug, setSelectedSlug] = useState("");
  const [selectedShowing, setSelectedShowing] = useState("");
  const [openMonths, setOpenMonths] = useState<Record<string, boolean>>({});
  const [openWeeks, setOpenWeeks] = useState<Record<string, boolean>>({});
  const [messages, setMessages] = useState<Message[]>([]);
  const [chatError, setChatError] = useState("");
  const [scoresPending, setScoresPending] = useState(false);
  const [draft, setDraft] = useState("");
  const [profileId, setProfileId] = useState("");
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [calendarLinks, setCalendarLinks] = useState<Record<string, string> | null>(null);
  const [connections, setConnections] = useState<Connections | null>(null);
  const [ready, setReady] = useState(false);
  const [browseView, setBrowseView] = useState<"weeks" | "unique">("weeks");
  const [burst, setBurst] = useState<FxBurst | null>(null);
  const [statusNote, setStatusNote] = useState("");

  const selectedMovie = movies.find((movie) => movie.slug === selectedSlug) ?? null;
  useEffect(() => {
    if (!selectedSlug) {
      setScoresPending(false);
      return;
    }
    let cancelled = false;
    let timer = 0;
    let tries = 0;
    const loadMedia = () => {
      setScoresPending(true);
      void api<{
        slug: string;
        trailer_url: string | null;
        trailer_title: string | null;
        trailer_search_url: string | null;
        rt_score: number | null;
        rt_url: string | null;
        lb_score: number | null;
        lb_url: string | null;
        letterboxd_url: string | null;
        release_year: number | null;
      }>(`/api/media?slug=${encodeURIComponent(selectedSlug)}`)
        .then((media) => {
          if (cancelled) return;
          setMovies((current) => current.map((movie) => (movie.slug === media.slug ? { ...movie, ...media } : movie)));
          const missing = media.lb_score == null;
          if (missing && tries < 4) {
            tries += 1;
            timer = window.setTimeout(loadMedia, 1500);
            return;
          }
          setScoresPending(false);
        })
        .catch(() => {
          if (!cancelled) setScoresPending(false);
        });
    };
    loadMedia();
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [selectedSlug]);
  const dates = useMemo(
    () => [...new Set(movies.flatMap((movie) => movie.showings.map((showing) => showing.show_date)))].sort(),
    [movies],
  );
  const months = useMemo(() => [...new Set(dates.map((date) => date.slice(0, 7)))], [dates]);
  const activeToken = shareToken || communityToken;
  const shareUrl = siteUrl();

  const loadCatalog = useCallback(async () => {
    const data = await api<{ movies: Movie[]; today: string }>("/api/catalog");
    setMovies((current) =>
      data.movies.map((movie) => {
        const previous = current.find((item) => item.slug === movie.slug);
        if (!previous) return movie;
        return {
          ...movie,
          trailer_url: movie.trailer_url ?? previous.trailer_url,
          trailer_title: movie.trailer_title ?? previous.trailer_title,
          trailer_search_url: movie.trailer_search_url ?? previous.trailer_search_url,
          rt_score: movie.rt_score ?? previous.rt_score,
          rt_url: movie.rt_url ?? previous.rt_url,
          lb_score: movie.lb_score ?? previous.lb_score,
          lb_url: movie.lb_url ?? previous.lb_url,
          letterboxd_url: movie.letterboxd_url ?? previous.letterboxd_url,
        };
      }),
    );
    setToday(data.today);
  }, []);

  const loadGroup = useCallback(async () => {
    if (!activeToken) return;
    const data = await api<GroupState & { needsJoin?: boolean; groupName?: string; profile?: Profile | null }>(
      `/api/groups/${activeToken}`,
    );
    if (data.needsJoin) {
      setNeedsJoin(true);
      setInviteName(data.groupName || "ROT Community");
      if (data.profile) setProfile(data.profile);
      return;
    }
    setNeedsJoin(false);
    setGroup(data);
    setProfile(data.me);
    if (data.featureAccess) setFeatureAccess(data.featureAccess);
  }, [activeToken]);

  const openCommunity = useCallback(async () => {
    const data = await api<GroupState>("/api/community");
    setCommunityToken(data.group.shareToken);
    setNeedsJoin(false);
    setGroup(data);
    setProfile(data.me);
    if (data.featureAccess) setFeatureAccess(data.featureAccess);
  }, []);

  const loadConnections = useCallback(async () => {
    if (!profile) {
      setConnections(null);
      return;
    }
    const data = await api<Connections>("/api/connections");
    setConnections(data);
  }, [profile]);

  useEffect(() => {
    void (async () => {
      try {
        const me = await api<{
          profile: Profile | null;
          isOwner?: boolean;
          ownerClaimConfigured?: boolean;
          featureAccess?: FeatureAccess;
        }>("/api/me");
        setProfile(me.profile);
        setIsOwner(Boolean(me.isOwner));
        setOwnerClaimConfigured(Boolean(me.ownerClaimConfigured));
        if (me.featureAccess) setFeatureAccess(me.featureAccess);
        await loadCatalog();
        if (shareToken) await loadGroup();
        else if (me.profile) await openCommunity();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not load");
      } finally {
        setReady(true);
      }
    })();
  }, [loadCatalog, loadGroup, openCommunity, shareToken]);

  useEffect(() => {
    void loadConnections().catch(() => undefined);
  }, [loadConnections]);

  useEffect(() => {
    if (!group) return;
    const timer = setInterval(() => {
      void loadGroup().catch(() => undefined);
      void loadCatalog().catch(() => undefined);
    }, 8000);
    return () => clearInterval(timer);
  }, [group, loadCatalog, loadGroup]);

  useEffect(() => {
    if (!group || tab !== "community" || communityFocus !== "chat") return;
    let stop = false;
    const pull = async () => {
      if (chatMode === "dm" && !dmWith) {
        setMessages([]);
        return;
      }
      const query = chatMode === "dm" ? `?with=${encodeURIComponent(dmWith)}` : "";
      const data = await api<{ messages: Message[] }>(`/api/groups/${group.group.shareToken}/messages${query}`);
      if (!stop) {
        setMessages(data.messages);
        setChatError("");
      }
    };
    void pull().catch((err) => {
      if (!stop) setChatError(err instanceof Error ? err.message : "Could not load messages");
    });
    const timer = setInterval(() => {
      void pull().catch((err) => {
        if (!stop) setChatError(err instanceof Error ? err.message : "Could not load messages");
      });
    }, 3000);
    return () => {
      stop = true;
      clearInterval(timer);
    };
  }, [group, tab, chatMode, dmWith, communityFocus]);

  const calendarShowingId = selectedShowing;

  useEffect(() => {
    if (!calendarShowingId) {
      setCalendarLinks(null);
      return;
    }
    void api<Record<string, string>>(`/api/calendar/${encodeURIComponent(calendarShowingId)}`)
      .then((links) => setCalendarLinks({ ...links, ics: apiUrl(links.ics) }))
      .catch(() => setCalendarLinks(null));
  }, [calendarShowingId]);

  const filteredShowings = (movie: Movie) =>
    movie.showings.filter((showing) => {
      if (dateFilter !== "all" && showing.show_date !== dateFilter) return false;
      if (theaterFilter !== "all" && showing.auditorium !== theaterFilter) return false;
      return true;
    });

  const grouped = useMemo(() => {
    const monthsMap = new Map<string, Map<string, Movie[]>>();
    for (const movie of movies) {
      if (movieFilter !== "all" && movie.slug !== movieFilter) continue;
      for (const showing of filteredShowings(movie)) {
        const monthKey = showing.show_date.slice(0, 7);
        const weekKey = weekStartSunday(showing.show_date);
        if (!monthsMap.has(monthKey)) monthsMap.set(monthKey, new Map());
        const weeks = monthsMap.get(monthKey)!;
        if (!weeks.has(weekKey)) weeks.set(weekKey, []);
        const list = weeks.get(weekKey)!;
        if (!list.some((item) => item.slug === movie.slug)) list.push(movie);
      }
    }
    return [...monthsMap.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([monthKey, weeks]) => ({
        monthKey,
        weeks: [...weeks.entries()]
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([weekKey, weekMovies]) => ({
            weekKey,
            movies: weekMovies.sort((a, b) => displayTitle(a.title).localeCompare(displayTitle(b.title))),
          })),
      }));
  }, [movies, movieFilter, dateFilter, theaterFilter]);

  const visibleShowings = (selectedMovie ? selectedMovie.showings : []).sort((a, b) => {
    if (a.start_local !== b.start_local) return a.start_local.localeCompare(b.start_local);
    return Number(a.auditorium === "1" ? 0 : 1) - Number(b.auditorium === "1" ? 0 : 1);
  });
  const showingWeeks = useMemo(() => {
    const weeks = new Map<string, Showing[]>();
    for (const showing of visibleShowings) {
      const weekKey = weekStartSunday(showing.show_date);
      if (!weeks.has(weekKey)) weeks.set(weekKey, []);
      weeks.get(weekKey)!.push(showing);
    }
    return [...weeks.entries()];
  }, [selectedMovie, selectedSlug]);
  const uniqueMovies = useMemo(() => {
    return movies
      .filter((movie) => movieFilter === "all" || movie.slug === movieFilter)
      .filter((movie) => filteredShowings(movie).length > 0)
      .sort((a, b) => displayTitle(a.title).localeCompare(displayTitle(b.title)));
  }, [movies, movieFilter, dateFilter, theaterFilter]);
  const activeShowing = selectedSlug ? visibleShowings.find((showing) => showing.id === selectedShowing) ?? null : null;
  const panelRef = useRef<HTMLDivElement>(null);
  const [panelPad, setPanelPad] = useState(0);

  useEffect(() => {
    const panel = panelRef.current;
    if (!activeShowing || !panel) {
      setPanelPad(0);
      return;
    }
    const keepChipVisible = () => {
      panel.scrollTop = 0;
      setPanelPad(Math.ceil(panel.getBoundingClientRect().height + 18));
      const chip = document.querySelector<HTMLElement>(".showtime-chip.on");
      if (!chip) return;
      const panelTop = panel.getBoundingClientRect().top;
      const box = chip.getBoundingClientRect();
      let delta = 0;
      if (box.bottom > panelTop - 12) delta = box.bottom - (panelTop - 12);
      else if (box.top < 12) delta = box.top - 12;
      if (!delta) return;
      const sheet = chip.closest(".movie-sheet");
      if (sheet instanceof HTMLElement && sheet.scrollHeight > sheet.clientHeight + 4) sheet.scrollTop += delta;
      else window.scrollBy(0, delta);
    };
    keepChipVisible();
    const observer = new ResizeObserver(keepChipVisible);
    observer.observe(panel);
    return () => observer.disconnect();
  }, [activeShowing?.id, group, profile?.id]);

  useEffect(() => {
    if (seatShowing.current === selectedShowing) return;
    seatShowing.current = selectedShowing;
    const mine = (group?.attendance ?? []).find(
      (row) => row.showing_id === selectedShowing && row.profile_id === profile?.id && row.status === "going",
    );
    setSeatDraft(mine?.seat ?? "");
  }, [selectedShowing, group, profile?.id]);

  useEffect(() => {
    if (!burst) return;
    const timer = window.setTimeout(() => setBurst(null), 860);
    return () => window.clearTimeout(timer);
  }, [burst]);

  const historyIndex = useRef(0);

  useEffect(() => {
    const restored = readView(window.location.search);
    const initial = restored.dialog === "leave" ? { ...restored, dialog: "" as const } : restored;
    applyingHistory.current = true;
    applyView(initial);
    const href = viewHref(initial, window.location.pathname, window.location.search, window.location.hash);
    window.history.replaceState({ rot: true, index: 0, leave: null }, "", href);
    historyIndex.current = 0;
    historyReady.current = true;
    queueMicrotask(() => {
      applyingHistory.current = false;
    });
    const onPop = (event: PopStateEvent) => {
      applyingHistory.current = true;
      const state = event.state as { rot?: boolean; index?: number; leave?: { href: string; name: string; newTab: boolean } | null } | null;
      historyIndex.current = typeof state?.index === "number" ? state.index : 0;
      const view = readView(window.location.search);
      applyView(view);
      if (view.dialog === "leave" && state?.leave) setLeavePrompt(state.leave);
      else setLeavePrompt(null);
      queueMicrotask(() => {
        applyingHistory.current = false;
      });
    };
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const target = event.target;
      if (!(target instanceof Element)) return;
      const anchor = target.closest("a");
      if (!anchor || anchor.dataset.skipLeave === "1") return;
      const href = anchor.href;
      if (!isExternalHref(href)) return;
      event.preventDefault();
      setLeavePrompt({ href, name: destinationName(href), newTab: anchor.target === "_blank" });
    };
    window.addEventListener("popstate", onPop);
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("popstate", onPop);
      document.removeEventListener("click", onClick, true);
    };
    // History is restored once on mount; later view changes are written by the effect below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!historyReady.current || applyingHistory.current) return;
    const view = currentView();
    const href = viewHref(view, window.location.pathname, window.location.search, window.location.hash);
    const now = `${window.location.pathname}${window.location.search}${window.location.hash}`;
    if (href === now && sameView(view, readView(window.location.search))) return;
    historyIndex.current += 1;
    window.history.pushState({ rot: true, index: historyIndex.current, leave: leavePrompt }, "", href);
  }, [tab, selectedSlug, selectedShowing, profileId, chatMode, dmWith, communityFocus, showJoin, calendarPrompt, leavePrompt]);

  function replaceView(next: AppView) {
    applyingHistory.current = true;
    applyView(next);
    const href = viewHref(next, window.location.pathname, window.location.search, window.location.hash);
    window.history.replaceState({ rot: true, index: historyIndex.current, leave: null }, "", href);
    queueMicrotask(() => {
      applyingHistory.current = false;
    });
  }

  function stepBack(parent: AppView) {
    if (historyIndex.current > 0 && window.history.state?.rot) {
      window.history.back();
      return;
    }
    replaceView(parent);
  }

  function playFx(kind: FxBurst["kind"], movie: Movie | null = selectedMovie) {
    if (!movie || prefersReducedMotion()) return;
    setBurst({ id: Date.now(), kind, theme: movieTheme(movie) });
  }

  function peopleFor(showingId: string) {
    return (group?.attendance ?? []).filter((row) => row.showing_id === showingId);
  }

  function moviePeople(movie: Movie) {
    const ids = new Set(movie.showings.map((showing) => showing.id));
    const byPerson = new Map<string, Attendance>();
    for (const row of group?.attendance ?? []) {
      if (!ids.has(row.showing_id)) continue;
      const previous = byPerson.get(row.profile_id);
      if (!previous || (previous.status === "interested" && row.status === "going")) byPerson.set(row.profile_id, row);
    }
    return [...byPerson.values()];
  }

  function upcomingGoing() {
    const rows: { movie: Movie; showing: Showing; people: Attendance[] }[] = [];
    for (const movie of movies) {
      for (const showing of movie.showings) {
        if (today && showing.show_date < today) continue;
        const people = peopleFor(showing.id);
        if (people.length === 0) continue;
        rows.push({ movie, showing, people });
      }
    }
    return rows.sort((a, b) => a.showing.start_local.localeCompare(b.showing.start_local));
  }

  function attendanceLockedHint() {
    if (!profile) return "Join with a first name, then set a password on Profile, to see who is going.";
    if (!group) return "Join the community to see who is going.";
    if (!featureAccess.attendance) return "Set a password on Profile to see who is going.";
    return "";
  }

  function seenBy(movieSlug: string) {
    return (group?.watched ?? []).filter((row) => row.movie_slug === movieSlug);
  }

  function iSaw(movieSlug: string) {
    return Boolean(profile && (group?.watched ?? []).some((row) => row.movie_slug === movieSlug && row.profile_id === profile.id));
  }

  function plansFor(memberId: string) {
    return (group?.attendance ?? [])
      .filter((row) => row.profile_id === memberId)
      .map((row) => {
        const movie = movies.find((item) => item.showings.some((showing) => showing.id === row.showing_id));
        const showing = movie?.showings.find((item) => item.id === row.showing_id);
        return movie && showing ? { ...row, movie, showing } : null;
      })
      .filter((row): row is NonNullable<typeof row> => Boolean(row))
      .sort((a, b) => a.showing.start_local.localeCompare(b.showing.start_local));
  }

  async function createProfile() {
    setError("");
    const data = await api<{ profile: Profile; restoreCode?: string }>("/api/profile", {
      method: "POST",
      body: JSON.stringify({
        firstName: name,
        nickname,
        avatarEmoji: emoji,
        avatarColor: color,
        bio,
        favoriteGenre: genre,
        cinemaSavant: cinemaSavant === "" ? profile?.cinema_savant : cinemaSavant === "yes",
      }),
    });
    setProfile(data.profile);
    const me = await api<{ featureAccess?: FeatureAccess }>("/api/me");
    if (me.featureAccess) setFeatureAccess(me.featureAccess);
    if (data.restoreCode) setRestoreOut(data.restoreCode);
    if (shareToken) {
      await api(`/api/groups/${shareToken}/join`, { method: "POST", body: "{}" });
      await loadGroup();
    } else {
      await openCommunity();
    }
  }

  async function restoreProfile() {
    setError("");
    const data = await api<{ profile: Profile; restoreCode?: string }>("/api/profile/restore", {
      method: "POST",
      body: JSON.stringify({ restoreCode: restore }),
    });
    setProfile(data.profile);
    if (data.restoreCode) setRestoreOut(data.restoreCode);
    if (shareToken) {
      await api(`/api/groups/${shareToken}/join`, { method: "POST", body: "{}" });
      await loadGroup();
    } else {
      await openCommunity();
    }
  }

  async function joinGroup() {
    if (shareToken) {
      await api(`/api/groups/${shareToken}/join`, { method: "POST", body: "{}" });
      await loadGroup();
      return;
    }
    await openCommunity();
  }

  async function setAttendance(showingId: string, status: string) {
    if (!group) {
      setShowJoin(true);
      return;
    }
    const data = await api<GroupState>(`/api/groups/${group.group.shareToken}/attendance`, {
      method: "POST",
      body: JSON.stringify({ showingId, status: status || null }),
    });
    setGroup(data);
    setStatusNote(status === "going" ? "You're going." : status === "interested" ? "Marked interested." : "Your choice was removed.");
    if (status === "going") {
      playFx("going");
      setCalendarPrompt(true);
    }
  }

  async function setSeat(showingId: string, seat: string) {
    if (!group) {
      setShowJoin(true);
      return;
    }
    const data = await api<GroupState>(`/api/groups/${group.group.shareToken}/attendance`, {
      method: "POST",
      body: JSON.stringify({ showingId, seat }),
    });
    setGroup(data);
    setStatusNote(seat.trim() ? `Seat ${seat.trim().toUpperCase()} saved.` : "Seat removed.");
  }

  async function setSeen(movieSlug: string, seen: boolean) {
    if (!group) {
      setShowJoin(true);
      return;
    }
    const data = await api<GroupState>(`/api/groups/${group.group.shareToken}/watched`, {
      method: "POST",
      body: JSON.stringify({ movieSlug, seen }),
    });
    setGroup(data);
  }

  async function addRecommendation() {
    if (!group) return;
    const data = await api<GroupState>(`/api/groups/${group.group.shareToken}/recommendations`, {
      method: "POST",
      body: JSON.stringify({
        movieSlug: pickSlug || null,
        title: pickTitle,
        note: pickNote,
      }),
    });
    setGroup(data);
    setPickTitle("");
    setPickSlug("");
    setPickNote("");
  }

  async function removeRecommendation(id: string) {
    if (!group) return;
    const data = await api<GroupState>(`/api/groups/${group.group.shareToken}/recommendations`, {
      method: "POST",
      body: JSON.stringify({ removeId: id }),
    });
    setGroup(data);
  }

  async function addGoogleEvent() {
    if (!activeShowing) return;
    if (!profile) {
      setShowJoin(true);
      return;
    }
    try {
      const result = await api<{ duplicate: boolean }>("/api/google/event", {
        method: "POST",
        body: JSON.stringify({ showingId: activeShowing.id }),
      });
      setError(result.duplicate ? "That showing is already on your Google Calendar." : "Added to your Google Calendar.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not add the event");
    }
  }

  async function sendMessage() {
    if (!group || !draft.trim()) return;
    try {
      await api(`/api/groups/${group.group.shareToken}/messages`, {
        method: "POST",
        body: JSON.stringify({ body: draft, recipientId: chatMode === "dm" ? dmWith : null }),
      });
      setDraft("");
      const query = chatMode === "dm" && dmWith ? `?with=${encodeURIComponent(dmWith)}` : "";
      const data = await api<{ messages: Message[] }>(`/api/groups/${group.group.shareToken}/messages${query}`);
      setMessages(data.messages);
      setChatError("");
    } catch (err) {
      setChatError(err instanceof Error ? err.message : "Could not send the message");
    }
  }

  async function copyShare() {
    if (!shareUrl) return;
    await navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  function currentView(): AppView {
    return {
      tab,
      movie: selectedSlug,
      showing: selectedShowing,
      member: profileId,
      chat: chatMode,
      withId: dmWith,
      focus: tab === "community" ? communityFocus : "going",
      dialog: showJoin ? "join" : calendarPrompt ? "calendar" : leavePrompt ? "leave" : "",
    };
  }

  function applyView(view: AppView) {
    setTab(view.tab);
    setSelectedSlug(view.movie);
    setSelectedShowing(view.showing);
    setProfileId(view.member);
    setChatMode(view.chat);
    setDmWith(view.withId);
    setCommunityFocus(view.focus);
    setShowJoin(view.dialog === "join");
    setCalendarPrompt(view.dialog === "calendar");
    if (view.dialog !== "leave") setLeavePrompt(null);
  }

  const viewedMember = group?.members.find((member) => member.id === profileId) ?? null;
  const mustJoinShare = Boolean(shareToken) && needsJoin && !group;
  const myPlans = (group?.attendance ?? [])
    .filter((row) => row.profile_id === profile?.id)
    .map((row) => {
      const movie = movies.find((item) => item.showings.some((showing) => showing.id === row.showing_id));
      const showing = movie?.showings.find((item) => item.id === row.showing_id);
      return showing && movie ? { ...row, movie, showing } : null;
    })
    .filter((row): row is NonNullable<typeof row> => Boolean(row))
    .sort((a, b) => a.showing.start_local.localeCompare(b.showing.start_local));
  const mySeen = (group?.watched ?? []).filter((row) => row.profile_id === profile?.id);

  const movieBrowser = (
    <>
      <div className="filters labeled">
        <label className="label">
          Browse movies
          <select value={browseView} onChange={(e) => setBrowseView(e.target.value as "weeks" | "unique")}>
            <option value="weeks">Month and week</option>
            <option value="unique">Unique movies</option>
          </select>
        </label>
        <label className="label">
          Date
          <select value={dateFilter} onChange={(e) => setDateFilter(e.target.value)}>
            <option value="all">All dates</option>
            {dates.map((date) => (
              <option key={date} value={date}>
                {formatDay(date)}
              </option>
            ))}
          </select>
        </label>
        <label className="label">
          Movie
          <select
            value={movieFilter}
            onChange={(e) => {
              setMovieFilter(e.target.value);
              setSelectedSlug(e.target.value === "all" ? "" : e.target.value);
            }}
          >
            <option value="all">All movies</option>
            {movies.map((movie) => (
              <option key={movie.slug} value={movie.slug}>
                {displayTitle(movie.title)}
              </option>
            ))}
          </select>
        </label>
        <label className="label">
          Theater
          <select value={theaterFilter} onChange={(e) => setTheaterFilter(e.target.value)}>
            <option value="all">All theaters</option>
            <option value="1">Theater 1 · big theater</option>
            <option value="2">Theater 2</option>
            <option value="3">Theater 3</option>
          </select>
        </label>
      </div>
      <p className="hint view-hint">
        {browseView === "unique"
          ? `${uniqueMovies.length} movies, each listed once. Open a movie to see every showtime.`
          : "Movies are grouped by month, then by week. A film appears in every week it plays. Open it to see every showtime."}
      </p>
      {attendanceLockedHint() ? <p className="hint">{attendanceLockedHint()}</p> : null}

      {selectedMovie ? (
        <div className={`movie-sheet ${activeShowing ? "has-panel" : ""}`}>
          <div className="detail" style={panelPad ? { paddingBottom: panelPad } : undefined}>
            {selectedMovie.poster_url ? (
              <img src={selectedMovie.poster_url} alt="" />
            ) : (
              <div className="poster-fallback">{displayTitle(selectedMovie.title)}</div>
            )}
            <div className="detail-body">
              <button
                className="ghost back-movies"
                type="button"
                onClick={() =>
                  stepBack({
                    ...currentView(),
                    movie: "",
                    showing: "",
                    dialog: "",
                  })
                }
              >
                Back to movies
              </button>
              <h3>
                {selectedMovie.isNew ? <span className="badge">New</span> : null}
                <span aria-hidden="true">{themeEmoji(movieTheme(selectedMovie))} </span>
                {displayTitle(selectedMovie.title)}
              </h3>
              <p>
                {selectedMovie.rating ?? "NR"} · {selectedMovie.runtime ?? "?"} min
              </p>
              <p>{selectedMovie.description}</p>
              <MovieScores movie={selectedMovie} pending={scoresPending} />
              <MovieTrailer movie={selectedMovie} />
              <p className="hint">{visibleShowings.length} upcoming showtimes. Tap one to see who's going.</p>
              {statusNote ? (
                <p className="status-note" role="status">
                  {statusNote}
                </p>
              ) : null}
              <div className="showtime-weeks">
                {showingWeeks.map(([weekKey, weekShowings]) => (
                  <section className="showtime-week" key={weekKey}>
                    <h4>{formatWeek(weekKey)}</h4>
                    <div className="showtime-list">
                      {weekShowings.map((showing) => (
                        <button
                          key={showing.id}
                          type="button"
                          className={`showtime-chip ${activeShowing?.id === showing.id ? "on" : ""}`}
                          aria-pressed={activeShowing?.id === showing.id}
                          onClick={() => setSelectedShowing(showing.id === selectedShowing ? "" : showing.id)}
                        >
                          <strong>{formatDay(showing.show_date)} · {showing.time_label}</strong>
                          <span>
                            Theater {showing.auditorium ?? "?"}
                            {showing.auditorium === "1" ? " · big theater" : ""}
                            {showing.sold_out ? " · sold out" : ""}
                          </span>
                          {group && featureAccess.attendance ? (
                            <AttendeeFaces rows={peopleFor(showing.id)} members={group.members} limit={3} />
                          ) : null}
                        </button>
                      ))}
                    </div>
                  </section>
                ))}
              </div>
            </div>
          </div>
          {activeShowing ? (
            <div className="showtime-panel" ref={panelRef}>
              <p className="eyebrow">Selected showtime</p>
              <div className="showing-head">
                <strong>
                  {formatDay(activeShowing.show_date)} · {activeShowing.time_label}
                </strong>
                <span className={activeShowing.auditorium === "1" ? "theater1" : ""}>
                  Theater {activeShowing.auditorium ?? "TBA"}
                  {activeShowing.auditorium === "1" ? " · big theater" : ""}
                  {activeShowing.sold_out ? " · sold out" : ""}
                </span>
              </div>
                  {group && featureAccess.attendance ? (
                    <div className="people">
                      {peopleFor(activeShowing.id).length === 0 ? (
                        "No one's marked this showing yet."
                      ) : (
                        <AttendeeFaces rows={peopleFor(activeShowing.id)} members={group.members} limit={12} />
                      )}
                    </div>
                  ) : (
                    <p className="hint">{attendanceLockedHint()}</p>
                  )}
                  {profile && featureAccess.attendance && peopleFor(activeShowing.id).some((row) => row.profile_id === profile.id && row.status === "going") ? (
                    <div className="seat-edit">
                      <label className="label">
                        Your seat, optional
                        <input
                          value={seatDraft}
                          onChange={(e) => setSeatDraft(e.target.value)}
                          placeholder="H12"
                          maxLength={6}
                          autoCapitalize="characters"
                        />
                      </label>
                      <div className="seat-actions">
                        <button className="primary" type="button" onClick={() => void setSeat(activeShowing.id, seatDraft).catch((err) => setError(err.message))}>
                          Save seat
                        </button>
                        {peopleFor(activeShowing.id).some((row) => row.profile_id === profile.id && row.seat) ? (
                          <button className="ghost" type="button" onClick={() => void setSeat(activeShowing.id, "").catch((err) => setError(err.message))}>
                            Remove seat
                          </button>
                        ) : null}
                      </div>
                    </div>
                  ) : null}
                  {group && featureAccess.seen ? (
                    <p className="hint">
                      {seenBy(selectedMovie.slug).length
                        ? `Seen by ${seenBy(selectedMovie.slug).map((row) => row.display_name).join(", ")}`
                        : "Nobody's marked this one seen yet."}
                    </p>
                  ) : null}
                  <div className="action-row">
                    {activeShowing.ticket_url ? (
                      <a
                        className="ticket-check"
                        href={activeShowing.ticket_url}
                        target="_blank"
                        rel="noreferrer"
                        onClick={() => playFx("tickets", selectedMovie)}
                      >
                        Check seats and tickets for this showing
                      </a>
                    ) : (
                      <span className="hint">Ticket link coming soon</span>
                    )}
                    {calendarLinks ? (
                      <details className="calendar-menu">
                        <summary>📅 Add to calendar</summary>
                        <a href={calendarLinks.google} target="_blank" rel="noreferrer" onClick={() => playFx("calendar", selectedMovie)}>
                          Google Calendar
                        </a>
                        <a href={calendarLinks.outlook} target="_blank" rel="noreferrer" onClick={() => playFx("calendar", selectedMovie)}>
                          Outlook
                        </a>
                        <a href={calendarLinks.outlookOffice} target="_blank" rel="noreferrer" onClick={() => playFx("calendar", selectedMovie)}>
                          Outlook 365
                        </a>
                        <a href={calendarLinks.ics} onClick={() => playFx("calendar", selectedMovie)}>
                          Apple Calendar .ics
                        </a>
                      </details>
                    ) : null}
                  </div>
                  {group ? (
                    <div className="plan-actions">
                      {featureAccess.attendance ? (
                        <>
                          <button
                            className={peopleFor(activeShowing.id).some((row) => row.profile_id === profile?.id && row.status === "going") ? "primary" : "ghost"}
                            type="button"
                            onClick={() => void setAttendance(activeShowing.id, "going").catch((err) => setError(err.message))}
                          >
                            Going
                          </button>
                          <button
                            className={peopleFor(activeShowing.id).some((row) => row.profile_id === profile?.id && row.status === "interested") ? "primary" : "ghost"}
                            type="button"
                            onClick={() => void setAttendance(activeShowing.id, "interested").catch((err) => setError(err.message))}
                          >
                            Interested
                          </button>
                          {peopleFor(activeShowing.id).some((row) => row.profile_id === profile?.id) ? (
                            <button className="ghost" type="button" onClick={() => void setAttendance(activeShowing.id, "").catch((err) => setError(err.message))}>
                              Remove plan
                            </button>
                          ) : null}
                        </>
                      ) : null}
                      {featureAccess.seen ? (
                        <button className="ghost" type="button" onClick={() => void setSeen(selectedMovie.slug, !iSaw(selectedMovie.slug)).catch((err) => setError(err.message))}>
                          {iSaw(selectedMovie.slug) ? "Seen" : "Mark seen"}
                        </button>
                      ) : null}
                      {featureAccess.googleCalendar && connections?.googleConnected && connections.calendarId ? (
                        <button className="ghost" type="button" onClick={() => void addGoogleEvent()}>
                          Add to my Google Calendar
                        </button>
                      ) : null}
                    </div>
                  ) : (
                    <p className="hint">Add your name to mark going or interested. Tickets and calendar links stay open.</p>
                  )}
                  {selectedMovie.letterboxd_url ? (
                    <p className="hint">
                      <a href={selectedMovie.letterboxd_url} target="_blank" rel="noreferrer">
                        Open this film on Letterboxd
                      </a>
                    </p>
                  ) : (
                    <p className="hint">No Letterboxd page for this one yet.</p>
                  )}
                  {profile?.cinema_savant === false && !isOwner ? (
                    <>
                      <TicketRequestCard movies={[selectedMovie]} movieSlug={selectedMovie.slug} showingId={activeShowing.id} />
                      <TicketInbox isOwner={false} />
                    </>
                  ) : null}
                  {isOwner ? <TicketInbox isOwner /> : null}
            </div>
          ) : null}
        </div>
      ) : browseView === "unique" ? (
        <div className="movie-grid">
          {uniqueMovies.map((movie) => (
            <button
              key={movie.slug}
              type="button"
              className="poster-card"
              onClick={() => {
                setTab("movies");
                setSelectedSlug(movie.slug);
                setSelectedShowing("");
                setStatusNote("");
              }}
            >
              {movie.poster_url ? (
                <img src={movie.poster_url} alt="" />
              ) : (
                <div className="poster-fallback">{displayTitle(movie.title)}</div>
              )}
              <div className="meta">
                {movie.isNew ? <span className="badge">New</span> : null}
                {movie.showings.some((showing) => showing.auditorium === "1") ? (
                  <span className="badge red">Theater 1</span>
                ) : null}
                <h3>
                  <span aria-hidden="true">{themeEmoji(movieTheme(movie))} </span>
                  {displayTitle(movie.title)}
                </h3>
                <MovieScores movie={movie} compact />
                <div className="muted">
                  {movie.rating} · {movie.runtime} min · {movie.showings.length} showtimes
                  {group && seenBy(movie.slug).length ? " · Seen" : ""}
                </div>
                {group && featureAccess.attendance ? <AttendeeFaces rows={moviePeople(movie)} members={group.members} limit={3} /> : null}
              </div>
            </button>
          ))}
        </div>
      ) : (
        grouped.map(({ monthKey, weeks }) => {
          const monthOpen = openMonths[monthKey] ?? monthKey === (today.slice(0, 7) || months[0]);
          return (
            <section className="month-block" key={monthKey}>
              <button
                className="month-toggle"
                aria-expanded={monthOpen}
                onClick={() => setOpenMonths((state) => ({ ...state, [monthKey]: !monthOpen }))}
              >
                <span>{formatMonth(monthKey)}</span>
                <span className="chevron">{monthOpen ? "Hide" : "Show"}</span>
              </button>
              {monthOpen ? (
                <div className="month-body">
                  {weeks.map(({ weekKey, movies: weekMovies }) => {
                    const weekOpen = openWeeks[`${monthKey}-${weekKey}`] ?? weekKey === weekStartSunday(today || weekKey);
                    return (
                      <section className="week-block" key={`${monthKey}-${weekKey}`}>
                        <button
                          className="week-toggle"
                          aria-expanded={weekOpen}
                          onClick={() =>
                            setOpenWeeks((state) => ({
                              ...state,
                              [`${monthKey}-${weekKey}`]: !weekOpen,
                            }))
                          }
                        >
                          <span>{formatWeek(weekKey)}</span>
                          <span className="chevron">{weekMovies.length} movies</span>
                        </button>
                        {weekOpen ? (
                          <div className="week-body">
                            <div className="movie-grid">
                              {weekMovies.map((movie) => (
                                <button
                                  key={`${weekKey}-${movie.slug}`}
                                  type="button"
                                  className="poster-card"
                                  onClick={() => {
                                    setTab("movies");
                                    setSelectedSlug(movie.slug);
                                    setSelectedShowing("");
                                    setStatusNote("");
                                  }}
                                >
                                  {movie.poster_url ? (
                                    <img src={movie.poster_url} alt="" />
                                  ) : (
                                    <div className="poster-fallback">{displayTitle(movie.title)}</div>
                                  )}
                                  <div className="meta">
                                    {movie.isNew ? <span className="badge">New</span> : null}
                                    {movie.showings.some(
                                      (showing) =>
                                        showing.auditorium === "1" &&
                                        showing.show_date.slice(0, 7) === monthKey &&
                                        weekStartSunday(showing.show_date) === weekKey,
                                    ) ? (
                                      <span className="badge red">Theater 1</span>
                                    ) : null}
                                    <h3>
                                      <span aria-hidden="true">{themeEmoji(movieTheme(movie))} </span>
                                      {displayTitle(movie.title)}
                                    </h3>
                                    <MovieScores movie={movie} compact />
                                    <div className="muted">
                                      {movie.rating} · {movie.runtime} min · {movie.showings.length} showtimes
                                      {group && seenBy(movie.slug).length ? " · Seen" : ""}
                                    </div>
                                    {group && featureAccess.attendance ? (
                                      <AttendeeFaces rows={moviePeople(movie)} members={group.members} limit={3} />
                                    ) : null}
                                  </div>
                                </button>
                              ))}
                            </div>
                          </div>
                        ) : null}
                      </section>
                    );
                  })}
                </div>
              ) : null}
            </section>
          );
        })
      )}
    </>
  );

  const passwordCard = (
    <div className="share-card stack">
      <strong>Extra features stay free</strong>
      <p className="hint">
        Movies, tickets, calendar links, and asking a member for a ticket need no password. Set a password only if you want chat, who's going, seen-it, recommendations, and Google Calendar. No payment.
      </p>
      {profile && !profile.has_password ? (
        <>
          <label className="label">
            Password
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="At least 8 characters" />
          </label>
          <button
            className="primary"
            type="button"
            onClick={() =>
              void api("/api/profile/password", { method: "POST", body: JSON.stringify({ password }) })
                .then(async () => {
                  setPassword("");
                  const me = await api<{ profile: Profile | null; featureAccess?: FeatureAccess }>("/api/me");
                  setProfile(me.profile ? { ...me.profile, has_password: true } : me.profile);
                  if (me.featureAccess) setFeatureAccess(me.featureAccess);
                  if (shareToken) await loadGroup();
                  else await openCommunity();
                })
                .catch((err) => setError(err.message))
            }
          >
            Set password
          </button>
        </>
      ) : null}
      {!profile?.has_password ? (
        <>
          <p className="hint">Already set a password? Sign in with your first name, nickname, and password.</p>
          <input value={signFirst} onChange={(e) => setSignFirst(e.target.value)} placeholder="First name" />
          <input value={signNick} onChange={(e) => setSignNick(e.target.value)} placeholder="Nickname, optional" />
          <input type="password" value={signPassword} onChange={(e) => setSignPassword(e.target.value)} placeholder="Password" />
          <button
            className="ghost"
            type="button"
            onClick={() =>
              void api<{ profile: Profile }>("/api/profile/signin", {
                method: "POST",
                body: JSON.stringify({ firstName: signFirst, nickname: signNick, password: signPassword }),
              })
                .then(async (data) => {
                  setProfile(data.profile);
                  setSignPassword("");
                  const me = await api<{ featureAccess?: FeatureAccess }>("/api/me");
                  if (me.featureAccess) setFeatureAccess(me.featureAccess);
                  if (shareToken) await loadGroup();
                  else await openCommunity();
                })
                .catch((err) => setError(err.message))
            }
          >
            Sign in with password
          </button>
        </>
      ) : (
        <p className="hint">Password extras are on for this profile.</p>
      )}
    </div>
  );

  const joinForm = (
    <div className="welcome stack">
      <p className="eyebrow">{APP_NAME}</p>
      <h2>{shareToken ? `Come join ${inviteName}` : "Pick a name and come on in"}</h2>
      <p className="hint">{APP_ABOUT}</p>
      <p className="hint">Just a first name. Nickname is optional. No password, no fuss. You can browse movies first and join when you want to mark a showing.</p>
      <label className="label">
        First name
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Your first name" maxLength={40} />
      </label>
      <label className="label">
        Nickname, optional
        <input value={nickname} onChange={(e) => setNickname(e.target.value)} placeholder="Your nickname" maxLength={40} />
      </label>
      {name.trim() ? <p className="hint">Shown as {formatMemberName(name, nickname)}</p> : null}
      <label className="label">
        Short bio, optional
        <input value={bio} onChange={(e) => setBio(e.target.value)} placeholder="A line about you" maxLength={160} />
      </label>
      <label className="label">
        Favorite genre, optional
        <select value={genre} onChange={(e) => setGenre(e.target.value)}>
          <option value="">No favorite yet</option>
          {GENRES.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
      </label>
      <div>
        <div className="label">Are you a Cinema Savant user? (required)</div>
        <div className="swatches">
          <button type="button" className={`swatch wide ${cinemaSavant === "yes" ? "on" : ""}`} onClick={() => setCinemaSavant("yes")}>
            Yes
          </button>
          <button type="button" className={`swatch wide ${cinemaSavant === "no" ? "on" : ""}`} onClick={() => setCinemaSavant("no")}>
            No
          </button>
        </div>
        {cinemaSavant === "no" ? (
          <p className="hint">After you save your profile, open a movie to ask a member for a ticket. That stays private.</p>
        ) : null}
      </div>
      <div>
        <div className="label">Avatar, optional</div>
        <div className="swatches">
          <button type="button" className={`swatch ${emoji === "" ? "on" : ""}`} onClick={() => setEmoji("")}>
            Aa
          </button>
          {AVATAR_EMOJI.map((item) => (
            <button key={item} type="button" className={`swatch ${emoji === item ? "on" : ""}`} onClick={() => setEmoji(item)}>
              {item}
            </button>
          ))}
        </div>
        <div className="swatches">
          {AVATAR_COLORS.map((item) => (
            <button
              key={item}
              type="button"
              className={`color-dot ${color === item ? "on" : ""}`}
              style={{ background: item }}
              onClick={() => setColor(item)}
              aria-label="Avatar color"
            />
          ))}
        </div>
      </div>
      <button
        className="primary"
        disabled={!profile && cinemaSavant === ""}
        onClick={() =>
          void (async () => {
            try {
              if (!profile && cinemaSavant === "") throw new Error("Answer whether you are a Cinema Savant user");
              if (!profile && !name.trim()) throw new Error("Enter a first name");
              if (profile) await joinGroup();
              else await createProfile();
              replaceView({ ...currentView(), tab: "movies", dialog: "" });
            } catch (err) {
              setError(err instanceof Error ? err.message : "Could not join");
            }
          })()
        }
      >
        {shareToken ? "Join ROT Community" : "Let's go"}
      </button>
      {!shareToken ? (
        <button
          className="ghost"
          type="button"
          onClick={() => stepBack({ ...currentView(), dialog: "" })}
        >
          Keep browsing
        </button>
      ) : null}
      <button className="ghost" type="button" onClick={() => setShowRestore((value) => !value)}>
        {showRestore ? "Hide restore" : "I already have a profile on another device"}
      </button>
      {showRestore ? (
        <>
          <input value={restore} onChange={(e) => setRestore(e.target.value)} placeholder="Restore code" />
          <button
            className="primary"
            onClick={() =>
              void restoreProfile()
                .then(() => replaceView({ ...currentView(), tab: "movies", dialog: "" }))
                .catch((err) => setError(err.message))
            }
          >
            Restore profile
          </button>
        </>
      ) : null}
      {restoreOut ? <p className="share">Save this restore code for another device: {restoreOut}</p> : null}
      {passwordCard}
      {error ? <p className="error">{error}</p> : null}
    </div>
  );

  return (
    <div className="shell has-tabs">
      <div className="notice">{NOTICE}</div>

      {!ready ? (
        <div className="welcome-wrap">
          <p className="hint">
            <span className="reel-spin" aria-hidden="true">
              🎞️
            </span>{" "}
            Pulling up the showtimes…
          </p>
        </div>
      ) : null}

      {ready && mustJoinShare ? <div className="welcome-wrap">{joinForm}</div> : null}

      {ready && !mustJoinShare ? (
        <div className="dash" id="main">
          <nav className="dash-tabs" aria-label="Main">
            {(
              [
                ["movies", "Movies"],
                ["community", "Community"],
                ["plans", "My Plans"],
                ["profile", "Profile"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                className={tab === id ? "on" : ""}
                aria-current={tab === id ? "page" : undefined}
                onClick={() => {
                  setTab(id);
                  setSelectedSlug("");
                  setSelectedShowing("");
                  setProfileId("");
                  if (id === "community" && tab !== "community") setCommunityFocus("going");
                }}
              >
                {label}
              </button>
            ))}
          </nav>

          {error && !showJoin ? <p className="error">{error}</p> : null}

          {tab === "movies" ? (
            <div className="browse-shell">
              <header className="home-banner">
                <div className="home-banner-photo">
                  <img src={assetUrl("/rot-community-cover.jpg")} alt="ROT Community, red theater seats facing a glowing screen" />
                </div>
                <div className="home-banner-bar">
                  <div className="home-banner-copy">
                    <h2>What's playing</h2>
                    <p>{APP_SUBTITLE}</p>
                  </div>
                  <button className="primary" type="button" onClick={() => (profile ? setTab("profile") : setShowJoin(true))}>
                    {profile ? `Hi, ${profile.display_name}` : "Add your name"}
                  </button>
                </div>
              </header>
              {movieBrowser}
            </div>
          ) : null}

          {tab === "community" ? (
            <div className="community dash-panel">
              <div className="focus-switch" role="tablist" aria-label="Community">
                {(
                  [
                    ["going", "Who's going"],
                    ["chat", "Chat"],
                    ["members", "Members"],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    role="tab"
                    className={communityFocus === id ? "on" : ""}
                    aria-selected={communityFocus === id}
                    onClick={() => {
                      setCommunityFocus(id);
                      setProfileId("");
                    }}
                  >
                    {label}
                  </button>
                ))}
              </div>
              {!profile || !group ? (
                <div className="share-card stack">
                  <h3>{communityFocus === "going" ? "Who's going" : communityFocus === "members" ? "Members" : "Chat"}</h3>
                  <p className="hint">Join with a first name, then set a password on Profile, to see who is going, chat, and member plans.</p>
                  <button className="primary" type="button" onClick={() => setShowJoin(true)}>
                    Join with a first name
                  </button>
                </div>
              ) : communityFocus === "going" ? (
                <div className="stack">
                  {!featureAccess.attendance ? (
                    passwordCard
                  ) : upcomingGoing().length === 0 ? (
                    <p className="hint">Nobody has marked an upcoming showing yet. Open a movie and mark a showtime as going.</p>
                  ) : (
                    upcomingGoing().map(({ movie, showing, people }) => {
                      const mine = people.find((row) => row.profile_id === profile.id);
                      return (
                        <article className="going-card" key={showing.id}>
                          <button
                            className="going-open"
                            type="button"
                            onClick={() => {
                              setTab("movies");
                              setSelectedSlug(movie.slug);
                              setSelectedShowing(showing.id);
                            }}
                          >
                            <strong>{displayTitle(movie.title)}</strong>
                            <span className="muted">
                              {formatDay(showing.show_date)} · {showing.time_label} · Theater {showing.auditorium ?? "TBA"}
                              {showing.sold_out ? " · sold out" : ""}
                            </span>
                          </button>
                          <AttendeeFaces rows={people} members={group.members} limit={8} />
                          {mine?.status === "going" ? (
                            <p className="hint">You're going{mine.seat ? ` · seat ${mine.seat}` : ""}.</p>
                          ) : (
                            <button className="primary" type="button" onClick={() => void setAttendance(showing.id, "going").catch((err) => setError(err.message))}>
                              Join this showing
                            </button>
                          )}
                        </article>
                      );
                    })
                  )}
                </div>
              ) : communityFocus === "chat" ? (
                <div className="share-card stack">
                  <div className="chat-people" role="list">
                    <button
                      className={chatMode === "group" ? "on" : ""}
                      type="button"
                      onClick={() => {
                        setChatMode("group");
                        setDmWith("");
                      }}
                    >
                      Group chat
                    </button>
                    {group.members
                      .filter((member) => member.id !== profile.id)
                      .map((member) => (
                        <button
                          key={member.id}
                          className={chatMode === "dm" && dmWith === member.id ? "on" : ""}
                          type="button"
                          onClick={() => {
                            setChatMode("dm");
                            setDmWith(member.id);
                          }}
                        >
                          <Avatar profile={member} size={22} />
                          {member.display_name}
                        </button>
                      ))}
                  </div>
                  {!featureAccess.messages ? (
                    passwordCard
                  ) : (
                    <>
                      {chatError ? <p className="error">{chatError}</p> : null}
                      <div className="messages">
                        {messages.map((message) => (
                          <div className="message" key={message.id}>
                            <div>
                              <Avatar profile={message} />
                              <strong>{message.display_name}</strong>
                            </div>
                            <MessageBody body={message.body} />
                          </div>
                        ))}
                      </div>
                      {chatMode === "group" || dmWith ? (
                        <div className="composer">
                          <textarea value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Write a message" />
                          <button className="primary" onClick={() => void sendMessage()}>
                            Send
                          </button>
                        </div>
                      ) : null}
                    </>
                  )}
                </div>
              ) : viewedMember ? (
                <div className="profile-card">
                  <button className="ghost" type="button" onClick={() => stepBack({ ...currentView(), member: "" })}>
                    Back to members
                  </button>
                  <div className="profile-hero">
                    <Avatar profile={viewedMember} size={56} />
                    <div>
                      <h3>{viewedMember.display_name}</h3>
                      {viewedMember.favorite_genre ? <p className="hint">Favorite genre · {viewedMember.favorite_genre}</p> : null}
                      {viewedMember.bio ? <p className="hint">{viewedMember.bio}</p> : null}
                      {viewedMember.letterboxd_username ? (
                        <p className="hint">
                          <a href={`https://letterboxd.com/${viewedMember.letterboxd_username}/`} target="_blank" rel="noreferrer">
                            Letterboxd profile
                          </a>
                        </p>
                      ) : null}
                    </div>
                  </div>
                  {viewedMember.id !== profile.id ? (
                    <button
                      className="primary"
                      type="button"
                      onClick={() => {
                        setProfileId("");
                        setCommunityFocus("chat");
                        setChatMode("dm");
                        setDmWith(viewedMember.id);
                      }}
                    >
                      Message {viewedMember.display_name}
                    </button>
                  ) : null}
                  <p className="hint">
                    {(group.watched ?? []).filter((row) => row.profile_id === viewedMember.id).length
                      ? `Seen: ${(group.watched ?? [])
                          .filter((row) => row.profile_id === viewedMember.id)
                          .map((row) => displayTitle(movies.find((movie) => movie.slug === row.movie_slug)?.title ?? row.movie_slug))
                          .join(", ")}`
                      : "No movies marked seen yet."}
                  </p>
                  {!featureAccess.attendance ? <p className="hint">{attendanceLockedHint()}</p> : null}
                  {plansFor(viewedMember.id).map((row) => (
                    <div className="plan-row" key={row.showing_id}>
                      <strong>{displayTitle(row.movie.title)}</strong>
                      <div className="muted">
                        {formatDay(row.showing.show_date)} · {row.showing.time_label} · {row.status === "going" ? "Going" : "Interested"}
                        {row.status === "going" && row.seat ? ` · seat ${row.seat}` : ""}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <>
                  <div className="member-grid">
                    {group.members.map((member) => (
                      <button
                        key={member.id}
                        className="member-card"
                        type="button"
                        onClick={() => {
                          setCommunityFocus("members");
                          setProfileId(member.id);
                        }}
                      >
                        <Avatar profile={member} size={42} />
                        <strong>{member.display_name}</strong>
                        {featureAccess.attendance ? (
                          plansFor(member.id)
                            .filter((row) => !today || row.showing.show_date >= today)
                            .slice(0, 3)
                            .map((row) => (
                              <span className="muted" key={row.showing_id}>
                                {displayTitle(row.movie.title)} · {formatDay(row.showing.show_date)} · {row.status === "going" ? "Going" : "Interested"}
                                {row.status === "going" && row.seat ? ` · ${row.seat}` : ""}
                              </span>
                            ))
                        ) : (
                          <span className="muted">{attendanceLockedHint()}</span>
                        )}
                        {featureAccess.attendance && plansFor(member.id).filter((row) => !today || row.showing.show_date >= today).length === 0 ? (
                          <span className="muted">No upcoming movies yet</span>
                        ) : null}
                      </button>
                    ))}
                  </div>
                  <div className="share-card picks-shelf">
                    <p className="eyebrow">Recommendations</p>
                    {!featureAccess.recommendations ? (
                      <p className="hint">Recommendations need the optional password on Profile.</p>
                    ) : (
                      <>
                        <div className="picks-row">
                          {(group.recommendations ?? []).length === 0 ? <p className="hint">The shelf is empty. Nominate a film.</p> : null}
                          {(group.recommendations ?? []).map((pick) => (
                            <div className="pick-card" key={pick.id}>
                              {pick.poster_url ? <img src={pick.poster_url} alt="" /> : null}
                              <strong>{displayTitle(pick.title)}</strong>
                              <span className="muted">{pick.display_name}</span>
                              {pick.note ? <span className="muted">{pick.note}</span> : null}
                              {pick.profile_id === profile.id ? (
                                <button className="ghost" type="button" onClick={() => void removeRecommendation(pick.id)}>
                                  Remove
                                </button>
                              ) : null}
                            </div>
                          ))}
                        </div>
                        <div className="filters two">
                          <select
                            value={pickSlug}
                            onChange={(e) => {
                              setPickSlug(e.target.value);
                              const movie = movies.find((item) => item.slug === e.target.value);
                              setPickTitle(movie ? displayTitle(movie.title) : "");
                            }}
                          >
                            <option value="">Nominate a film</option>
                            {movies.map((movie) => (
                              <option key={movie.slug} value={movie.slug}>
                                {displayTitle(movie.title)}
                              </option>
                            ))}
                          </select>
                          <input value={pickNote} onChange={(e) => setPickNote(e.target.value)} placeholder="Short note, optional" maxLength={160} />
                        </div>
                        {!pickSlug ? (
                          <input value={pickTitle} onChange={(e) => setPickTitle(e.target.value)} placeholder="Or type a film title" maxLength={120} />
                        ) : null}
                        <button className="primary" type="button" onClick={() => void addRecommendation().catch((err) => setError(err.message))}>
                          Add recommendation
                        </button>
                      </>
                    )}
                  </div>
                </>
              )}
            </div>
          ) : null}

          {tab === "plans" ? (
            <div className="dash-panel">
              {!profile || !group ? (
                <div className="share-card stack">
                  <h3>My Plans</h3>
                  <p className="hint">Join with a first name to see movies you marked going, interested, or seen.</p>
                  <button className="primary" type="button" onClick={() => setShowJoin(true)}>
                    Join with a first name
                  </button>
                </div>
              ) : !featureAccess.attendance && !featureAccess.seen ? (
                passwordCard
              ) : (
                <>
                  <h3>Going or interested</h3>
                  {myPlans.length === 0 ? <p className="hint">No showings marked yet. Open a movie and pick a showtime.</p> : null}
                  {myPlans.map((row) => (
                    <button
                      className="plan-row"
                      type="button"
                      key={row.showing_id}
                      onClick={() => {
                        setTab("movies");
                        setSelectedSlug(row.movie.slug);
                        setSelectedShowing(row.showing_id);
                      }}
                    >
                      <strong>{displayTitle(row.movie.title)}</strong>
                      <div className="muted">
                        {formatDay(row.showing.show_date)} · {row.showing.time_label} · Theater {row.showing.auditorium ?? "TBA"}
                        {row.showing.sold_out ? " · sold out" : ""} · {row.status === "going" ? "Going" : "Interested"}
                        {row.status === "going" && row.seat ? ` · seat ${row.seat}` : ""}
                      </div>
                      {featureAccess.attendance ? <AttendeeFaces rows={peopleFor(row.showing_id)} members={group.members} limit={4} /> : null}
                    </button>
                  ))}
                  <h3>Seen</h3>
                  {mySeen.length === 0 ? <p className="hint">No movies marked seen yet.</p> : null}
                  {mySeen.map((row) => (
                    <button
                      className="plan-row"
                      type="button"
                      key={row.movie_slug}
                      onClick={() => {
                        setTab("movies");
                        setSelectedSlug(row.movie_slug);
                        setSelectedShowing("");
                      }}
                    >
                      <strong>{displayTitle(movies.find((movie) => movie.slug === row.movie_slug)?.title ?? row.movie_slug)}</strong>
                    </button>
                  ))}
                </>
              )}
            </div>
          ) : null}

          {tab === "profile" ? (
            <div className="community dash-panel">
              {!profile ? (
                <div className="share-card stack">
                  <h3>Profile</h3>
                  <p className="hint">Add a first name to save a profile, connect Google Calendar, and share the invite link.</p>
                  <button className="primary" type="button" onClick={() => setShowJoin(true)}>
                    Join with a first name
                  </button>
                </div>
              ) : (
                <>
                  <div className="profile-card">
                    <div className="profile-hero">
                      <Avatar profile={profile} size={56} />
                      <div>
                        <h3>{profile.display_name}</h3>
                        {profile.favorite_genre ? <p className="hint">Favorite genre · {profile.favorite_genre}</p> : null}
                        {profile.bio ? <p className="hint">{profile.bio}</p> : null}
                      </div>
                    </div>
                    <button
                      className="ghost"
                      type="button"
                      onClick={() => {
                        setName(profile.first_name || profile.display_name);
                        setNickname(profile.nickname ?? "");
                        setEmoji(profile.avatar_emoji ?? "");
                        setColor(profile.avatar_color);
                        setBio(profile.bio ?? "");
                        setGenre(profile.favorite_genre ?? "");
                        setCinemaSavant(profile.cinema_savant == null ? "" : profile.cinema_savant ? "yes" : "no");
                        setEditing((value) => !value);
                      }}
                    >
                      {editing ? "Close editor" : "Edit profile"}
                    </button>
                    {editing ? (
                      <div className="stack edit-card">
                        <label className="label">
                          First name
                          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={40} />
                        </label>
                        <label className="label">
                          Nickname, optional
                          <input value={nickname} onChange={(e) => setNickname(e.target.value)} maxLength={40} />
                        </label>
                        <label className="label">
                          Short bio, optional
                          <input value={bio} onChange={(e) => setBio(e.target.value)} maxLength={160} />
                        </label>
                        <label className="label">
                          Favorite genre, optional
                          <select value={genre} onChange={(e) => setGenre(e.target.value)}>
                            <option value="">No favorite yet</option>
                            {GENRES.map((item) => (
                              <option key={item} value={item}>
                                {item}
                              </option>
                            ))}
                          </select>
                        </label>
                        <div className="label">Are you a Cinema Savant user? (required)</div>
                        <div className="swatches">
                          <button type="button" className={`swatch wide ${cinemaSavant === "yes" ? "on" : ""}`} onClick={() => setCinemaSavant("yes")}>
                            Yes
                          </button>
                          <button type="button" className={`swatch wide ${cinemaSavant === "no" ? "on" : ""}`} onClick={() => setCinemaSavant("no")}>
                            No
                          </button>
                        </div>
                        <button
                          className="primary"
                          type="button"
                          onClick={() =>
                            void createProfile()
                              .then(async () => {
                                setEditing(false);
                                if (group) await loadGroup();
                              })
                              .catch((err) => setError(err.message))
                          }
                        >
                          Save profile
                        </button>
                      </div>
                    ) : null}
                    <ConnectedAccounts onChange={setConnections} googleLocked={!featureAccess.googleCalendar} />
                    {ownerClaimConfigured && !isOwner ? (
                      <div className="stack">
                        <strong>Owner setup</strong>
                        <input value={ownerCode} onChange={(e) => setOwnerCode(e.target.value)} placeholder="Owner code" />
                        <button
                          className="primary"
                          type="button"
                          onClick={() =>
                            void api("/api/owner/claim", { method: "POST", body: JSON.stringify({ code: ownerCode }) })
                              .then(async () => {
                                setOwnerCode("");
                                const me = await api<{ isOwner?: boolean }>("/api/me");
                                setIsOwner(Boolean(me.isOwner));
                              })
                              .catch((err) => setError(err.message))
                          }
                        >
                          Become owner
                        </button>
                      </div>
                    ) : null}
                    {isOwner || profile.cinema_savant === false ? <TicketInbox isOwner={isOwner} /> : null}
                  </div>
                  <div className="share-card">
                    <p className="eyebrow">Invite</p>
                    <h3>Send friends this site link</h3>
                    <p className="hint">Everyone joins the same ROT Community group from the main site.</p>
                    <p className="share">{shareUrl}</p>
                    <button className="primary" type="button" onClick={() => void copyShare()}>
                      {copied ? "Site link copied" : "Copy site link"}
                    </button>
                  </div>
                  {passwordCard}
                </>
              )}
            </div>
          ) : null}
        </div>
      ) : null}

      {showJoin && !mustJoinShare ? <div className="dialog-backdrop">{joinForm}</div> : null}

      {calendarPrompt ? (
        <div className="dialog-backdrop" role="dialog" aria-labelledby="calendar-prompt-title">
          <div className="welcome stack">
            <h2 id="calendar-prompt-title">Add this movie to Google Calendar?</h2>
            <p className="hint">Add to Calendar opens Google Calendar.</p>
            <button
              className="primary"
              type="button"
              onClick={() => {
                const openCalendar = (href: string) => {
                  replaceView({ ...currentView(), dialog: "" });
                  window.open(href, "_blank", "noopener,noreferrer");
                };
                if (calendarLinks?.google) {
                  openCalendar(calendarLinks.google);
                  return;
                }
                if (!selectedShowing) return;
                void api<Record<string, string>>(`/api/calendar/${encodeURIComponent(selectedShowing)}`)
                  .then((links) => {
                    setCalendarLinks({ ...links, ics: apiUrl(links.ics) });
                    if (links.google) openCalendar(links.google);
                  })
                  .catch((err) => setError(err instanceof Error ? err.message : "Could not open Google Calendar"));
              }}
            >
              Add to Calendar
            </button>
            <button className="ghost" type="button" onClick={() => stepBack({ ...currentView(), dialog: "" })}>
              Not now
            </button>
          </div>
        </div>
      ) : null}

      {leavePrompt ? (
        <div className="dialog-backdrop" role="dialog" aria-labelledby="leave-prompt-title">
          <div className="welcome stack">
            <h2 id="leave-prompt-title">You're leaving ROT Community to go to {leavePrompt.name}</h2>
            <div className="action-row">
              <button
                className="primary"
                type="button"
                onClick={() => {
                  const next = leavePrompt;
                  replaceView({ ...currentView(), dialog: "" });
                  if (next.newTab) window.open(next.href, "_blank", "noopener,noreferrer");
                  else window.location.assign(next.href);
                }}
              >
                Continue
              </button>
              <button className="ghost" type="button" onClick={() => stepBack({ ...currentView(), dialog: "" })}>
                Stay here
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {ready && !mustJoinShare ? (
        <nav className="bottom-nav" aria-label="Main">
          {(
            [
              ["movies", "Movies"],
              ["community", "Community"],
              ["plans", "My Plans"],
              ["profile", "Profile"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              className={tab === id ? "on" : ""}
              aria-current={tab === id ? "page" : undefined}
              onClick={() => {
                setTab(id);
                setSelectedSlug("");
                setSelectedShowing("");
                setProfileId("");
                if (id === "community" && tab !== "community") setCommunityFocus("going");
              }}
            >
              {label}
            </button>
          ))}
        </nav>
      ) : null}

      <footer className="site-footer">
        <a href={appPath("/admin")}>Admin sign in</a>
        <a href={appPath("/co-admin")}>Co-admin sign in</a>
      </footer>
      <TheaterFx burst={burst} />
    </div>
  );
}

function youtubeEmbed(url: string | null | undefined): string | null {
  if (!url) return null;
  const match = url.match(/(?:v=|youtu\.be\/|embed\/)([\w-]{11})/);
  return match ? `https://www.youtube-nocookie.com/embed/${match[1]}?playsinline=1&rel=0` : null;
}

function MovieScores({ movie, compact = false, pending = false }: { movie: Movie; compact?: boolean; pending?: boolean }) {
  const lb = movie.lb_score == null ? (pending ? "Loading…" : "Unavailable") : `${movie.lb_score} / 5`;
  return (
    <p className={compact ? "score-row compact" : "score-row"}>
      {movie.lb_url || movie.letterboxd_url ? (
        <a href={movie.lb_url || movie.letterboxd_url || undefined} target="_blank" rel="noreferrer">
          Letterboxd {lb}
        </a>
      ) : (
        <span>Letterboxd {lb}</span>
      )}
    </p>
  );
}

function MessageBody({ body }: { body: string }) {
  return (
    <div>
      {splitMessageLinks(body).map((part, index) =>
        part.href ? (
          <a key={`${part.href}-${index}`} href={part.href} target="_blank" rel="noreferrer">
            {part.text}
          </a>
        ) : (
          <span key={index}>{part.text}</span>
        ),
      )}
    </div>
  );
}

function MovieTrailer({ movie }: { movie: Movie }) {
  const embed = youtubeEmbed(movie.trailer_url);
  if (embed) {
    return (
      <div className="trailer">
        <iframe
          src={embed}
          title={movie.trailer_title || `${displayTitle(movie.title)} trailer`}
          allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
        />
        {movie.trailer_url ? (
          <a href={movie.trailer_url} target="_blank" rel="noreferrer">
            Watch trailer on YouTube
          </a>
        ) : null}
      </div>
    );
  }
  const search = movie.trailer_search_url || `https://www.youtube.com/results?search_query=${encodeURIComponent(`${displayTitle(movie.title)} trailer`)}`;
  return (
    <p className="hint">
      <a href={search} target="_blank" rel="noreferrer">
        Search YouTube for a trailer
      </a>
    </p>
  );
}
