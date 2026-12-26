"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ConnectedAccounts } from "@/components/ConnectedAccounts";
import { api, apiUrl, appPath, assetUrl, siteUrl } from "@/lib/clientApi";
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

type Channel = "movies" | "plans" | "community" | "chat" | "dm";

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
  const [channel, setChannel] = useState<Channel>("movies");
  const [dmWith, setDmWith] = useState("");
  const [dateFilter, setDateFilter] = useState("all");
  const [movieFilter, setMovieFilter] = useState("all");
  const [theaterFilter, setTheaterFilter] = useState("all");
  const [selectedSlug, setSelectedSlug] = useState("");
  const [selectedShowing, setSelectedShowing] = useState("");
  const [openMonths, setOpenMonths] = useState<Record<string, boolean>>({});
  const [openWeeks, setOpenWeeks] = useState<Record<string, boolean>>({});
  const [month, setMonth] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [chatError, setChatError] = useState("");
  const [scoresPending, setScoresPending] = useState(false);
  const [draft, setDraft] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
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
          const missing = media.rt_score == null || media.lb_score == null;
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
    setMonth((current) => current || data.today.slice(0, 7));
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
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not load");
      } finally {
        setReady(true);
      }
    })();
  }, [loadCatalog, loadGroup, shareToken]);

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
    if (!group || (channel !== "chat" && channel !== "dm")) return;
    let stop = false;
    const pull = async () => {
      if (channel === "dm" && !dmWith) {
        setMessages([]);
        return;
      }
      const query = channel === "dm" ? `?with=${encodeURIComponent(dmWith)}` : "";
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
  }, [group, channel, dmWith]);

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
    if (!burst) return;
    const timer = window.setTimeout(() => setBurst(null), 860);
    return () => window.clearTimeout(timer);
  }, [burst]);

  function playFx(kind: FxBurst["kind"], movie: Movie | null = selectedMovie) {
    if (!movie || prefersReducedMotion()) return;
    setBurst({ id: Date.now(), kind, theme: movieTheme(movie) });
  }

  function peopleFor(showingId: string) {
    return (group?.attendance ?? []).filter((row) => row.showing_id === showingId);
  }

  function goingCount(showingId: string) {
    return peopleFor(showingId).filter((row) => row.status === "going").length;
  }

  function interestedCount(showingId: string) {
    return peopleFor(showingId).filter((row) => row.status === "interested").length;
  }

  function movieGoingCount(movie: Movie) {
    const ids = new Set(movie.showings.map((showing) => showing.id));
    return (group?.attendance ?? []).filter((row) => ids.has(row.showing_id) && row.status === "going").length;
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
    if (status === "going") playFx("going");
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
        body: JSON.stringify({ body: draft, recipientId: channel === "dm" ? dmWith : null }),
      });
      setDraft("");
      const query = channel === "dm" && dmWith ? `?with=${encodeURIComponent(dmWith)}` : "";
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

  function openChannel(next: Channel, memberId = "") {
    setChannel(next);
    if (memberId) setDmWith(memberId);
    setMenuOpen(false);
    setSelectedSlug("");
  }

  const monthPlans = (group?.attendance ?? [])
    .map((row) => {
      const movie = movies.find((item) => item.showings.some((showing) => showing.id === row.showing_id));
      const showing = movie?.showings.find((item) => item.id === row.showing_id);
      return showing && movie ? { ...row, movie, showing } : null;
    })
    .filter((row): row is NonNullable<typeof row> => Boolean(row && row.showing.show_date.startsWith(month)))
    .sort((a, b) => a.showing.start_local.localeCompare(b.showing.start_local));

  const viewedMember = group?.members.find((member) => member.id === profileId) ?? null;
  const mustJoinShare = Boolean(shareToken) && needsJoin && !group;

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

      {selectedMovie ? (
        <div className={`movie-sheet ${activeShowing ? "has-panel" : ""}`}>
          <div className="detail" style={panelPad ? { paddingBottom: panelPad } : undefined}>
            {selectedMovie.poster_url ? (
              <img src={selectedMovie.poster_url} alt="" />
            ) : (
              <div className="poster-fallback">{displayTitle(selectedMovie.title)}</div>
            )}
            <div className="detail-body">
              <button className="ghost sheet-close" onClick={() => setSelectedSlug("")}>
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
              <p className="hint">{visibleShowings.length} upcoming showtimes. Tap one to open tickets, calendar, and plans.</p>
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
                          onClick={() => setSelectedShowing(showing.id)}
                        >
                          <strong>{formatDay(showing.show_date)} · {showing.time_label}</strong>
                          <span>
                            Theater {showing.auditorium ?? "?"}
                            {showing.auditorium === "1" ? " · big theater" : ""}
                            {showing.sold_out ? " · sold out" : ""}
                            {group && featureAccess.attendance ? ` · ${goingCount(showing.id)} going` : ""}
                          </span>
                        </button>
                      ))}
                    </div>
                  </section>
                ))}
              </div>
              <button className="ghost" onClick={() => setSelectedSlug("")}>
                Back to movies
              </button>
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
                      <div>
                        <strong>{goingCount(activeShowing.id)} going</strong>
                        {interestedCount(activeShowing.id) ? ` · ${interestedCount(activeShowing.id)} interested` : ""}
                      </div>
                      {peopleFor(activeShowing.id).length === 0 ? "No one's grabbed this showing yet." : null}
                      {peopleFor(activeShowing.id).map((row) => (
                        <div key={row.profile_id}>
                          <strong>{row.display_name}</strong> · {row.status}
                        </div>
                      ))}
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
                        className="ticket-stub"
                        href={activeShowing.ticket_url}
                        target="_blank"
                        rel="noreferrer"
                        onClick={() => playFx("tickets", selectedMovie)}
                      >
                        🎟️ Get tickets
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
                    <label className="label">
                      Plan this showing
                      <select
                        defaultValue=""
                        onChange={(e) => {
                          const value = e.target.value;
                          e.target.value = "";
                          if (value === "going" || value === "interested") void setAttendance(activeShowing.id, value);
                          if (value === "join") void setAttendance(activeShowing.id, "going");
                          if (value === "remove") void setAttendance(activeShowing.id, "");
                          if (value === "google-direct") void addGoogleEvent();
                          if (value === "seen") void setSeen(selectedMovie.slug, !iSaw(selectedMovie.slug));
                        }}
                      >
                        <option value="">Going, interested, or seen</option>
                        {featureAccess.seen ? <option value="seen">{iSaw(selectedMovie.slug) ? "Remove seen mark" : "I've seen this"}</option> : null}
                        {featureAccess.attendance ? <option value="going">Going</option> : null}
                        {featureAccess.attendance ? <option value="interested">Interested</option> : null}
                        {featureAccess.attendance ? <option value="join">Join a friend's showing</option> : null}
                        {featureAccess.attendance ? <option value="remove">Remove going or interested</option> : null}
                        {featureAccess.googleCalendar && connections?.googleConnected && connections.calendarId ? (
                          <option value="google-direct">Add to my Google Calendar</option>
                        ) : null}
                      </select>
                    </label>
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
                  {group && movieGoingCount(movie) ? ` · ${movieGoingCount(movie)} going` : ""}
                  {group && seenBy(movie.slug).length ? " · Seen" : ""}
                </div>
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
                                      {group && movieGoingCount(movie) ? ` · ${movieGoingCount(movie)} going` : ""}
                                      {group && seenBy(movie.slug).length ? " · Seen" : ""}
                                    </div>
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
              setShowJoin(false);
            } catch (err) {
              setError(err instanceof Error ? err.message : "Could not join");
            }
          })()
        }
      >
        {shareToken ? "Join ROT Community" : "Let's go"}
      </button>
      {!shareToken ? (
        <button className="ghost" type="button" onClick={() => setShowJoin(false)}>
          Keep browsing
        </button>
      ) : null}
      <button className="ghost" type="button" onClick={() => setShowRestore((value) => !value)}>
        {showRestore ? "Hide restore" : "I already have a profile on another device"}
      </button>
      {showRestore ? (
        <>
          <input value={restore} onChange={(e) => setRestore(e.target.value)} placeholder="Restore code" />
          <button className="primary" onClick={() => void restoreProfile().catch((err) => setError(err.message))}>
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
    <div className="shell">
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

      {ready && !mustJoinShare && !group ? (
        <div className="browse-shell" id="main">
          <header className="home-banner">
            <div className="home-banner-photo">
              <img src={assetUrl("/rot-community-cover.jpg")} alt="ROT Community, red theater seats facing a glowing screen" />
            </div>
            <div className="home-banner-bar">
              <div className="home-banner-copy">
                <h2>What's playing</h2>
                <p>{APP_SUBTITLE}</p>
              </div>
              <button className="primary" type="button" onClick={() => setShowJoin(true)}>
                {profile ? `Hi, ${profile.display_name}` : "🎟️ Add your name"}
              </button>
            </div>
          </header>
          <nav className="browse-nav" aria-label="Main">
            <a href="#movies">🎬 Movies</a>
            <a href="#community">🍿 Community</a>
          </nav>
          {showJoin ? <div className="welcome-wrap">{joinForm}</div> : <div id="movies">{movieBrowser}</div>}
          <section className="share-card community-callout" id="community">
            <p className="eyebrow">Community</p>
            <h3>See who's going, then chat about the film</h3>
            <p className="hint">{APP_ABOUT}</p>
            <button className="primary" type="button" onClick={() => (profile ? void openCommunity().catch((err) => setError(err.message)) : setShowJoin(true))}>
              {profile ? "Open ROT Community" : "Join with a first name"}
            </button>
          </section>
          {!profile ? (
            <div className="join-strip">
              <p className="hint">Look around first. Add a first name when you want to join ROT Community.</p>
              <button className="ghost" type="button" onClick={() => setShowJoin(true)}>
                Join with a first name
              </button>
            </div>
          ) : (
            <div className="share-card" style={{ marginBottom: "1rem" }}>
              <p className="hint">Everyone shares one ROT Community group. Send friends this site link so they join the same group.</p>
              <button className="primary" type="button" onClick={() => void openCommunity().catch((err) => setError(err.message))}>
                Open ROT Community
              </button>
              <button className="ghost" type="button" onClick={() => void copyShare()}>
                {copied ? "Site link copied" : "Copy site link"}
              </button>
            </div>
          )}
          {error && !showJoin ? <p className="error">{error}</p> : null}
        </div>
      ) : null}

      {group && profile ? (
        <>
          <div className="app">
            <aside className={`sidebar ${menuOpen ? "open" : ""}`}>
              <div className="brand">
                <div className="brand-mark" aria-hidden="true">
                  🎞️
                </div>
                <div>
                  <h1>{APP_NAME}</h1>
                  <p>{APP_SUBTITLE}</p>
                </div>
              </div>
              <div className="section-label">Community</div>
              <button
                className={`channel ${channel === "movies" ? "active" : ""}`}
                aria-current={channel === "movies" ? "page" : undefined}
                onClick={() => openChannel("movies")}
              >
                🎬 Movies
              </button>
              <button
                className={`channel ${channel === "plans" ? "active" : ""}`}
                aria-current={channel === "plans" ? "page" : undefined}
                onClick={() => openChannel("plans")}
              >
                📅 This month
              </button>
              <button
                className={`channel ${channel === "community" ? "active" : ""}`}
                aria-current={channel === "community" ? "page" : undefined}
                onClick={() => openChannel("community")}
              >
                🍿 Community
              </button>
              <button
                className={`channel ${channel === "chat" ? "active" : ""}`}
                aria-current={channel === "chat" ? "page" : undefined}
                onClick={() => openChannel("chat")}
              >
                💬 Group chat
              </button>
              {isOwner || profile.cinema_savant === false ? (
                <button
                  className={`channel ${channel === "dm" && dmWith === "tickets" ? "active" : ""}`}
                  onClick={() => openChannel("dm", "tickets")}
                >
                  Ticket asks
                </button>
              ) : null}
              <div className="section-label">Direct messages</div>
              {group.members.filter((member) => member.id !== profile.id).length === 0 ? (
                <p className="hint sidebar-hint">Invite a friend to start a chat.</p>
              ) : null}
              {group.members
                .filter((member) => member.id !== profile.id)
                .map((member) => (
                  <button
                    key={member.id}
                    className={`dm-link ${channel === "dm" && dmWith === member.id ? "active" : ""}`}
                    onClick={() => openChannel("dm", member.id)}
                  >
                    <Avatar profile={member} />
                    {member.display_name}
                  </button>
                ))}
              <div className="profile-box">
                <div className="hint">
                  <Avatar profile={profile} />
                  {profile.display_name}
                </div>
              </div>
            </aside>

            <section className="main">
              <div className="topbar">
                <button className="menu-btn" onClick={() => setMenuOpen((value) => !value)}>
                  Menu
                </button>
                <h2>
                  {channel === "movies" && "What's playing"}
                  {channel === "plans" && "Who's going"}
                  {channel === "community" && "Community"}
                  {channel === "chat" && "Group chat"}
                  {channel === "dm" && (dmWith === "tickets" ? "Ticket asks" : group.members.find((member) => member.id === dmWith)?.display_name ?? "Messages")}
                </h2>
                <select
                  className="share-select"
                  defaultValue=""
                  onChange={(e) => {
                    const value = e.target.value;
                    e.target.value = "";
                    if (value === "copy") void copyShare();
                    if (value === "community") openChannel("community");
                  }}
                >
                  <option value="">Share</option>
                  <option value="copy">{copied ? "Link copied" : "Copy site link"}</option>
                  <option value="community">Open Community</option>
                </select>
              </div>

              <div className="content" id="main">
                {error ? (
                  <p className="error" role="alert">
                    {error}
                  </p>
                ) : null}
                {channel === "movies" ? (
                  <>
                    {group && !featureAccess.recommendations ? passwordCard : null}
                    {group && featureAccess.recommendations ? (
                      <div className="share-card picks-shelf">
                        <p className="eyebrow">Recommendations</p>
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
                          <input
                            value={pickNote}
                            onChange={(e) => setPickNote(e.target.value)}
                            placeholder="Short note, optional"
                            maxLength={160}
                          />
                        </div>
                        {!pickSlug ? (
                          <input
                            value={pickTitle}
                            onChange={(e) => setPickTitle(e.target.value)}
                            placeholder="Or type a film title"
                            maxLength={120}
                          />
                        ) : null}
                        <button className="primary" type="button" onClick={() => void addRecommendation().catch((err) => setError(err.message))}>
                          Add recommendation
                        </button>
                      </div>
                    ) : null}
                    {movieBrowser}
                  </>
                ) : null}

                {channel === "plans" ? (
                  !featureAccess.attendance ? (
                    passwordCard
                  ) : (
                  <>
                    <div className="filters two">
                      <select value={month} onChange={(e) => setMonth(e.target.value)}>
                        {months.map((item) => (
                          <option key={item} value={item}>
                            {formatMonth(item)}
                          </option>
                        ))}
                      </select>
                      <select value={movieFilter} onChange={(e) => setMovieFilter(e.target.value)}>
                        <option value="all">All movies</option>
                        {movies.map((movie) => (
                          <option key={movie.slug} value={movie.slug}>
                            {displayTitle(movie.title)}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="month-grid">
                      {monthDays(month || months[0] || "2026-12").map((day) => {
                        const count = monthPlans.filter(
                          (row) => row.showing.show_date === day && (movieFilter === "all" || row.movie.slug === movieFilter),
                        ).length;
                        return (
                          <button
                            key={day}
                            className={count ? "has" : ""}
                            onClick={() => {
                              setDateFilter(day);
                              openChannel("movies");
                            }}
                          >
                            {day.slice(8)}
                            <div className="muted">{count ? `${count}` : ""}</div>
                          </button>
                        );
                      })}
                    </div>
                    {monthPlans.filter((row) => movieFilter === "all" || row.movie.slug === movieFilter).length === 0 ? (
                      <p className="hint">No plans yet this month. Pick a showing and say you're in.</p>
                    ) : null}
                      {monthPlans
                        .filter((row) => movieFilter === "all" || row.movie.slug === movieFilter)
                        .map((row) => (
                          <div className="plan-row" key={`${row.showing_id}-${row.profile_id}`}>
                            <div className="plan-head">
                              {row.movie.poster_url ? <img src={row.movie.poster_url} alt="" className="thumb" /> : null}
                              <div>
                                <strong>{displayTitle(row.movie.title)}</strong>
                                <div className="muted">
                                  {formatDay(row.showing.show_date)} · {row.showing.time_label} · Theater {row.showing.auditorium ?? "TBA"}
                                  {row.showing.auditorium === "1" ? " · big theater" : ""}
                                </div>
                              </div>
                            </div>
                            <div className="people">
                              <strong>{row.display_name}</strong> · {row.status}
                            </div>
                          </div>
                        ))}
                    </>
                  )
                ) : null}

                {channel === "community" ? (
                  <div className="community">
                    <div className="share-card">
                      <p className="eyebrow">About</p>
                      <h3>{APP_NAME}</h3>
                      <p className="hint">{APP_ABOUT}</p>
                    </div>
                    {passwordCard}
                    <div className="share-card">
                      <p className="eyebrow">Share ROT Community</p>
                      <h3>Send friends this site link</h3>
                      <p className="hint">Everyone joins the same ROT Community group from the main site.</p>
                      <p className="share">{shareUrl}</p>
                      <select
                        defaultValue=""
                        onChange={(e) => {
                          if (e.target.value === "copy") void copyShare();
                          e.target.value = "";
                        }}
                      >
                        <option value="">Share options</option>
                        <option value="copy">{copied ? "Copied" : "Copy site link"}</option>
                      </select>
                    </div>

                    {viewedMember ? (
                      <div className="profile-card">
                        <button className="ghost" onClick={() => setProfileId("")}>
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
                            <p className="hint">{plansFor(viewedMember.id).length} marked showings</p>
                          </div>
                        </div>
                        {viewedMember.id === profile.id ? (
                          <button
                            className="ghost"
                            onClick={() => {
                              setName(profile.first_name || profile.display_name);
                              setNickname(profile.nickname ?? "");
                              setEmoji(profile.avatar_emoji ?? "");
                              setColor(profile.avatar_color);
                              setBio(profile.bio ?? "");
                              setGenre(profile.favorite_genre ?? "");
                              setCinemaSavant(profile.cinema_savant == null ? "" : profile.cinema_savant ? "yes" : "no");
                              setEditing(true);
                            }}
                          >
                            Edit profile
                          </button>
                        ) : (
                          <button className="primary" onClick={() => openChannel("dm", viewedMember.id)}>
                            Message {viewedMember.display_name}
                          </button>
                        )}
                        {editing && viewedMember.id === profile.id ? (
                          <div className="stack edit-card">
                            <label className="label">
                              First name
                              <input value={name} onChange={(e) => setName(e.target.value)} maxLength={40} />
                            </label>
                            <label className="label">
                              Nickname, optional
                              <input value={nickname} onChange={(e) => setNickname(e.target.value)} maxLength={40} />
                            </label>
                            {name.trim() ? <p className="hint">Shown as {formatMemberName(name, nickname)}</p> : null}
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
                            </div>
                            <div className="swatches">
                              <button type="button" className={`swatch ${emoji === "" ? "on" : ""}`} onClick={() => setEmoji("")}>
                                Aa
                              </button>
                              {AVATAR_EMOJI.map((item) => (
                                <button
                                  key={item}
                                  type="button"
                                  className={`swatch ${emoji === item ? "on" : ""}`}
                                  onClick={() => setEmoji(item)}
                                >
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
                            <button
                              className="primary"
                              onClick={() =>
                                void createProfile()
                                  .then(async () => {
                                    setEditing(false);
                                    await loadGroup();
                                  })
                                  .catch((err) => setError(err.message))
                              }
                            >
                              Save profile
                            </button>
                            <ConnectedAccounts onChange={setConnections} googleLocked={!featureAccess.googleCalendar} />
                          </div>
                        ) : null}
                        {viewedMember.id === profile.id && !editing ? <ConnectedAccounts onChange={setConnections} googleLocked={!featureAccess.googleCalendar} /> : null}
                        {viewedMember.id === profile.id && ownerClaimConfigured && !isOwner ? (
                          <div className="share-card stack">
                            <strong>Owner setup</strong>
                            <p className="hint">Enter the owner code to receive private ticket asks.</p>
                            <input value={ownerCode} onChange={(e) => setOwnerCode(e.target.value)} placeholder="Owner code" />
                            <button
                              className="primary"
                              type="button"
                              onClick={() =>
                                void api("/api/owner/claim", { method: "POST", body: JSON.stringify({ code: ownerCode }) })
                                  .then(async () => {
                                    setIsOwner(true);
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
                        {viewedMember.id === profile.id && isOwner ? <p className="hint">You receive private ticket asks in Messages.</p> : null}
                        <p className="hint">
                          {(group.watched ?? []).filter((row) => row.profile_id === viewedMember.id).length
                            ? `Seen: ${(group.watched ?? [])
                                .filter((row) => row.profile_id === viewedMember.id)
                                .map((row) => displayTitle(movies.find((movie) => movie.slug === row.movie_slug)?.title ?? row.movie_slug))
                                .join(", ")}`
                            : "No movies marked seen yet. Time to catch one."}
                        </p>
                        {plansFor(viewedMember.id).length === 0 ? <p className="hint">No showings marked yet.</p> : null}
                        {plansFor(viewedMember.id).map((row) => (
                          <div className="plan-row" key={row.showing_id}>
                            <div className="plan-head">
                              {row.movie.poster_url ? <img src={row.movie.poster_url} alt="" className="thumb" /> : null}
                              <div>
                                <strong>{displayTitle(row.movie.title)}</strong>
                                <div className="muted">
                                  {formatDay(row.showing.show_date)} · {row.showing.time_label} · {row.status}
                                </div>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="member-grid">
                        {group.members.map((member) => (
                          <button key={member.id} className="member-card" onClick={() => setProfileId(member.id)}>
                            <Avatar profile={member} size={42} />
                            <strong>{member.display_name}</strong>
                            <span className="muted">{member.favorite_genre || "Member"}</span>
                            <span className="muted">{plansFor(member.id).filter((row) => row.status === "going").length} going</span>
                            <span className="muted">
                              {(group.watched ?? []).filter((row) => row.profile_id === member.id).length} seen
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                ) : null}

                {channel === "dm" && dmWith === "tickets" ? <TicketInbox isOwner={isOwner} /> : null}

                {(channel === "chat" || channel === "dm") && dmWith !== "tickets" ? (
                  !featureAccess.messages ? (
                    passwordCard
                  ) : (
                  <>
                    {channel === "dm" && !dmWith ? (
                      <div className="member-grid">
                        {group.members
                          .filter((member) => member.id !== profile.id)
                          .map((member) => (
                            <button key={member.id} className="member-card" onClick={() => setDmWith(member.id)}>
                              <Avatar profile={member} size={42} />
                              <strong>{member.display_name}</strong>
                              <span className="muted">Open conversation</span>
                            </button>
                          ))}
                      </div>
                    ) : null}
                    {chatError ? <p className="error">{chatError}</p> : null}
                    <div className="messages">
                      {messages.map((message) => (
                        <div className="message" key={message.id}>
                          <div>
                            <Avatar profile={message} />
                            <strong>{message.display_name}</strong>
                          </div>
                          <div>{message.body}</div>
                        </div>
                      ))}
                    </div>
                    {channel === "chat" || dmWith ? (
                      <div className="composer">
                        <textarea value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Write a message" />
                        <button className="primary" onClick={() => void sendMessage()}>
                          Send
                        </button>
                      </div>
                    ) : null}
                  </>
                  )
                ) : null}
              </div>
            </section>

            <aside className="members">
              <div className="section-label">Members — {group.members.length}</div>
              {group.members.map((member) => (
                <button
                  className="member"
                  key={member.id}
                  onClick={() => {
                    setProfileId(member.id);
                    openChannel("community");
                  }}
                >
                  <Avatar profile={member} />
                  {member.display_name}
                </button>
              ))}
            </aside>
          </div>

          <nav className="bottom-nav" aria-label="Community sections">
            <button className={channel === "movies" ? "on" : ""} aria-current={channel === "movies" ? "page" : undefined} onClick={() => openChannel("movies")}>
              🎬 Movies
            </button>
            <button className={channel === "plans" ? "on" : ""} aria-current={channel === "plans" ? "page" : undefined} onClick={() => openChannel("plans")}>
              📅 Plans
            </button>
            <button className={channel === "community" ? "on" : ""} aria-current={channel === "community" ? "page" : undefined} onClick={() => openChannel("community")}>
              🍿 Community
            </button>
            <button className={channel === "chat" ? "on" : ""} aria-current={channel === "chat" ? "page" : undefined} onClick={() => openChannel("chat")}>
              💬 Chat
            </button>
            <button className={channel === "dm" ? "on" : ""} aria-current={channel === "dm" ? "page" : undefined} onClick={() => openChannel("dm")}>
              ✉️ Messages
            </button>
          </nav>
        </>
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
  const rt = movie.rt_score == null ? (pending ? "Loading…" : "Unavailable") : `${movie.rt_score}%`;
  const lb = movie.lb_score == null ? (pending ? "Loading…" : "Unavailable") : `${movie.lb_score} / 5`;
  return (
    <p className={compact ? "score-row compact" : "score-row"}>
      {movie.rt_url ? (
        <a href={movie.rt_url} target="_blank" rel="noreferrer">
          Rotten Tomatoes {rt}
        </a>
      ) : (
        <span>Rotten Tomatoes {rt}</span>
      )}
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
