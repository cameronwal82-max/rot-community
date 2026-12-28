"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ConnectedAccounts } from "@/components/ConnectedAccounts";
import { api, apiUrl, appPath, assetUrl, siteUrl } from "@/lib/clientApi";
import { defaultView, historyAction, readView, viewHref, type AppView, type ChatMode, type CommunityFocus, type Tab } from "@/lib/appView";
import { blockedRecommendation } from "@/lib/recommendRules";
import { destinationName, isExternalHref, splitMessageLinks } from "@/lib/externalLink";
import { prefersReducedMotion, TheaterFx, type FxBurst } from "@/components/TheaterFx";
import { AvatarPicker, compressPhoto } from "@/components/AvatarPicker";
import { EmblemPicker } from "@/components/EmblemPicker";
import { PlayerCard, cardClass } from "@/components/PlayerCard";
import { MovieEmblem } from "@/components/MovieEmblem";
import { AvatarFace } from "@/components/CharacterMark";
import { GamerTicket, actualName } from "@/components/GamerTicket";
import { RankEmblem } from "@/components/RankEmblem";
import { APP_NAME, AVATAR_COLORS, GENRES, NOTICE } from "@/lib/constants";
import { displayTitle, formatMemberName, unlockMovieName } from "@/lib/format";
import { movieTheme, themeEmoji } from "@/lib/movieTheme";
import { prestigeFor } from "@/lib/ranks";
import { nextCelebration } from "@/lib/celebration";
import { CelebrationFx, type Celebration } from "@/components/CelebrationFx";
import { SHOP_ITEMS } from "@/lib/shopCatalog";
import { compareCounterItems, planNeedsTicket } from "@/lib/counterFlow";
import { googleCalendarUrl } from "@/lib/calendar";
import { addMinutes, chicagoToday, chicagoYear, formatChicagoStamp, formatDay, formatMonth, formatWeek, weekStartSunday } from "@/lib/time";
import { designForCard, designKey, liveTagNeeded, MONTH_REWARDS, monthRewardLabel } from "@/lib/designCatalog";
import { progressHint, progressUnlocked } from "@/lib/progression";

type Profile = {
  id: string;
  display_name: string;
  first_name?: string | null;
  nickname?: string | null;
  tag_style?: string | null;
  avatar_emoji: string | null;
  avatar_color: string;
  avatar_photo?: string | null;
  bio: string | null;
  favorite_genre: string | null;
  letterboxd_username?: string | null;
  cinema_savant?: boolean | null;
  ticket_guest?: boolean | null;
  couples_pass?: boolean | null;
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
  has_ticket?: boolean | null;
};

type MovieInterest = {
  movie_slug: string;
  profile_id: string;
  display_name: string;
};

type CounterItem = {
  key: string;
  group: "going" | "interested";
  movie: Movie;
  showing: Showing | null;
  seat: string | null;
  hasTicket: boolean;
};

type Watched = {
  movie_slug: string;
  profile_id: string;
  display_name: string;
  seen_year?: number | null;
  title?: string | null;
};

type ActivityStats = {
  seen: number;
  reviews: number;
  awards: number;
  recommends: number;
  together: number;
  points: number;
};

type ShopLook = {
  frame: string;
  background: string;
  title: string;
  badge: string;
  emblem?: string;
  card?: string;
  customLabel: string;
  customColor: string;
  customIcon: string;
  customKind: string;
};

type ShopState = {
  points: number;
  credits: number;
  movies: string[];
  owned: string[];
  equipped: Record<string, string>;
  custom: { kind: string; label: string; color: string; icon: string } | null;
  items?: { id: string; slot: string; name: string; cost: number; seen?: number; movie?: string }[];
  progress?: { id: string; slot: "title" | "emblem" | "card"; name: string; seen?: number; movie?: string; prestige?: number; month?: string; need?: number }[];
  prestige?: number;
  months?: Record<string, number>;
};

type MovieUnlock = {
  slug: string;
  title: string;
  avatarName: string;
  tag: string;
  motif: string;
  cardName: string;
};

type Review = {
  profile_id: string;
  display_name: string;
  stars: number;
  body: string;
};

type Recommendation = {
  id: string;
  profile_id: string;
  display_name: string;
  movie_slug: string | null;
  title: string;
  note: string | null;
  poster_url: string | null;
  vote_count?: number;
  voted?: boolean;
};

type MonthlyAward = {
  month: string;
  title: string;
  recommender_id?: string | null;
  recommender_name: string;
  vote_count: number;
  movie_slug: string | null;
};

type GroupState = {
  group: { id: string; name: string; shareToken: string; isDefault?: boolean };
  awards?: MonthlyAward[];
  awardMonth?: string;
  looks?: Record<string, ShopLook>;
  shop?: ShopState | null;
  stats?: Record<string, ActivityStats>;
  me: Profile;
  members: Profile[];
  attendance: Attendance[];
  movieInterests?: MovieInterest[];
  watched: Watched[];
  recommendations: Recommendation[];
  together?: { showingId: string; movieSlug: string; title: string | null; companions: { id: string; name: string }[]; confirmed: string[] }[];
  reward?: { credited: boolean; needsException: boolean; pending: boolean; reason: string };
  featureAccess?: FeatureAccess;
};

type Message = {
  id: string;
  sender_id: string;
  recipient_id: string | null;
  body: string;
  created_at: string;
  display_name: string;
  first_name?: string | null;
  nickname?: string | null;
  tag_style?: string | null;
  avatar_emoji: string | null;
  avatar_color: string;
  avatar_photo?: string | null;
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
  frame,
  rankEmblem,
}: {
  profile: Pick<Profile, "display_name" | "first_name" | "avatar_emoji" | "avatar_color" | "avatar_photo">;
  size?: number;
  frame?: string;
  rankEmblem?: string;
}) {
  return (
    <span className="avatar-wrap" style={{ width: size, height: size }}>
      <span className={`avatar ${frame ? `frame-${frame}` : ""}`} style={{ background: profile.avatar_color, width: size, height: size }}>
        {profile.avatar_photo ? <img src={profile.avatar_photo} alt="" /> : <AvatarFace emoji={profile.avatar_emoji} name={profile.first_name || profile.display_name} size={size} />}
      </span>
      {rankEmblem ? (
        <span className="rank-badge">
          <RankEmblem emblem={rankEmblem} size={Math.max(18, Math.round(size * 0.52))} />
        </span>
      ) : null}
    </span>
  );
}

function RankCard({
  member,
  stats,
  look,
}: {
  member: Profile;
  stats?: ActivityStats;
  look?: ShopLook;
}) {
  return (
    <div className={`player-shell ${look?.background ? `bg-${look.background}` : ""}`}>
      <PlayerCard
        emblem={look?.emblem || "ticket"}
        nickname={member.nickname}
        firstName={member.first_name || member.display_name}
        card={look?.card || "ticket"}
        seen={stats?.seen ?? 0}
      />
      <p className="hint">
        {stats?.seen ?? 0} seen · {stats?.reviews ?? 0} reviews · {stats?.together ?? 0} with others · {stats?.points ?? 0} points
      </p>
    </div>
  );
}

function faceFor(members: Profile[], profileId: string, displayName: string) {
  const member = members.find((item) => item.id === profileId);
  return {
    display_name: displayName,
    first_name: member?.first_name ?? displayName,
    nickname: member?.nickname ?? null,
    tag_style: member?.tag_style ?? "ticket",
    avatar_emoji: member?.avatar_emoji ?? null,
    avatar_color: member?.avatar_color ?? AVATAR_COLORS[0],
    avatar_photo: member?.avatar_photo ?? null,
  };
}

function MemberFace({
  member,
  size = 28,
  frame,
  background,
  rankEmblem,
  rankLabel,
  emblem,
  card,
  compact = false,
}: {
  member: Pick<Profile, "display_name" | "first_name" | "nickname" | "tag_style" | "avatar_emoji" | "avatar_color" | "avatar_photo">;
  size?: number;
  frame?: string;
  background?: string;
  rankEmblem?: string;
  rankLabel?: string;
  emblem?: string;
  card?: string;
  compact?: boolean;
}) {
  const design = designForCard(card);
  if (design) {
    const showEmblem = Boolean(emblem && designKey(emblem) !== design.id);
    return (
      <span className={`member-id illustrated ${compact ? "compact" : ""}`}>
        <img className={`calling-card-image ${compact ? "compact" : ""}`} src={assetUrl(design.cardSrc)} alt="" />
        {showEmblem ? <MovieEmblem emblem={emblem || "ticket"} size={compact ? 36 : 48} /> : null}
        <span className="member-real-name">{actualName(member)}</span>
        {rankLabel ? <span className="rank-chip">{rankLabel}</span> : null}
        {liveTagNeeded(member.nickname, card) ? <GamerTicket tag={member.nickname} compact={compact} /> : null}
      </span>
    );
  }
  return (
    <span className={`member-id ${compact ? "compact" : ""}`}>
      <Avatar profile={member} size={size} frame={frame} rankEmblem={rankEmblem} />
      {emblem ? <MovieEmblem emblem={emblem} size={compact ? 32 : 40} /> : null}
      <span className="member-real-name">{actualName(member)}</span>
      {rankLabel ? <span className="rank-chip">{rankLabel}</span> : null}
      <GamerTicket tag={member.nickname} compact={compact} />
    </span>
  );
}

function Fold({ title, children, open = false }: { title: string; children: React.ReactNode; open?: boolean }) {
  return (
    <details className="fold" open={open}>
      <summary>{title}</summary>
      <div className="fold-body">{children}</div>
    </details>
  );
}

type QuotePlay = {
  date: string;
  quote: string;
  choices: { id: string; label: string }[];
  points: number;
  maxGuesses: number;
  guesses: number;
  solved: boolean;
  revealed: boolean;
  awarded: boolean;
  locked: boolean;
  signedIn?: boolean;
  canEarn?: boolean;
  character?: string;
  movie?: string;
  year?: number;
  correct?: boolean;
  pointsAwarded?: number;
};

function QuoteCard({
  quote,
  choice,
  note,
  busy,
  onChoice,
  onGuess,
  onSignIn,
}: {
  quote: QuotePlay | null;
  choice: string;
  note: string;
  busy: boolean;
  onChoice: (id: string) => void;
  onGuess: () => void;
  onSignIn: () => void;
}) {
  if (!quote) return null;
  const done = quote.locked || quote.solved || quote.revealed;
  return (
    <section className="quote-card" aria-label="Movie quote of the day">
      <p className="eyebrow">Quote of the day</p>
      <blockquote>{quote.quote}</blockquote>
      {done ? (
        <p className="quote-reveal">
          {quote.character ? `${quote.character} · ` : ""}
          {quote.movie} ({quote.year})
          {quote.solved ? ` · +${quote.points} pts` : ""}
        </p>
      ) : (
        <>
          <p className="hint">Which movie is this from? {quote.points} points if you get it.</p>
          <div className="quote-choices">
            {quote.choices.map((item) => (
              <button
                key={item.id}
                className={choice === item.id ? "primary" : "ghost"}
                type="button"
                onClick={() => onChoice(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>
          {quote.canEarn ? (
            <button className="primary" type="button" disabled={!choice || busy} onClick={onGuess}>
              Guess
            </button>
          ) : (
            <button className="ghost" type="button" onClick={onSignIn}>
              Sign in to earn today's points
            </button>
          )}
        </>
      )}
      {note ? <p className="hint" role="status">{note}</p> : null}
    </section>
  );
}

function UnreadBadge({ count }: { count: number }) {
  if (!count) return null;
  return (
    <span className="unread-badge" aria-label={`${count} unread`}>
      {count > 9 ? "9+" : count}
    </span>
  );
}

function attendeeStatus(row: Attendance) {
  if (row.status === "going" && row.seat) return `Seat ${row.seat}`;
  if (row.status === "going" && row.has_ticket) return "Ticket";
  return row.status === "going" ? "Going" : "Interested";
}

function AttendeeFaces({
  rows,
  members,
  stats,
  looks,
  limit = 4,
  onOpen,
}: {
  rows: Attendance[];
  members: Profile[];
  stats?: Record<string, ActivityStats>;
  looks?: Record<string, ShopLook>;
  limit?: number;
  onOpen?: (profileId: string) => void;
}) {
  if (rows.length === 0) return null;
  const ordered = [...rows].sort((a, b) => Number(a.status !== "going") - Number(b.status !== "going"));
  const shown = ordered.slice(0, limit);
  const extra = ordered.length - shown.length;
  return (
    <div className="attendee-faces">
      {shown.map((row) => {
        const face = faceFor(members, row.profile_id, row.display_name);
        const rank = prestigeFor(stats?.[row.profile_id]?.seen ?? 0);
        const body = (
          <>
            <span className="attendee-who">
              {designForCard(looks?.[row.profile_id]?.card) ? (
                <img className="calling-card-image compact" src={assetUrl(designForCard(looks?.[row.profile_id]?.card)!.cardSrc)} alt="" />
              ) : (
                <>
                  <Avatar profile={face} size={36} rankEmblem={rank.emblem} />
                  <MovieEmblem emblem={looks?.[row.profile_id]?.emblem || "ticket"} size={32} />
                </>
              )}
              <span className="member-real-name">{actualName(face)}</span>
              <span className="rank-chip">{rank.label}</span>
              {liveTagNeeded(face.nickname, looks?.[row.profile_id]?.card) ? <GamerTicket tag={face.nickname} compact /> : designForCard(looks?.[row.profile_id]?.card) ? null : <GamerTicket tag={face.nickname} compact />}
            </span>
            <span className="attendee-status">{attendeeStatus(row)}</span>
          </>
        );
        return onOpen ? (
          <button
            className={`attendee-face ${row.status}`}
            type="button"
            key={`${row.profile_id}-${row.showing_id}-${row.status}`}
            onClick={(event) => {
              event.stopPropagation();
              onOpen(row.profile_id);
            }}
          >
            {body}
          </button>
        ) : (
          <span className={`attendee-face ${row.status}`} key={`${row.profile_id}-${row.showing_id}-${row.status}`}>
            {body}
          </span>
        );
      })}
      {extra > 0 ? <span className="attendee-more">+{extra}</span> : null}
    </div>
  );
}

export function CommunityApp({ shareToken }: { shareToken?: string }) {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [name, setName] = useState("");
  const [nickname, setNickname] = useState("");
  const [tagStyle, setTagStyle] = useState("ticket");
  const [password, setPassword] = useState("");
  const [signFirst, setSignFirst] = useState("");
  const [signNick, setSignNick] = useState("");
  const [signPassword, setSignPassword] = useState("");
  const [joinPassword, setJoinPassword] = useState("");
  const [quote, setQuote] = useState<QuotePlay | null>(null);
  const [quoteChoice, setQuoteChoice] = useState("");
  const [quoteNote, setQuoteNote] = useState("");
  const [quoteBusy, setQuoteBusy] = useState(false);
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
  const [showWelcome, setShowWelcome] = useState(false);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState("");
  const [seenYear, setSeenYear] = useState(chicagoYear());
  const [seenPick, setSeenPick] = useState("");
  const [factOpen, setFactOpen] = useState(false);
  const [factMovie, setFactMovie] = useState("");
  const [factChallenge, setFactChallenge] = useState<{ challengeId: string; prompt: string; choices: { id: string; label: string }[]; hint?: string } | null>(null);
  const [factHint, setFactHint] = useState("");
  const [factChoice, setFactChoice] = useState("");
  const [factPassed, setFactPassed] = useState("");
  const [factNote, setFactNote] = useState("");
  const [factBusy, setFactBusy] = useState(false);
  const [extraMovie, setExtraMovie] = useState("");
  const [couplesPass, setCouplesPass] = useState(false);
  const [togetherPick, setTogetherPick] = useState<string[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [reviewStars, setReviewStars] = useState(5);
  const [reviewBody, setReviewBody] = useState("");
  const [rankMode, setRankMode] = useState<"seen" | "awards">("seen");
  const [rankYear, setRankYear] = useState("all");
  const [seenYearOpen, setSeenYearOpen] = useState("");
  const [customLabel, setCustomLabel] = useState("");
  const [customKind, setCustomKind] = useState<"badge" | "title">("badge");
  const [customColor, setCustomColor] = useState(AVATAR_COLORS[0]);
  const [customIcon, setCustomIcon] = useState("ticket");
  const [restore, setRestore] = useState("");
  const [showRestore, setShowRestore] = useState(false);
  const [restoreOut, setRestoreOut] = useState("");
  const [movies, setMovies] = useState<Movie[]>([]);
  const [movieUnlocks, setMovieUnlocks] = useState<MovieUnlock[]>([]);
  const [today, setToday] = useState(() => chicagoToday());
  const [celebration, setCelebration] = useState<Celebration | null>(null);
  const lastCelebration = useRef<string | null>(null);
  const [group, setGroup] = useState<GroupState | null>(null);
  const [needsJoin, setNeedsJoin] = useState(Boolean(shareToken));
  const [inviteName, setInviteName] = useState("ROT Community");
  const [communityToken, setCommunityToken] = useState(shareToken ?? "");
  const [tab, setTab] = useState<Tab>("movies");
  const [chatMode, setChatMode] = useState<ChatMode>("group");
  const [dmWith, setDmWith] = useState("");
  const [chatThread, setChatThread] = useState(false);
  const [communityFocus, setCommunityFocus] = useState<CommunityFocus>("chat");
  const [goingMonth, setGoingMonth] = useState("");
  const [seatDraft, setSeatDraft] = useState("");
  const seatShowing = useRef("");
  const [leavePrompt, setLeavePrompt] = useState<{ href: string; name: string; newTab: boolean } | null>(null);
  const [calendarPrompt, setCalendarPrompt] = useState(false);
  const [ticketPrompt, setTicketPrompt] = useState("");
  const [ticketDraft, setTicketDraft] = useState(false);
  const [boxOpen, setBoxOpen] = useState(false);
  const [boxIndex, setBoxIndex] = useState(0);
  const [boxDone, setBoxDone] = useState(false);
  const [boxBridge, setBoxBridge] = useState(false);
  const [boxPick, setBoxPick] = useState("");
  const [boxQueue, setBoxQueue] = useState<CounterItem[]>([]);
  const [boxResults, setBoxResults] = useState<{ showingId: string; title: string; when: string; seat: string; skipped: boolean; group: "going" | "interested" }[]>([]);
  const historyReady = useRef(false);
  const applyingHistory = useRef(false);
  const [dateFilter, setDateFilter] = useState("all");
  const [movieFilter, setMovieFilter] = useState("all");
  const [theaterFilter, setTheaterFilter] = useState("all");
  const [selectedSlug, setSelectedSlug] = useState("");
  const [selectedShowing, setSelectedShowing] = useState("");
  const [browseMonth, setBrowseMonth] = useState("");
  const [browseWeek, setBrowseWeek] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [unread, setUnread] = useState<{ total: number; group: number; dms: Record<string, number> }>({ total: 0, group: 0, dms: {} });
  const [chatError, setChatError] = useState("");
  const [scoresPending, setScoresPending] = useState(false);
  const [draft, setDraft] = useState("");
  const [profileId, setProfileId] = useState("");
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [calendarLinks, setCalendarLinks] = useState<Record<string, string> | null>(null);
  const [connections, setConnections] = useState<Connections | null>(null);
  const [ready, setReady] = useState(false);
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
    const data = await api<{ movies: Movie[]; today: string; movieUnlocks?: MovieUnlock[] }>("/api/catalog");
    if (data.movieUnlocks) setMovieUnlocks(data.movieUnlocks);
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
    if (!factOpen || !group || !factMovie || factChallenge) return;
    void api<{ challengeId: string; prompt: string; choices: { id: string; label: string }[]; hint?: string }>(
      `/api/groups/${group.group.shareToken}/watched/fact`,
      { method: "POST", body: JSON.stringify({ movieSlug: factMovie }) },
    )
      .then((data) => {
        setFactChallenge(data);
        setFactHint(data.hint || "");
      })
      .catch((err) => setFactNote(err instanceof Error ? err.message : "Could not load the question"));
  }, [factOpen, factMovie, factChallenge, group]);

  useEffect(() => {
    if (!editing || !profile) return;
    setName(profile.first_name || profile.display_name);
    setNickname(profile.nickname ?? "");
    setTagStyle(profile.tag_style || "ticket");
    setEmoji(profile.avatar_emoji ?? "");
    setColor(profile.avatar_color);
    setBio(profile.bio ?? "");
    setGenre(profile.favorite_genre ?? "");
    setCinemaSavant(profile.cinema_savant == null ? "" : profile.cinema_savant ? "yes" : "no");
  }, [editing, profile?.id]);

  useEffect(() => {
    if (!ready || profile || shareToken) return;
    let dismissed = "";
    try { dismissed = sessionStorage.getItem("rot_launch_dismissed") ?? ""; } catch { dismissed = ""; }
    const params = new URLSearchParams(window.location.search);
    if (dismissed || params.get("dialog") === "join") return;
    setShowWelcome(true);
  }, [ready, profile, shareToken]);

  useEffect(() => {
    if (!ready) return;
    void api<QuotePlay>("/api/quote")
      .then((data) => {
        setQuote(data);
        setQuoteNote("");
      })
      .catch(() => setQuote(null));
  }, [ready, profile?.id, profile?.has_password]);

  useEffect(() => {
    if (!group || !selectedSlug || !featureAccess.seen) {
      setReviews([]);
      return;
    }
    void api<{ reviews: Review[] }>(`/api/groups/${group.group.shareToken}/reviews?movie=${encodeURIComponent(selectedSlug)}`)
      .then((data) => setReviews(data.reviews))
      .catch(() => setReviews([]));
  }, [group, selectedSlug, featureAccess.seen]);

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
    if (!group || tab !== "community" || communityFocus !== "chat" || !chatThread) return;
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
  }, [group, tab, chatMode, dmWith, communityFocus, chatThread]);

  useEffect(() => {
    if (!group || !featureAccess.messages) {
      setUnread({ total: 0, group: 0, dms: {} });
      return;
    }
    let stop = false;
    const pull = async () => {
      const data = await api<{ total: number; group: number; dms: Record<string, number> }>(
        `/api/groups/${group.group.shareToken}/messages?unread=1`,
      );
      if (!stop) setUnread({ total: data.total, group: data.group, dms: data.dms ?? {} });
    };
    void pull().catch(() => undefined);
    const timer = setInterval(() => {
      void pull().catch(() => undefined);
    }, 4000);
    return () => {
      stop = true;
      clearInterval(timer);
    };
  }, [group, featureAccess.messages]);

  useEffect(() => {
    if (!group || !featureAccess.messages || tab !== "community" || communityFocus !== "chat" || profileId || !chatThread) return;
    if (chatMode === "dm" && !dmWith) return;
    const conversation = chatMode === "dm" ? dmWith : "group";
    let stop = false;
    void api<{ total: number; group: number; dms: Record<string, number> }>(`/api/groups/${group.group.shareToken}/messages`, {
      method: "POST",
      body: JSON.stringify({ read: conversation }),
    })
      .then((data) => {
        if (!stop) setUnread({ total: data.total, group: data.group, dms: data.dms ?? {} });
      })
      .catch(() => undefined);
    return () => {
      stop = true;
    };
  }, [group, featureAccess.messages, tab, communityFocus, chatMode, dmWith, chatThread, profileId, messages.length]);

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

  const linkedShowing = selectedShowing
    ? movies.flatMap((movie) => movie.showings).find((showing) => showing.id === selectedShowing) ?? null
    : null;
  const sheetMonth = linkedShowing?.show_date.slice(0, 7) || browseMonth;
  const visibleShowings = (selectedMovie ? selectedMovie.showings : [])
    .filter((showing) => !sheetMonth || showing.show_date.slice(0, 7) === sheetMonth)
    .sort((a, b) => {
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
  }, [selectedMovie, selectedSlug, sheetMonth, movies]);
  const monthChoices = useMemo(() => {
    const keys = new Set(grouped.map((item) => item.monthKey));
    if (today) keys.add(today.slice(0, 7));
    if (browseMonth) keys.add(browseMonth);
    return [...keys].sort();
  }, [grouped, today, browseMonth]);
  const weekChoices = grouped.find((item) => item.monthKey === browseMonth)?.weeks ?? [];
  const weekMovies = weekChoices.find((item) => item.weekKey === browseWeek)?.movies ?? [];
  useEffect(() => {
    if (!ready || !today || tab !== "movies") return;
    if (linkedShowing) {
      const month = linkedShowing.show_date.slice(0, 7);
      const week = weekStartSunday(linkedShowing.show_date);
      if (month === browseMonth && week === browseWeek) return;
      setBrowseMonth(month);
      setBrowseWeek(week);
      return;
    }
    if (selectedSlug) {
      const movie = movies.find((item) => item.slug === selectedSlug);
      if (movie && browseMonth && !movie.showings.some((showing) => showing.show_date.startsWith(browseMonth))) {
        const next = movie.showings.find((showing) => showing.show_date >= today) ?? movie.showings[0];
        if (next) {
          setBrowseMonth(next.show_date.slice(0, 7));
          setBrowseWeek(weekStartSunday(next.show_date));
          return;
        }
      }
    }
    const month = browseMonth || today.slice(0, 7);
    const weeks = grouped.find((item) => item.monthKey === month)?.weeks ?? [];
    const currentWeek = weekStartSunday(today);
    const week =
      browseWeek && (weeks.length === 0 || weeks.some((item) => item.weekKey === browseWeek))
        ? browseWeek
        : weeks.some((item) => item.weekKey === currentWeek)
          ? currentWeek
          : weeks[0]?.weekKey || currentWeek;
    if (month === browseMonth && week === browseWeek) return;
    setBrowseMonth(month);
    setBrowseWeek(week);
  }, [ready, today, tab, browseMonth, browseWeek, grouped, linkedShowing, selectedSlug, movies]);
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
    if (!activeShowing || !profile) return;
    const mine = (group?.attendance ?? []).find(
      (row) => row.showing_id === activeShowing.id && row.profile_id === profile.id,
    );
    if (!mine || (mine.status !== "going" && mine.status !== "interested")) return;
    const sheet = document.querySelector(".movie-sheet");
    const panel = panelRef.current;
    if (!(sheet instanceof HTMLElement) || !panel) return;

    let startY = 0;
    let startX = 0;
    let armed = false;
    const typingInPanel = () => {
      const active = document.activeElement;
      return active instanceof HTMLElement && panel.contains(active) && (active.tagName === "INPUT" || active.tagName === "TEXTAREA");
    };
    const onStart = (event: TouchEvent) => {
      if (!window.matchMedia("(max-width: 980px)").matches || typingInPanel()) return;
      const target = event.target;
      if (target instanceof Node && panel.contains(target)) return;
      const touch = event.touches[0];
      if (!touch) return;
      startY = touch.clientY;
      startX = touch.clientX;
      armed = true;
    };
    const onMove = (event: TouchEvent) => {
      if (!armed || typingInPanel()) return;
      const touch = event.touches[0];
      if (!touch) return;
      const up = startY - touch.clientY;
      const sideways = Math.abs(touch.clientX - startX);
      if (up > 40 && up > sideways) {
        armed = false;
        dismissShowtimePanel();
      }
    };
    const onEnd = () => {
      armed = false;
    };
    sheet.addEventListener("touchstart", onStart, { passive: true });
    sheet.addEventListener("touchmove", onMove, { passive: true });
    sheet.addEventListener("touchend", onEnd);
    sheet.addEventListener("touchcancel", onEnd);
    return () => {
      sheet.removeEventListener("touchstart", onStart);
      sheet.removeEventListener("touchmove", onMove);
      sheet.removeEventListener("touchend", onEnd);
      sheet.removeEventListener("touchcancel", onEnd);
    };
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
  const lastHistoryView = useRef<AppView | null>(null);

  useEffect(() => {
    const restored = readView(window.location.search);
    const initial = restored.dialog === "leave" ? { ...restored, dialog: "" as const } : restored;
    applyingHistory.current = true;
    applyView(initial);
    const href = viewHref(initial, window.location.pathname, window.location.search, window.location.hash);
    window.history.replaceState({ rot: true, index: 0, leave: null }, "", href);
    historyIndex.current = 0;
    lastHistoryView.current = initial;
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
      lastHistoryView.current = view;
      if (view.dialog === "leave" && state?.leave) setLeavePrompt(state.leave);
      else setLeavePrompt(null);
      if (view.dialog !== "calendar") setCalendarPrompt(false);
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
      setCalendarPrompt(false);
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
    // Compare the URL the view writes. Fields the query string drops, such as
    // community focus while browsing movies, must not push a duplicate entry.
    if (href === now) {
      lastHistoryView.current = view;
      return;
    }
    const previous = lastHistoryView.current;
    if (historyAction(previous, view) === "replace") {
      window.history.replaceState({ rot: true, index: historyIndex.current, leave: leavePrompt }, "", href);
    } else {
      historyIndex.current += 1;
      window.history.pushState({ rot: true, index: historyIndex.current, leave: leavePrompt }, "", href);
    }
    lastHistoryView.current = view;
  }, [tab, selectedSlug, selectedShowing, profileId, chatMode, dmWith, chatThread, communityFocus, showJoin, showWelcome, calendarPrompt, leavePrompt, editing, boxOpen, factOpen, browseMonth, browseWeek]);

  function dismissShowtimePanel() {
    replaceView({ ...currentView(), showing: "", dialog: "" });
  }

  function replaceView(next: AppView) {
    applyingHistory.current = true;
    applyView(next);
    const href = viewHref(next, window.location.pathname, window.location.search, window.location.hash);
    window.history.replaceState({ rot: true, index: historyIndex.current, leave: null }, "", href);
    lastHistoryView.current = next;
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

  function backFromMovie() {
    closeOverlays();
    const grid: AppView = {
      ...currentView(),
      tab: "movies",
      movie: "",
      showing: "",
      member: "",
      dialog: "",
      month: browseMonth,
      week: browseWeek,
    };
    if (historyIndex.current > 0 && window.history.state?.rot) {
      window.history.back();
      return;
    }
    replaceView(grid);
  }

  function closeOverlays() {
    setCalendarPrompt(false);
    setLeavePrompt(null);
    setTicketPrompt("");
    setShowJoin(false);
    setBoxOpen(false);
    setEditing(false);
    setShowWelcome(false);
    setFactOpen(false);
  }

  function openMember(id: string) {
    if (!group?.members.some((member) => member.id === id)) return;
    closeOverlays();
    setSelectedSlug("");
    setSelectedShowing("");
    setTab("community");
    setCommunityFocus("members");
    setProfileId(id);
    window.scrollTo(0, 0);
  }

  function openTab(id: Tab) {
    closeOverlays();
    setTab(id);
    setSelectedSlug("");
    setSelectedShowing("");
    setProfileId("");
    if (id === "community" && tab !== "community") {
      setCommunityFocus("chat");
      setChatThread(false);
      setChatMode("group");
      setDmWith("");
    }
    window.scrollTo(0, 0);
  }

  function focusShowingMonth(showDate: string) {
    setBrowseMonth(showDate.slice(0, 7));
    setBrowseWeek(weekStartSunday(showDate));
  }

  function goLogoHome() {
    const month = today ? today.slice(0, 7) : browseMonth;
    const weeks = grouped.find((item) => item.monthKey === month)?.weeks ?? [];
    const currentWeek = today ? weekStartSunday(today) : browseWeek;
    const week = weeks.some((item) => item.weekKey === currentWeek) ? currentWeek : weeks[0]?.weekKey || currentWeek;
    closeOverlays();
    setTab("movies");
    setSelectedSlug("");
    setSelectedShowing("");
    setProfileId("");
    setBrowseMonth(month);
    setBrowseWeek(week);
    window.scrollTo(0, 0);
  }

  function playFx(kind: FxBurst["kind"], movie: Movie | null = selectedMovie) {
    if (!movie || prefersReducedMotion()) return;
    setBurst({ id: Date.now(), kind, theme: movieTheme(movie) });
  }

  function playCelebration(label: string) {
    if (prefersReducedMotion()) return;
    const kind = nextCelebration(lastCelebration.current);
    lastCelebration.current = kind;
    setCelebration({ id: Date.now(), kind, label });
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
    if (!profile) return "Join with a first name to see who is going. An optional login can save and access your profile.";
    if (!group) return "Join the community to see who is going.";
    if (!featureAccess.attendance) return "Create an optional login on Profile to save and access who's going.";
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
        tagStyle,
        avatarEmoji: emoji,
        avatarColor: color,
        bio,
        favoriteGenre: genre,
        cinemaSavant: true,
        couplesPass,
        password: joinPassword || undefined,
      }),
    });
    setProfile(data.profile);
    const me = await api<{ featureAccess?: FeatureAccess }>("/api/me");
    if (me.featureAccess) setFeatureAccess(me.featureAccess);
    if (data.restoreCode) setRestoreOut(data.restoreCode);
    if (photoFile && (group?.shop?.credits ?? 0) >= 50) {
      const blob = await compressPhoto(photoFile);
      const form = new FormData();
      form.set("photo", blob, "avatar.jpg");
      const saved = await api<{ avatar_photo: string }>("/api/profile/avatar", { method: "POST", body: form });
      setProfile((current) => (current ? { ...current, avatar_photo: saved.avatar_photo } : current));
    }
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
      playCelebration("Going");
      setLeavePrompt(null);
      setCalendarPrompt(false);
      const mine = data.attendance.find((row) => row.showing_id === showingId && row.profile_id === profile?.id);
      setTicketDraft(Boolean(mine?.has_ticket));
      setSeatDraft(mine?.seat ?? "");
      setTicketPrompt(showingId);
      const movie = movies.find((item) => item.showings.some((showing) => showing.id === showingId));
      const showing = movie?.showings.find((item) => item.id === showingId);
      if (movie && showing) {
        focusShowingMonth(showing.show_date);
        setTab("movies");
        setSelectedSlug(movie.slug);
        setSelectedShowing(showingId);
      }
    } else {
      setTicketPrompt("");
    }
  }

  function finishTicketStep(offerCalendar = false) {
    setTicketPrompt("");
    setCalendarPrompt(Boolean(offerCalendar && selectedShowing && !boxOpen));
  }

  function appleCalendarHref(showingId: string) {
    return apiUrl(`/api/calendar/${encodeURIComponent(showingId)}?format=ics`);
  }

  function googleCalendarHref(movie: Movie, showing: Showing) {
    const end = showing.end_local || addMinutes(showing.start_local, movie.runtime || 120);
    return googleCalendarUrl({
      title: displayTitle(movie.title),
      start: showing.start_local,
      end,
      auditorium: showing.auditorium,
      ticket: showing.ticket_url,
      rating: movie.rating,
      runtime: movie.runtime,
    });
  }

  async function saveTicket(showingId: string, hasTicket: boolean, seat: string) {
    if (!group) {
      setShowJoin(true);
      return;
    }
    if (hasTicket && !seat.trim()) throw new Error("Enter a seat like H12");
    const data = await api<GroupState>(`/api/groups/${group.group.shareToken}/attendance`, {
      method: "POST",
      body: JSON.stringify({ showingId, hasTicket, seat: hasTicket ? seat : "" }),
    });
    setGroup(data);
    setStatusNote(hasTicket ? (seat.trim() ? `Ticket saved · ${seat.trim().toUpperCase()}` : "Ticket saved.") : "Ticket cleared.");
    finishTicketStep();
  }

  async function setMovieInterest(movieSlug: string, interested: boolean) {
    if (!group) {
      setShowJoin(true);
      return;
    }
    const data = await api<GroupState>(`/api/groups/${group.group.shareToken}/interest`, {
      method: "POST",
      body: JSON.stringify({ movieSlug, interested }),
    });
    setGroup(data);
    setStatusNote(interested ? "Marked interested." : "Your choice was removed.");
    setCalendarPrompt(false);
    setTicketPrompt("");
  }

  async function markGoingQuiet(showingId: string) {
    if (!group) {
      setShowJoin(true);
      return;
    }
    const data = await api<GroupState>(`/api/groups/${group.group.shareToken}/attendance`, {
      method: "POST",
      body: JSON.stringify({ showingId, status: "going" }),
    });
    setGroup(data);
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

  async function communityTokenForSeen() {
    if (group?.group.shareToken) return group.group.shareToken;
    if (!profile) return "";
    if (shareToken) {
      const data = await api<GroupState & { needsJoin?: boolean }>(`/api/groups/${shareToken}`);
      if (data.needsJoin) return "";
      setNeedsJoin(false);
      setGroup(data);
      setProfile(data.me);
      if (data.featureAccess) setFeatureAccess(data.featureAccess);
      return data.group.shareToken;
    }
    const data = await api<GroupState>("/api/community");
    setNeedsJoin(false);
    setGroup(data);
    setProfile(data.me);
    if (data.featureAccess) setFeatureAccess(data.featureAccess);
    return data.group.shareToken;
  }

  async function openSeenFact(movieSlug: string) {
    if (!profile) {
      setShowWelcome(true);
      return;
    }
    let token = "";
    try {
      token = await communityTokenForSeen();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load community");
      return;
    }
    if (!token) {
      setShowJoin(true);
      return;
    }
    setFactMovie(movieSlug);
    setFactChoice("");
    setFactPassed("");
    setFactNote("");
    setFactChallenge(null);
    setFactHint("");
    setFactOpen(true);
    setSeenYear(chicagoYear());
    try {
      const data = await api<{ challengeId: string; prompt: string; choices: { id: string; label: string }[]; hint?: string }>(
        `/api/groups/${token}/watched/fact`,
        { method: "POST", body: JSON.stringify({ movieSlug }) },
      );
      setFactChallenge(data);
      setFactHint(data.hint || "");
    } catch (err) {
      setFactNote(err instanceof Error ? err.message : "Could not load the question");
    }
  }

  async function submitSeenFact() {
    if (!group || !factMovie || !factChallenge || !factChoice) return;
    setFactBusy(true);
    setFactNote("");
    try {
      const data = await api<{ correct: boolean; error?: string; challengeId?: string; hint?: string }>(
        `/api/groups/${group.group.shareToken}/watched/fact`,
        { method: "POST", body: JSON.stringify({ movieSlug: factMovie, challengeId: factChallenge.challengeId, choiceId: factChoice }) },
      );
      if (!data.correct) {
        setFactNote(data.error || "Not quite. Try again.");
        if (data.hint) setFactHint(data.hint);
        return;
      }
      setFactPassed(data.challengeId || factChallenge.challengeId);
      setSeenPick(factMovie);
      setFactNote("Correct. Choose the year, then save.");
    } catch (err) {
      setFactNote(err instanceof Error ? err.message : "Could not check that answer");
    } finally {
      setFactBusy(false);
    }
  }

  function closeSeenFact() {
    setFactMovie("");
    setFactChallenge(null);
    setFactChoice("");
    setFactPassed("");
    setFactHint("");
    setFactNote("");
    setSeenPick("");
    if (factOpen) {
      stepBack({ ...currentView(), dialog: "" });
      return;
    }
    setFactOpen(false);
  }

  async function setSeen(movieSlug: string, seen: boolean, exception?: "couples" | "full_price") {
    if (!group) {
      setShowJoin(true);
      return;
    }
    const data = await api<GroupState>(`/api/groups/${group.group.shareToken}/watched`, {
      method: "POST",
      body: JSON.stringify({ movieSlug, seen, year: seenYear, exception, challengeId: factPassed }),
    });
    setGroup(data);
    closeSeenFact();
    if (data.reward?.needsException) {
      setExtraMovie(movieSlug);
      return;
    }
    setExtraMovie("");
    setSeenPick("");
    if (data.reward?.pending) setStatusNote("This extra movie is waiting for admin approval.");
    else if (seen && data.reward?.credited) setStatusNote("Marked seen.");
    else if (seen && data.reward?.reason === "overlap") setStatusNote("Marked seen. Overlapping showings do not earn extra credit.");
    else if (seen) setStatusNote("Marked seen.");
  }

  async function addRecommendation() {
    if (!group) return;
    if (!pickSlug) throw new Error("Choose a River Oaks film");
    const data = await api<GroupState>(`/api/groups/${group.group.shareToken}/recommendations`, {
      method: "POST",
      body: JSON.stringify({
        movieSlug: pickSlug,
        note: pickNote,
      }),
    });
    setGroup(data);
    setPickTitle("");
    setPickSlug("");
    setPickNote("");
  }

  async function voteRecommendation(id: string) {
    if (!group) return;
    const data = await api<GroupState>(`/api/groups/${group.group.shareToken}/recommendations`, {
      method: "POST",
      body: JSON.stringify({ voteId: id }),
    });
    setGroup(data);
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
      thread: chatThread,
      focus: tab === "community" ? communityFocus : "chat",
      dialog: showWelcome ? "welcome" : showJoin ? "join" : editing ? "edit" : boxOpen ? "box" : calendarPrompt ? "calendar" : leavePrompt ? "leave" : factOpen ? "fact" : "",
      month: tab === "movies" ? browseMonth : "",
      week: tab === "movies" ? browseWeek : "",
    };
  }

  function applyView(view: AppView) {
    setTab(view.tab);
    setSelectedSlug(view.movie);
    setSelectedShowing(view.showing);
    setProfileId(view.member);
    setChatMode(view.chat);
    setDmWith(view.withId);
    setChatThread(view.thread);
    setCommunityFocus(view.focus);
    setShowJoin(view.dialog === "join");
    setShowWelcome(view.dialog === "welcome");
    setEditing(view.dialog === "edit");
    setCalendarPrompt(view.dialog === "calendar");
    setBoxOpen(view.dialog === "box");
    setFactOpen(view.dialog === "fact");
    if (view.dialog === "fact") setFactMovie(view.movie);
    if (view.dialog !== "fact") {
      setFactChallenge(null);
      setFactHint("");
      setFactChoice("");
      setFactPassed("");
    }
    setTicketPrompt("");
    if (view.dialog !== "calendar") setCalendarPrompt(false);
    if (view.dialog !== "leave") setLeavePrompt(null);
    if (view.dialog !== "join") setShowJoin(false);
    if (view.dialog !== "box") {
      setBoxBridge(false);
      setBoxPick("");
    }
    if (view.tab === "movies") {
      setBrowseMonth(view.month);
      setBrowseWeek(view.week);
    }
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
  const myMovieInterests = (group?.movieInterests ?? [])
    .filter((row) => row.profile_id === profile?.id)
    .map((row) => movies.find((movie) => movie.slug === row.movie_slug))
    .filter((movie): movie is Movie => Boolean(movie))
    .filter((movie) => !myPlans.some((plan) => plan.movie.slug === movie.slug));
  const goingPlans = myPlans.filter((row) => row.status === "going");
  const interestedPlans = myPlans.filter((row) => row.status === "interested");
  function upcomingPlan(row: (typeof myPlans)[number]) {
    return !today || row.showing.show_date >= today;
  }
  function buildCounterQueue(): CounterItem[] {
    const going = goingPlans.filter(upcomingPlan).map((row) => ({
      key: row.showing_id,
      group: "going" as const,
      movie: row.movie,
      showing: row.showing,
      seat: row.seat ?? null,
      hasTicket: Boolean(row.has_ticket),
      status: "going" as const,
      start: row.showing.start_local,
    }));
    const interestedShowings = interestedPlans.filter(upcomingPlan).map((row) => ({
      key: row.showing_id,
      group: "interested" as const,
      movie: row.movie,
      showing: row.showing,
      seat: row.seat ?? null,
      hasTicket: Boolean(row.has_ticket),
      status: "interested" as const,
      start: row.showing.start_local,
    }));
    const interestedMovies = myMovieInterests.map((movie) => ({
      key: `movie:${movie.slug}`,
      group: "interested" as const,
      movie,
      showing: null,
      seat: null,
      hasTicket: false,
      status: "interested" as const,
      start: "9999",
    }));
    return [...going, ...interestedShowings, ...interestedMovies]
      .sort(compareCounterItems)
      .map(({ status: _status, start: _start, ...item }) => item);
  }
  const counterQueue = buildCounterQueue();
  const boxItem = boxQueue[boxIndex] ?? null;
  const boxShowing = boxItem?.showing ?? boxItem?.movie.showings.find((showing) => showing.id === boxPick) ?? null;

  function openCounterFlow() {
    const queue = buildCounterQueue();
    setCalendarPrompt(false);
    setLeavePrompt(null);
    setTicketPrompt("");
    setBoxQueue(queue);
    setBoxIndex(0);
    setBoxDone(queue.length === 0);
    setBoxBridge(false);
    setBoxPick("");
    setBoxResults([]);
    setSeatDraft(queue[0]?.seat ?? "");
    setBoxOpen(true);
  }

  function advanceCounter(result: { showingId: string; title: string; when: string; seat: string; skipped: boolean; group: "going" | "interested" }) {
    const nextResults = [...boxResults, result];
    setBoxResults(nextResults);
    const next = boxQueue[boxIndex + 1];
    if (!next) {
      setBoxDone(true);
      setBoxBridge(false);
      return;
    }
    if (boxItem && next.group !== boxItem.group) {
      setBoxBridge(true);
      return;
    }
    setBoxIndex(boxIndex + 1);
    setBoxPick("");
    setSeatDraft(next.seat ?? "");
  }

  function continueCounterGroup() {
    const nextIndex = boxIndex + 1;
    setBoxBridge(false);
    setBoxIndex(nextIndex);
    setBoxPick("");
    setSeatDraft(boxQueue[nextIndex]?.seat ?? "");
  }

  useEffect(() => {
    if (!boxOpen || boxDone || boxQueue.length > 0 || !group || !profile || movies.length === 0) return;
    const queue = buildCounterQueue();
    setBoxQueue(queue);
    setBoxDone(queue.length === 0);
    setBoxIndex(0);
    setBoxPick("");
    setSeatDraft(queue[0]?.seat ?? "");
    // Rebuild only when the counter reopens without a frozen queue.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [boxOpen, boxDone, boxQueue.length, group, profile, movies.length]);

  const movieBrowser = (
    <>
      <div className="filters labeled">
        <label className="label">
          Month
          <select
            value={browseMonth}
            onChange={(e) => {
              const month = e.target.value;
              const weeks = grouped.find((item) => item.monthKey === month)?.weeks ?? [];
              const currentWeek = today ? weekStartSunday(today) : "";
              setBrowseMonth(month);
              setBrowseWeek(weeks.some((item) => item.weekKey === currentWeek) ? currentWeek : weeks[0]?.weekKey || currentWeek);
              setSelectedSlug("");
              setSelectedShowing("");
            }}
          >
            {monthChoices.map((month) => (
              <option key={month} value={month}>
                {formatMonth(month)}
              </option>
            ))}
          </select>
        </label>
        <label className="label">
          Week
          <select
            value={browseWeek}
            onChange={(e) => {
              setBrowseWeek(e.target.value);
              setSelectedSlug("");
              setSelectedShowing("");
            }}
          >
            {weekChoices.map((week) => (
              <option key={week.weekKey} value={week.weekKey}>
                {formatWeek(week.weekKey, browseMonth)}
              </option>
            ))}
          </select>
        </label>
      </div>
      {!selectedMovie ? (
        <QuoteCard
          quote={quote}
          choice={quoteChoice}
          note={quoteNote}
          busy={quoteBusy}
          onChoice={setQuoteChoice}
          onGuess={() => {
            if (!quoteChoice) return;
            setQuoteBusy(true);
            void api<QuotePlay>("/api/quote/answer", { method: "POST", body: JSON.stringify({ choiceId: quoteChoice }) })
              .then((data) => {
                setQuote(data);
                setQuoteChoice("");
                setQuoteNote(data.correct ? `Correct. ${data.pointsAwarded ? `+${data.pointsAwarded} points.` : "Today's quote is already saved."}` : data.locked ? "That's the last guess for today." : "Not quite. Try another movie.");
                if (data.correct) void loadGroup().catch(() => undefined);
              })
              .catch((err) => setQuoteNote(err instanceof Error ? err.message : "Could not check that guess"))
              .finally(() => setQuoteBusy(false));
          }}
          onSignIn={() => {
            setShowWelcome(true);
            setShowJoin(false);
          }}
        />
      ) : null}
      <button className="home-banner" type="button" onClick={() => goLogoHome()}>
        <span className="home-banner-photo">
          <img src={assetUrl("/home-banner.jpg")} alt="" />
        </span>
        <span className="home-banner-bar">
          <span className="home-banner-copy">
            <h2>ROT Community</h2>
            <p>This week at River Oaks</p>
          </span>
        </span>
        <span className="marquee-banner" aria-hidden="true">
          <span className="marquee-track">
            {[...weekMovies, ...weekMovies].map((movie, index) => (
              <span key={`${movie.slug}-${index}`}>{displayTitle(movie.title)}</span>
            ))}
          </span>
        </span>
      </button>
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
                onClick={() => backFromMovie()}
              >
                Back
              </button>
              <h3>
                {selectedMovie.isNew ? <span className="badge">New</span> : null}
                <span aria-hidden="true">{themeEmoji(movieTheme(selectedMovie))} </span>
                {displayTitle(selectedMovie.title)}
              </h3>
              <p>
                {selectedMovie.rating ?? "NR"} · {selectedMovie.runtime ?? "?"} min
              </p>
              <Fold title="About this movie">
                <p>{selectedMovie.description}</p>
                <MovieScores movie={selectedMovie} pending={scoresPending} />
                <MovieTrailer movie={selectedMovie} />
              </Fold>
              <p className="hint">{visibleShowings.length} showtimes · Central Time</p>
              {!profile ? (
                <div className="review-box stack">
                  <button className="ghost" type="button" onClick={() => setShowWelcome(true)}>
                    Mark seen
                  </button>
                </div>
              ) : !group ? (
                <div className="review-box stack">
                  <button className="ghost" type="button" onClick={() => void openSeenFact(selectedMovie.slug)}>
                    Mark seen
                  </button>
                </div>
              ) : (
                <div className="review-box stack">
                  {iSaw(selectedMovie.slug) ? (
                    <button className="ghost" type="button" onClick={() => void setSeen(selectedMovie.slug, false).catch((err) => setError(err.message))}>
                      Seen · {mySeen.find((row) => row.movie_slug === selectedMovie.slug)?.seen_year ?? seenYear}
                    </button>
                  ) : extraMovie === selectedMovie.slug ? (
                    <div className="stack">
                      <p className="hint">You already earned credit for a movie today. Choose how this extra movie should be counted.</p>
                      <button className="primary" type="button" onClick={() => void setSeen(selectedMovie.slug, true, "couples").catch((err) => setError(err.message))}>
                        Couples pass
                      </button>
                      <button className="ghost" type="button" onClick={() => void setSeen(selectedMovie.slug, true, "full_price").catch((err) => setError(err.message))}>
                        Bought a full-price ticket
                      </button>
                    </div>
                  ) : featureAccess.seen ? (
                    <button className="ghost" type="button" onClick={() => void openSeenFact(selectedMovie.slug)}>
                      Mark seen
                    </button>
                  ) : (
                    <button
                      className="ghost"
                      type="button"
                      onClick={() => {
                        if (!profile) setShowWelcome(true);
                        else setShowJoin(true);
                      }}
                    >
                      Mark seen
                    </button>
                  )}
                  {(group.together ?? []).filter((row) => row.movieSlug === selectedMovie.slug).map((row) => (
                    <div className="stack" key={row.showingId}>
                      <p className="hint">Who did you go with?</p>
                      {row.companions.map((person) => (
                        <label className="label" key={person.id}>
                          <input
                            type="checkbox"
                            checked={togetherPick.includes(person.id) || row.confirmed.includes(person.id)}
                            onChange={(event) =>
                              setTogetherPick((current) =>
                                event.target.checked ? [...current, person.id] : current.filter((id) => id !== person.id),
                              )
                            }
                          />{" "}
                          {person.name}
                        </label>
                      ))}
                      <button
                        className="primary"
                        type="button"
                        onClick={() =>
                          void api<GroupState>(`/api/groups/${group.group.shareToken}/together`, {
                            method: "POST",
                            body: JSON.stringify({ showingId: row.showingId, companionIds: togetherPick.length ? togetherPick : row.confirmed }),
                          })
                            .then((data) => {
                              setGroup(data);
                              setStatusNote("Saved who you went with. Credit is awarded when they confirm too.");
                            })
                            .catch((err) => setError(err.message))
                        }
                      >
                        Confirm who I went with
                      </button>
                    </div>
                  ))}
                  <div className="seat-actions">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button key={star} className={reviewStars === star ? "primary" : "ghost"} type="button" onClick={() => setReviewStars(star)}>
                        {star}
                      </button>
                    ))}
                  </div>
                  <input value={reviewBody} onChange={(e) => setReviewBody(e.target.value)} placeholder="Short review" maxLength={160} />
                  <button
                    className="primary"
                    type="button"
                    onClick={() =>
                      void api(`/api/groups/${group.group.shareToken}/reviews`, {
                        method: "POST",
                        body: JSON.stringify({ movieSlug: selectedMovie.slug, stars: reviewStars, body: reviewBody }),
                      })
                        .then(() => api<{ reviews: Review[] }>(`/api/groups/${group.group.shareToken}/reviews?movie=${encodeURIComponent(selectedMovie.slug)}`))
                        .then((data) => setReviews(data.reviews))
                        .catch((err) => setError(err.message))
                    }
                  >
                    Save review
                  </button>
                  {reviews.map((review) => (
                    <p className="hint" key={review.profile_id}>
                      {(() => {
                        const member = group?.members.find((item) => item.id === review.profile_id);
                        return member ? <MemberFace member={member} size={32} emblem={group?.looks?.[member.id]?.emblem || "ticket"} card={group?.looks?.[member.id]?.card} rankEmblem={prestigeFor(group?.stats?.[member.id]?.seen ?? 0).emblem} compact /> : review.display_name;
                      })()} · {review.stars}/5{review.body ? ` · ${review.body}` : ""}
                    </p>
                  ))}
                </div>
              )}
              {statusNote ? (
                <p className="status-note" role="status">
                  {statusNote}
                </p>
              ) : null}
              {group && featureAccess.attendance ? (
                <div className="plan-actions">
                  <button
                    className={myMovieInterests.some((movie) => movie.slug === selectedMovie.slug) || interestedPlans.some((row) => row.movie.slug === selectedMovie.slug) ? "primary" : "ghost"}
                    type="button"
                    onClick={() => {
                      const movieLevel = myMovieInterests.some((movie) => movie.slug === selectedMovie.slug);
                      const showingLevel = interestedPlans.some((row) => row.movie.slug === selectedMovie.slug);
                      if (movieLevel) void setMovieInterest(selectedMovie.slug, false).catch((err) => setError(err.message));
                      else if (!showingLevel) void setMovieInterest(selectedMovie.slug, true).catch((err) => setError(err.message));
                    }}
                  >
                    {myMovieInterests.some((movie) => movie.slug === selectedMovie.slug) || interestedPlans.some((row) => row.movie.slug === selectedMovie.slug)
                      ? "Interested"
                      : "Interested in this movie"}
                  </button>
                </div>
              ) : null}
              {selectedMovie.letterboxd_url ? (
                <p className="hint">
                  <a href={selectedMovie.letterboxd_url} target="_blank" rel="noreferrer">
                    Open this film on Letterboxd
                  </a>
                </p>
              ) : (
                <p className="hint">No Letterboxd page for this one yet.</p>
              )}
              <div className="showtime-weeks">
                {showingWeeks.map(([weekKey, weekShowings]) => (
                  <section className="showtime-week" key={weekKey}>
                    <h4>{formatWeek(weekKey, sheetMonth)}</h4>
                    <div className="showtime-list">
                      {weekShowings.map((showing) => (
                        <button
                          key={showing.id}
                          type="button"
                          className={`showtime-chip ${activeShowing?.id === showing.id ? "on" : ""}`}
                          aria-pressed={activeShowing?.id === showing.id}
                          onClick={() => {
                            setCalendarPrompt(false);
                            setLeavePrompt(null);
                            setTicketPrompt("");
                            setSelectedShowing(showing.id === selectedShowing ? "" : showing.id);
                          }}
                        >
                          <strong>{formatDay(showing.show_date)} · {showing.time_label}</strong>
                          <span>
                            Theater {showing.auditorium ?? "?"}
                            {showing.auditorium === "1" ? " · big theater" : ""}
                            {showing.sold_out ? " · sold out" : ""}
                          </span>
                          {group && featureAccess.attendance ? (
                            <AttendeeFaces rows={peopleFor(showing.id)} members={group.members} stats={group.stats} looks={group.looks} limit={3} />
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
              <div className="panel-top">
                <p className="eyebrow">Selected showtime</p>
                <button className="ghost" type="button" onClick={() => replaceView({ ...currentView(), showing: "", dialog: "" })}>
                  Close
                </button>
              </div>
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
                        <AttendeeFaces rows={peopleFor(activeShowing.id)} members={group.members} stats={group.stats} looks={group.looks} limit={12} onOpen={openMember} />
                      )}
                    </div>
                  ) : (
                    <p className="hint">{attendanceLockedHint()}</p>
                  )}
                  {group ? (
                    <div className="plan-actions">
                      {featureAccess.attendance ? (
                        <>
                          <button
                            className={peopleFor(activeShowing.id).some((row) => row.profile_id === profile?.id && row.status === "going") ? "primary" : "ghost"}
                            type="button"
                            onClick={() => void setAttendance(activeShowing.id, "going").catch((err) => setError(err.message))}
                          >
                            {peopleFor(activeShowing.id).some((row) => row.profile_id === profile?.id && row.status === "going") ? "Going" : "Join the showing"}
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
                    </div>
                  ) : (
                    <p className="hint">Add your name to mark going or interested. Tickets and calendar links stay open.</p>
                  )}
                  {profile && featureAccess.attendance && ticketPrompt === activeShowing.id ? (
                    <div className="seat-edit ticket-step">
                      <strong>Add ticket</strong>
                      <label className="label">
                        Seat
                        <input
                          value={seatDraft}
                          onChange={(e) => setSeatDraft(e.target.value)}
                          placeholder="H12"
                          maxLength={6}
                          autoCapitalize="characters"
                        />
                      </label>
                      <div className="seat-actions">
                        <button
                          className="primary"
                          type="button"
                          onClick={() =>
                            void saveTicket(activeShowing.id, true, seatDraft)
                              .then(() => setCalendarPrompt(true))
                              .catch((err) => setError(err.message))
                          }
                        >
                          Save
                        </button>
                        <button className="ghost" type="button" onClick={() => finishTicketStep(true)}>
                          Skip
                        </button>
                      </div>
                    </div>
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
                        Check seats and tickets
                      </a>
                    ) : (
                      <span className="hint">Ticket link coming soon</span>
                    )}
                    {calendarLinks ? (
                      <details className="calendar-menu">
                        <summary>Add to calendar</summary>
                        <a href={calendarLinks.google} target="_blank" rel="noreferrer" onClick={() => playFx("calendar", selectedMovie)}>
                          Google Calendar
                        </a>
                        <a href={calendarLinks.outlook} target="_blank" rel="noreferrer" onClick={() => playFx("calendar", selectedMovie)}>
                          Outlook
                        </a>
                        <a href={calendarLinks.outlookOffice} target="_blank" rel="noreferrer" onClick={() => playFx("calendar", selectedMovie)}>
                          Outlook 365
                        </a>
                        <a href={calendarLinks.ics} data-skip-leave="1" onClick={() => playFx("calendar", selectedMovie)}>
                          Apple Calendar
                        </a>
                      </details>
                    ) : null}
                  </div>
            </div>
          ) : null}
        </div>
      ) : (
        <div className="movie-grid poster-grid">
          {weekMovies.length === 0 ? <p className="hint">No movies this week.</p> : null}
          {weekMovies.map((movie) => (
            <button
              key={`${browseWeek}-${movie.slug}`}
              type="button"
              className="poster-card poster-tile"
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
              <span className="poster-name">{displayTitle(movie.title)}</span>
            </button>
          ))}
        </div>
      )}
    </>
  );

  const passwordCard = (
    <div className="share-card stack">
      <strong>ROT Community is free</strong>
      <p className="hint">
        Everything here is free. Creating a login is optional and only saves and accesses your profile. Movies, showtimes, and calendar links stay open without a login.
      </p>
      {profile && !profile.has_password ? (
        <>
          <label className="label">
            Optional login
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
            Create optional login
          </button>
        </>
      ) : null}
      {!profile?.has_password ? (
        <>
          <p className="hint">Already created a login? Sign in with your first name, nickname, and login.</p>
          <input value={signFirst} onChange={(e) => setSignFirst(e.target.value)} placeholder="First name" />
          <input value={signNick} onChange={(e) => setSignNick(e.target.value)} placeholder="Nickname, optional" />
          <input type="password" value={signPassword} onChange={(e) => setSignPassword(e.target.value)} placeholder="Login" />
          <button
            className="ghost"
            type="button"
            onClick={() =>
              void api<{ profile: Profile }>("/api/profile/signin", {
                method: "POST",
                body: JSON.stringify({ firstName: signFirst, nickname: signNick, password: signPassword }),
              })
                .then(async () => {
                  setSignPassword("");
                  const me = await api<{ featureAccess?: FeatureAccess }>("/api/me");
                  if (me.featureAccess) setFeatureAccess(me.featureAccess);
                  if (shareToken) await loadGroup();
                  else await openCommunity();
                  setShowWelcome(false);
                })
                .catch((err) => setError(err.message))
            }
          >
            Sign in
          </button>
        </>
      ) : (
        <p className="hint">This profile has an optional login for saving and access.</p>
      )}
    </div>
  );

  const joinForm = (
    <div className="welcome stack">
      <p className="eyebrow">{APP_NAME}</p>
      <h2>{shareToken ? inviteName : "Join"}</h2>
      <label className="label">
        First name
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="First name" maxLength={40} />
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
        <div className="label">Cinema Savant members join with this link</div>
        <button type="button" className={`swatch wide ${cinemaSavant === "yes" ? "on" : ""}`} onClick={() => setCinemaSavant("yes")}>
          I confirm I am a Cinema Savant member
        </button>
        <p className="hint">Everyone who joins through the normal share link is a Cinema Savant member. Confirm to continue. ROT Community is free.</p>
      </div>
      {!profile ? (
        <label className="label">
          Optional password
          <input type="password" value={joinPassword} onChange={(e) => setJoinPassword(e.target.value)} placeholder="At least 8 characters, optional" />
        </label>
      ) : null}
      <p className="hint">A password lets you sign back in later if this browser is cleared. ROT Community stays free.</p>
      <AvatarPicker
        preview={{ display_name: name || "You", first_name: name, avatar_emoji: emoji || null, avatar_color: color, avatar_photo: photoPreview || null }}
        emoji={emoji}
        color={color}
        tag={nickname}
        tagStyle={tagStyle}
        photo={photoPreview}
        customLocked={(group?.shop?.credits ?? 0) < 50}
        seenCount={group?.shop?.credits ?? 0}
        owned={group?.shop?.owned ?? []}
        seenMovies={group?.shop?.movies ?? []}
        movieUnlocks={movieUnlocks}
        points={group?.stats?.[profile?.id ?? ""]?.points ?? 0}
        onEmoji={setEmoji}
        onColor={setColor}
        onTag={setNickname}
        onTagStyle={setTagStyle}
        onPhoto={(file) => {
          setPhotoFile(file);
          if (!file) {
            setPhotoPreview("");
            return;
          }
          void compressPhoto(file).then((blob) => setPhotoPreview(URL.createObjectURL(blob))).catch((err) => setError(err.message));
        }}
      />
      <button
        className="primary"
        disabled={!profile && cinemaSavant !== "yes"}
        onClick={() =>
          void (async () => {
            try {
              if (!profile && cinemaSavant !== "yes") throw new Error("Confirm that you are a Cinema Savant member");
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
          onClick={() => replaceView({ ...currentView(), dialog: "" })}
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

      {ready && !mustJoinShare && !(showWelcome && !profile) ? (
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
                onClick={() => openTab(id)}
              >
                {label}
                {id === "community" ? <UnreadBadge count={unread.total} /> : null}
              </button>
            ))}
          </nav>

          {error && !showJoin ? <p className="error">{error}</p> : null}

          {tab === "movies" ? (
            <div className="browse-shell">
              {movieBrowser}
            </div>
          ) : null}

          {tab === "community" ? (
            <div className="community dash-panel">
              <div className="focus-switch" role="tablist" aria-label="Community">
                {(
                  [
                    ["chat", "Chat"],
                    ["going", "Who's going"],
                    ["members", "Members"],
                    ["picks", "Picks"],
                    ["ranks", "Ranks"],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    role="tab"
                    className={communityFocus === id ? "on" : ""}
                    aria-selected={communityFocus === id}
                    onClick={() => {
                      closeOverlays();
                      setCommunityFocus(id);
                      setProfileId("");
                    }}
                  >
                    {label}
                    {id === "chat" ? <UnreadBadge count={unread.total} /> : null}
                  </button>
                ))}
              </div>
              {!profile || !group ? (
                <div className="share-card stack">
                  <h3>{communityFocus === "going" ? "Who's going" : communityFocus === "members" ? "Members" : communityFocus === "picks" ? "Picks" : communityFocus === "ranks" ? "Ranks" : "Chat"}</h3>
                  <p className="hint">Join to see this.</p>
                  <button className="primary" type="button" onClick={() => setShowJoin(true)}>
                    Join with a first name
                  </button>
                </div>
              ) : viewedMember ? (
                <div className="profile-card">
                  <button className="ghost" type="button" onClick={() => stepBack({ ...currentView(), member: "" })}>
                    Back
                  </button>
                  <RankCard member={viewedMember} stats={group.stats?.[viewedMember.id]} look={group.looks?.[viewedMember.id]} />
                  <div className="profile-hero">
                    <div>
                      <h3>{actualName(viewedMember)}</h3>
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
                        setChatThread(true);
                      }}
                    >
                      Message {actualName(viewedMember)}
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
                        {row.status === "going" && row.has_ticket ? " · Ticket" : ""}
                        {row.status === "going" && row.seat ? ` · seat ${row.seat}` : ""}
                      </div>
                    </div>
                  ))}
                </div>
              ) : communityFocus === "going" ? (
                <div className="stack going-chart">
                  {!featureAccess.attendance ? (
                    passwordCard
                  ) : upcomingGoing().length === 0 ? (
                    <p className="hint">Nobody has marked an upcoming showing yet. Open a movie and mark a showtime as going.</p>
                  ) : (
                    (() => {
                      const rows = upcomingGoing();
                      const months = [...new Set(rows.map((row) => row.showing.show_date.slice(0, 7)))].sort();
                      const month =
                        goingMonth && months.includes(goingMonth)
                          ? goingMonth
                          : months.includes((today || "").slice(0, 7))
                            ? today.slice(0, 7)
                            : months[0] || "";
                      const monthRows = rows.filter((row) => row.showing.show_date.startsWith(month));
                      const people = new Map<string, { member: Profile; plans: { movie: Movie; showing: Showing; status: "going" | "interested" }[] }>();
                      for (const row of monthRows) {
                        for (const person of row.people) {
                          const member = group.members.find((item) => item.id === person.profile_id);
                          if (!member) continue;
                          const current = people.get(member.id) ?? { member, plans: [] };
                          current.plans.push({ movie: row.movie, showing: row.showing, status: person.status });
                          people.set(member.id, current);
                        }
                      }
                      const sections = [...people.values()].sort((a, b) => actualName(a.member).localeCompare(actualName(b.member)));
                      return (
                        <>
                          <label className="label">
                            Month
                            <select value={month} onChange={(event) => setGoingMonth(event.target.value)}>
                              {months.map((item) => (
                                <option key={item} value={item}>
                                  {formatMonth(item)}
                                </option>
                              ))}
                            </select>
                          </label>
                          {sections.length === 0 ? <p className="hint">No one has marked a showing in this month yet.</p> : null}
                          {sections.map(({ member, plans }) => {
                            const ordered = [...plans].sort((a, b) => a.showing.start_local.localeCompare(b.showing.start_local));
                            const weeks: { week: string; plans: typeof ordered }[] = [];
                            for (const plan of ordered) {
                              const week = weekStartSunday(plan.showing.show_date);
                              const last = weeks.at(-1);
                              if (!last || last.week !== week) weeks.push({ week, plans: [plan] });
                              else last.plans.push(plan);
                            }
                            const chartCard = designForCard(group.looks?.[member.id]?.card);
                            return (
                              <article className="going-person" key={member.id}>
                                <button className={chartCard ? "going-person-head illustrated" : "going-person-head"} type="button" onClick={() => openMember(member.id)}>
                                  {chartCard ? null : (
                                    <Avatar
                                      profile={member}
                                      size={52}
                                      frame={group.looks?.[member.id]?.frame}
                                      rankEmblem={prestigeFor(group.stats?.[member.id]?.seen ?? 0).emblem}
                                    />
                                  )}
                                  <span className="going-person-id">
                                    {chartCard ? (
                                      <img className="calling-card-image" src={assetUrl(chartCard.cardSrc)} alt="" />
                                    ) : (
                                      <span className="going-person-name">
                                        <MovieEmblem emblem={group.looks?.[member.id]?.emblem || "ticket"} size={36} />
                                        <span className="member-real-name">{actualName(member)}</span>
                                      </span>
                                    )}
                                    {chartCard ? (
                                      <span className="going-person-name">
                                        <Avatar
                                          profile={member}
                                          size={44}
                                          frame={group.looks?.[member.id]?.frame}
                                          rankEmblem={prestigeFor(group.stats?.[member.id]?.seen ?? 0).emblem}
                                        />
                                        <span className="member-real-name">{actualName(member)}</span>
                                      </span>
                                    ) : null}
                                    {liveTagNeeded(member.nickname, group.looks?.[member.id]?.card) || !chartCard ? <GamerTicket tag={member.nickname} /> : null}
                                  </span>
                                </button>
                                {weeks.map((block) => (
                                  <section className="going-week-block" key={`${member.id}-${block.week}`}>
                                    <p className="going-week">{formatWeek(block.week, month)}</p>
                                    <div className="going-movies">
                                      {block.plans.map((plan) => {
                                        const alreadyGoing = (group.attendance ?? []).some(
                                          (row) => row.showing_id === plan.showing.id && row.profile_id === profile.id && row.status === "going",
                                        );
                                        return (
                                          <div className="going-movie-wrap" key={`${member.id}-${plan.showing.id}`}>
                                            <button
                                              className="going-movie"
                                              type="button"
                                              onClick={() => {
                                                setCalendarPrompt(false);
                                                setLeavePrompt(null);
                                                setProfileId("");
                                                focusShowingMonth(plan.showing.show_date);
                                                setTab("movies");
                                                setSelectedSlug(plan.movie.slug);
                                                setSelectedShowing(plan.showing.id);
                                              }}
                                            >
                                              {plan.movie.poster_url ? (
                                                <img src={plan.movie.poster_url} alt="" />
                                              ) : (
                                                <span className="poster-fallback">{displayTitle(plan.movie.title)}</span>
                                              )}
                                              <strong>{displayTitle(plan.movie.title)}</strong>
                                              <span className="muted">
                                                {formatDay(plan.showing.show_date)} · {plan.showing.time_label}
                                              </span>
                                              <span className={`going-status ${plan.status}`}>{plan.status === "going" ? "Going" : "Interested"}</span>
                                            </button>
                                            {alreadyGoing ? null : (
                                              <button
                                                className="ghost going-join"
                                                type="button"
                                                onClick={() => void setAttendance(plan.showing.id, "going").catch((err) => setError(err.message))}
                                              >
                                                Join
                                              </button>
                                            )}
                                          </div>
                                        );
                                      })}
                                    </div>
                                  </section>
                                ))}
                              </article>
                            );
                          })}
                        </>
                      );
                    })()
                  )}
                </div>
              ) : communityFocus === "chat" ? (
                <div className="chat-shell">
                  {!chatThread ? (
                    <div className="chat-list" role="list">
                      <button
                        className="chat-row"
                        type="button"
                        onClick={() => {
                          setChatMode("group");
                          setDmWith("");
                          setChatThread(true);
                        }}
                      >
                        <span className="chat-row-copy">
                          <strong>{group.group.isDefault ? "ROT Community Main Chat" : group.group.name}</strong>
                          <span className="muted">Group chat</span>
                        </span>
                        <UnreadBadge count={unread.group} />
                      </button>
                      {group.members
                        .filter((member) => member.id !== profile.id)
                        .map((member) => (
                          <button
                            key={member.id}
                            className="chat-row"
                            type="button"
                            onClick={() => {
                              setChatMode("dm");
                              setDmWith(member.id);
                              setChatThread(true);
                            }}
                          >
                            <MemberFace member={member} size={40} emblem={group.looks?.[member.id]?.emblem || "ticket"} card={group.looks?.[member.id]?.card} rankEmblem={prestigeFor(group.stats?.[member.id]?.seen ?? 0).emblem} compact />
                            <span className="chat-row-copy">
                              <strong>{actualName(member)}</strong>
                              <span className="muted">Direct message</span>
                            </span>
                            <UnreadBadge count={unread.dms[member.id] ?? 0} />
                          </button>
                        ))}
                    </div>
                  ) : !featureAccess.messages ? (
                    passwordCard
                  ) : (
                    <div className="chat-thread">
                      <button
                        className="ghost back-movies"
                        type="button"
                        onClick={() => stepBack({ ...currentView(), thread: false, chat: "group", withId: "" })}
                      >
                        Conversations
                      </button>
                      <h3 className="chat-heading">
                        {chatMode === "dm"
                          ? actualName(group.members.find((member) => member.id === dmWith) ?? { display_name: "Direct message" })
                          : group.group.isDefault
                            ? "ROT Community Main Chat"
                            : group.group.name}
                      </h3>
                      {chatError ? <p className="error">{chatError}</p> : null}
                      <div className="messages">
                        {messages.map((message) => (
                          <div className={`message ${message.sender_id === profile.id ? "mine" : ""}`} key={message.id}>
                            <button className="message-who" type="button" onClick={() => openMember(message.sender_id)}>
                              <MemberFace member={message} size={32} frame={group.looks?.[message.sender_id]?.frame} background={group.looks?.[message.sender_id]?.background} emblem={group.looks?.[message.sender_id]?.emblem || "ticket"} card={group.looks?.[message.sender_id]?.card} rankEmblem={prestigeFor(group.stats?.[message.sender_id]?.seen ?? 0).emblem} />
                            </button>
                            <MessageBody body={message.body} />
                            <time className="message-time" dateTime={message.created_at}>{formatChicagoStamp(message.created_at)}</time>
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
                    </div>
                  )}
                </div>
              ) : communityFocus === "picks" ? (
                <div className="share-card picks-shelf">
                  {!featureAccess.recommendations ? (
                    <p className="hint">Password needed.</p>
                  ) : (
                    <>
                      <section className="picks-section">
                        <h3>Recommendations</h3>
                        <div className="picks-row">
                          {(group.recommendations ?? []).map((pick) => (
                            <div className="pick-card" key={pick.id}>
                              <strong>{displayTitle(pick.title)}</strong>
                              {(() => {
                                const member = group.members.find((item) => item.id === pick.profile_id);
                                return member ? (
                                  <button className="message-who" type="button" onClick={() => openMember(member.id)}>
                                    <MemberFace member={member} size={32} emblem={group.looks?.[member.id]?.emblem || "ticket"} card={group.looks?.[member.id]?.card} rankEmblem={prestigeFor(group.stats?.[member.id]?.seen ?? 0).emblem} compact />
                                  </button>
                                ) : (
                                  <span className="muted">{pick.display_name}</span>
                                );
                              })()}
                              <span className="muted">{pick.vote_count ?? 0} votes</span>
                              <button className="ghost" type="button" onClick={() => void voteRecommendation(pick.id).catch((err) => setError(err.message))}>
                                {pick.voted ? "Remove vote" : "Vote"}
                              </button>
                            </div>
                          ))}
                        </div>
                        <select
                          value={pickSlug}
                          onChange={(e) => {
                            setPickSlug(e.target.value);
                            const movie = movies.find((item) => item.slug === e.target.value);
                            setPickTitle(movie ? displayTitle(movie.title) : "");
                          }}
                        >
                          <option value="">Choose a film to recommend</option>
                          {movies
                            .filter((movie) => !blockedRecommendation(movie.title))
                            .map((movie) => (
                              <option key={movie.slug} value={movie.slug}>
                                {displayTitle(movie.title)}
                              </option>
                            ))}
                        </select>
                        <button className="primary" type="button" onClick={() => void addRecommendation().catch((err) => setError(err.message))}>
                          Recommend
                        </button>
                      </section>
                      <section className="award-list">
                        <h3>Monthly awards</h3>
                        <p className="hint">Most votes at month end becomes Film of the Month.</p>
                        {(group.awards ?? []).length ? (
                          (group.awards ?? []).map((award) => (
                            <p className="hint" key={award.month}>
                              {formatMonth(award.month)} · Film of the Month · {displayTitle(award.title)} · {award.recommender_name}
                            </p>
                          ))
                        ) : (
                          <p className="hint">No awards yet.</p>
                        )}
                      </section>
                    </>
                  )}
                </div>
              ) : communityFocus === "ranks" ? (
                <div className="stack">
                  <div className="seat-actions">
                    <button className={rankMode === "seen" ? "primary" : "ghost"} type="button" onClick={() => setRankMode("seen")}>Movies seen</button>
                    <button className={rankMode === "awards" ? "primary" : "ghost"} type="button" onClick={() => setRankMode("awards")}>Awards</button>
                  </div>
                  {rankMode === "seen" ? (
                    <select value={rankYear} onChange={(e) => setRankYear(e.target.value)}>
                      <option value="all">All time</option>
                      {[...new Set((group.watched ?? []).map((row) => row.seen_year).filter(Boolean))].sort((a, b) => Number(b) - Number(a)).map((year) => (
                        <option key={String(year)} value={String(year)}>{year}</option>
                      ))}
                    </select>
                  ) : null}
                  {[...group.members]
                    .map((member) => {
                      const seen = (group.watched ?? []).filter((row) => row.profile_id === member.id && (rankYear === "all" || String(row.seen_year) === rankYear)).length;
                      const awards = (group.awards ?? []).filter((award) => award.recommender_id === member.id).length;
                      return { member, count: rankMode === "seen" ? seen : awards };
                    })
                    .sort((a, b) => b.count - a.count || a.member.display_name.localeCompare(b.member.display_name))
                    .map((row, index) => (
                      <button key={row.member.id} className="plan-row rank-row" type="button" onClick={() => openMember(row.member.id)}>
                        <span className="rank-place">{index + 1}</span>
                        <MemberFace member={row.member} size={36} frame={group.looks?.[row.member.id]?.frame} background={group.looks?.[row.member.id]?.background} emblem={group.looks?.[row.member.id]?.emblem || "ticket"} card={group.looks?.[row.member.id]?.card} rankEmblem={prestigeFor(group.stats?.[row.member.id]?.seen ?? 0).emblem} rankLabel={prestigeFor(group.stats?.[row.member.id]?.seen ?? 0).label} />
                        <span className="rank-count">{row.count}</span>
                      </button>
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
                        onClick={() => openMember(member.id)}
                      >
                        <MemberFace member={member} size={48} frame={group.looks?.[member.id]?.frame} background={group.looks?.[member.id]?.background} emblem={group.looks?.[member.id]?.emblem || "ticket"} card={group.looks?.[member.id]?.card} rankEmblem={prestigeFor(group.stats?.[member.id]?.seen ?? 0).emblem} rankLabel={prestigeFor(group.stats?.[member.id]?.seen ?? 0).label} />
                        {featureAccess.attendance ? (
                          plansFor(member.id)
                            .filter((row) => !today || row.showing.show_date >= today)
                            .slice(0, 3)
                            .map((row) => (
                              <span className="muted" key={row.showing_id}>
                                {displayTitle(row.movie.title)} · {formatDay(row.showing.show_date)} · {row.status === "going" ? "Going" : "Interested"}
                                {row.status === "going" && row.has_ticket ? " · Ticket" : ""}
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
                  <h3>My Plans</h3>
                  <p className="hint">Showtimes are Central Time.</p>
                  {counterQueue.length ? (
                    <button className="primary" type="button" onClick={() => openCounterFlow()}>
                      Tickets at the counter
                    </button>
                  ) : null}
                  {myPlans.length === 0 && myMovieInterests.length === 0 ? (
                    <p className="hint">No movies marked yet. Open a movie and mark Going or Interested.</p>
                  ) : null}
                  <Fold title={`Going · ${goingPlans.length}`} open>
                  <section className="plan-group">
                    {goingPlans.length === 0 ? <p className="hint">No showings marked Going yet.</p> : null}
                    {goingPlans.map((row) => (
                      <div className="plan-row" key={row.showing_id}>
                        <button
                          className="plan-main"
                          type="button"
                          onClick={() => {
                            focusShowingMonth(row.showing.show_date);
                            setTab("movies");
                            setSelectedSlug(row.movie.slug);
                            setSelectedShowing(row.showing_id);
                            setTicketDraft(Boolean(row.has_ticket));
                            setSeatDraft(row.seat ?? "");
                            setTicketPrompt(row.showing_id);
                            setCalendarPrompt(false);
                          }}
                        >
                          <strong>{displayTitle(row.movie.title)}</strong>
                          <div className="muted">
                            {formatDay(row.showing.show_date)} · {row.showing.time_label} · Theater {row.showing.auditorium ?? "TBA"}
                            {row.showing.sold_out ? " · sold out" : ""}
                            {row.has_ticket ? " · Ticket" : ""}
                            {row.seat ? ` · seat ${row.seat}` : ""}
                          </div>
                          {upcomingPlan(row) && planNeedsTicket(row.has_ticket) ? <span className="need-ticket">Need ticket</span> : null}
                          {row.has_ticket ? <span className="muted">Edit ticket</span> : <span className="muted">Add ticket</span>}
                        </button>
                        {featureAccess.attendance ? <AttendeeFaces rows={peopleFor(row.showing_id)} members={group.members} stats={group.stats} looks={group.looks} limit={4} onOpen={openMember} /> : null}
                        <div className="plan-calendar">
                          <a href={googleCalendarHref(row.movie, row.showing)} target="_blank" rel="noreferrer">
                            Google Calendar
                          </a>
                          <a href={appleCalendarHref(row.showing_id)} data-skip-leave="1">
                            Apple Calendar
                          </a>
                        </div>
                      </div>
                    ))}
                  </section>
                  </Fold>
                  <Fold title={`Interested · ${interestedPlans.length + myMovieInterests.length}`}>
                  <section className="plan-group">
                    {interestedPlans.length === 0 && myMovieInterests.length === 0 ? <p className="hint">No movies marked Interested yet.</p> : null}
                    {interestedPlans.map((row) => (
                      <div className="plan-row" key={row.showing_id}>
                        <button
                          className="plan-main"
                          type="button"
                          onClick={() => {
                            focusShowingMonth(row.showing.show_date);
                            setTab("movies");
                            setSelectedSlug(row.movie.slug);
                            setSelectedShowing(row.showing_id);
                            setCalendarPrompt(false);
                          }}
                        >
                          <strong>{displayTitle(row.movie.title)}</strong>
                          <div className="muted">
                            {formatDay(row.showing.show_date)} · {row.showing.time_label} · Theater {row.showing.auditorium ?? "TBA"}
                            {row.showing.sold_out ? " · sold out" : ""}
                          </div>
                          {upcomingPlan(row) && planNeedsTicket(row.has_ticket) ? <span className="need-ticket">Need ticket</span> : null}
                        </button>
                        {featureAccess.attendance ? <AttendeeFaces rows={peopleFor(row.showing_id)} members={group.members} stats={group.stats} looks={group.looks} limit={4} onOpen={openMember} /> : null}
                        <div className="plan-calendar">
                          <a href={googleCalendarHref(row.movie, row.showing)} target="_blank" rel="noreferrer">
                            Google Calendar
                          </a>
                          <a href={appleCalendarHref(row.showing_id)} data-skip-leave="1">
                            Apple Calendar
                          </a>
                        </div>
                      </div>
                    ))}
                    {myMovieInterests.map((movie) => (
                      <button
                        className="plan-row"
                        type="button"
                        key={movie.slug}
                        onClick={() => {
                          setTab("movies");
                          setSelectedSlug(movie.slug);
                          setSelectedShowing("");
                          setCalendarPrompt(false);
                        }}
                      >
                        <strong>{displayTitle(movie.title)}</strong>
                        <div className="muted">Pick a showing</div>
                        <span className="need-ticket">Need ticket</span>
                      </button>
                    ))}
                  </section>
                  </Fold>
                  <Fold title={`Seen · ${mySeen.length}`}>
                  {mySeen.length === 0 ? <p className="hint">None yet.</p> : null}
                  {[...new Set(mySeen.map((row) => row.seen_year).filter(Boolean))].sort((a, b) => Number(b) - Number(a)).map((year) => (
                    <div key={String(year)}>
                      <button className="ghost" type="button" onClick={() => setSeenYearOpen(seenYearOpen === String(year) ? "" : String(year))}>
                        {year} · {mySeen.filter((row) => row.seen_year === year).length}
                      </button>
                      {seenYearOpen === String(year)
                        ? mySeen.filter((row) => row.seen_year === year).map((row) => (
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
                              <strong>{displayTitle(row.title || movies.find((movie) => movie.slug === row.movie_slug)?.title || row.movie_slug)}</strong>
                            </button>
                          ))
                        : null}
                    </div>
                  ))}
                  </Fold>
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
              ) : editing ? (
                <div className="profile-card stack edit-card">
                  <h3>Edit profile</h3>
                  <label className="label">
                    First name
                    <input value={name} onChange={(e) => setName(e.target.value)} maxLength={40} />
                  </label>
                  <label className="label">
                    Gamer tag
                    <input value={nickname} onChange={(e) => setNickname(e.target.value)} maxLength={40} />
                  </label>
                  <AvatarPicker
                    preview={{ ...profile, display_name: name || profile.display_name, first_name: name, avatar_emoji: emoji || null, avatar_color: color, avatar_photo: photoPreview || profile.avatar_photo }}
                    emoji={emoji}
                    color={color}
                    tag={nickname}
                    tagStyle={tagStyle}
                    photo={photoPreview || profile.avatar_photo || ""}
                    customLocked={(group?.shop?.credits ?? 0) < 50}
                    seenCount={group?.shop?.credits ?? 0}
                    owned={group?.shop?.owned ?? []}
                    seenMovies={group?.shop?.movies ?? []}
                    movieUnlocks={movieUnlocks}
                    points={group?.stats?.[profile.id]?.points ?? 0}
                    hideTag
                    onEmoji={setEmoji}
                    onColor={setColor}
                    onTag={setNickname}
                    onTagStyle={setTagStyle}
                    onPhoto={(file) => {
                      setPhotoFile(file);
                      if (!file) {
                        setPhotoPreview("");
                        if ((group?.shop?.credits ?? 0) >= 50) {
                          void api("/api/profile/avatar", { method: "DELETE" }).then(() => loadGroup()).catch((err) => setError(err.message));
                        }
                        return;
                      }
                      void compressPhoto(file).then((blob) => setPhotoPreview(URL.createObjectURL(blob))).catch((err) => setError(err.message));
                    }}
                  />
                  <label className="label">
                    <input type="checkbox" checked={couplesPass} onChange={(e) => setCouplesPass(e.target.checked)} /> Couples pass
                  </label>
                  <p className="hint">Save a couples pass if you use one. Extra movies that day then earn credit automatically.</p>
                  <label className="label">
                    Bio
                    <input value={bio} onChange={(e) => setBio(e.target.value)} maxLength={160} />
                  </label>
                  <label className="label">
                    Favorite genre
                    <select value={genre} onChange={(e) => setGenre(e.target.value)}>
                      <option value="">None</option>
                      {GENRES.map((item) => (
                        <option key={item} value={item}>
                          {item}
                        </option>
                      ))}
                    </select>
                  </label>
                  {error ? <p className="error">{error}</p> : null}
                  <button
                    className="primary"
                    type="button"
                    onClick={() =>
                      void createProfile()
                        .then(async () => {
                          if (group) await loadGroup();
                          replaceView({ ...currentView(), tab: "profile", dialog: "" });
                        })
                        .catch((err) => setError(err.message))
                    }
                  >
                    Save
                  </button>
                  <button className="ghost" type="button" onClick={() => replaceView({ ...currentView(), tab: "profile", dialog: "" })}>
                    Cancel
                  </button>
                </div>
              ) : (
                <>
                  <div className="profile-card">
                    <button
                      className="primary"
                      type="button"
                      onClick={() => {
                        setName(profile.first_name || profile.display_name);
                        setNickname(profile.nickname ?? "");
                        setTagStyle(profile.tag_style || "ticket");
                        setEmoji(profile.avatar_emoji ?? "");
                        setColor(profile.avatar_color);
                        setBio(profile.bio ?? "");
                        setGenre(profile.favorite_genre ?? "");
                        setCinemaSavant(profile.cinema_savant == null ? "" : profile.cinema_savant ? "yes" : "no");
                        setCouplesPass(Boolean(profile.couples_pass));
                        setPhotoFile(null);
                        setPhotoPreview("");
                        setEditing(true);
                      }}
                    >
                      Edit profile
                    </button>
                    <RankCard member={profile} stats={group?.stats?.[profile.id]} look={group?.looks?.[profile.id]} />
                    {featureAccess.seen && group?.shop?.progress ? (
                      <Fold title="Titles, emblems, and cards">
                      <div className="share-card stack">
                        <p className="hint">Watch movies to unlock rarer titles, emblems, and designs. Everything stays free.</p>
                        <EmblemPicker
                          username={actualName(profile)}
                          title={profile.nickname || group.looks?.[profile.id]?.title || prestigeFor(group.stats?.[profile.id]?.seen ?? 0).title}
                          emblem={group.looks?.[profile.id]?.emblem || "ticket"}
                          card={group.looks?.[profile.id]?.card || "ticket"}
                          points={group.stats?.[profile.id]?.points ?? 0}
                          seen={group.stats?.[profile.id]?.seen ?? group.shop.credits}
                          reviews={group.stats?.[profile.id]?.reviews ?? 0}
                          movies={group.shop.movies}
                          months={group.shop.months}
                          items={group.shop.progress}
                          equippedId={group.shop.equipped.emblem}
                          onEquip={(itemId) =>
                            void api("/api/shop", { method: "POST", body: JSON.stringify({ action: "equip-unlock", itemId }) })
                              .then(() => loadGroup())
                              .catch((err) => setError(err.message))
                          }
                        />
                        <strong>Monthly rewards</strong>
                        {MONTH_REWARDS.map((reward) => {
                          const count = group.shop?.months?.[reward.month || ""] ?? 0;
                          const need = reward.need ?? 3;
                          return (
                            <p className="hint" key={reward.id}>
                              {reward.name}: {Math.min(count, need)} of {need} movies in {monthRewardLabel(reward.month || "")}
                            </p>
                          );
                        })}
                        <strong>Calling cards</strong>
                        {group.shop.progress.filter((item) => item.slot === "card").map((item) => {
                          const movieName = item.movie ? movies.find((movie) => movie.slug === item.movie)?.title : "";
                          const locked = !progressUnlocked(item, group.shop?.credits ?? 0, new Set(group.shop?.movies ?? []), group.shop?.prestige ?? 0, group.shop?.months ?? {});
                          const equipped = group.shop?.equipped[item.slot] === item.id;
                          const design = designForCard(item.id);
                          return (
                            <div className="plan-row calling-card-row" key={item.id}>
                              {design ? <img className="calling-card-image compact" src={assetUrl(design.cardSrc)} alt="" /> : <span className={`calling-card-art ${cardClass(item.id)}`} aria-hidden="true" />}
                              <strong>{item.name}</strong>
                              <span className="muted">{locked ? progressHint(item, movieName ? unlockMovieName(movieName) : undefined) : equipped ? "Equipped" : "Unlocked"}</span>
                              <button
                                className="ghost"
                                type="button"
                                disabled={locked}
                                onClick={() =>
                                  void api("/api/shop", {
                                    method: "POST",
                                    body: JSON.stringify(equipped ? { action: "unequip", slot: item.slot } : { action: "equip-unlock", itemId: item.id }),
                                  })
                                    .then(() => loadGroup())
                                    .catch((err) => setError(err.message))
                                }
                              >
                                {equipped ? "Unequip" : "Equip"}
                              </button>
                            </div>
                          );
                        })}
                      </div>
                      </Fold>
                    ) : null}
                    <Fold title={`Seen movies · ${mySeen.length}`}>
                      {mySeen.length === 0 ? <p className="hint">None yet. Open a movie and mark it seen.</p> : null}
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
                          <strong>{displayTitle(row.title || movies.find((movie) => movie.slug === row.movie_slug)?.title || row.movie_slug)}</strong>
                          <span className="muted">{row.seen_year ?? ""}</span>
                        </button>
                      ))}
                    </Fold>
                    <Fold title="Connected accounts">
                    <ConnectedAccounts onChange={setConnections} googleLocked={!featureAccess.googleCalendar} />
                    </Fold>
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
                    {profile.ticket_guest ? (
                      <p className="hint">Ticket requests stay on the special invite page.</p>
                    ) : null}
                  </div>
                  <Fold title="Invite and login">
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
                  </Fold>
                  {featureAccess.seen && group?.shop ? (
                    <Fold title={`Unlocks · ${group.shop.points} pts`}>
                    <div className="share-card stack">
                      <p className="hint">Free unlocks earned by watching movies. Nothing here costs money.</p>
                      {(group.shop.items ?? SHOP_ITEMS).map((item) => {
                        const owned = group.shop?.owned.includes(item.id);
                        const equipped = group.shop?.equipped[item.slot] === item.id;
                        const locked = Boolean((item.seen && (group.shop?.credits ?? 0) < item.seen) || (item.movie && !(group.shop?.movies ?? []).includes(item.movie)));
                        return (
                          <div className="plan-row" key={item.id}>
                            <strong>{item.name}</strong>
                            <span className="muted">{locked ? "Locked" : `${item.cost} pts`}</span>
                            {!owned ? (
                              <button className="ghost" type="button" disabled={locked} onClick={() => void api<ShopState>("/api/shop", { method: "POST", body: JSON.stringify({ action: "buy", itemId: item.id }) }).then(() => loadGroup()).catch((err) => setError(err.message))}>
                                Buy
                              </button>
                            ) : (
                              <button className="ghost" type="button" onClick={() => void api<ShopState>("/api/shop", { method: "POST", body: JSON.stringify(equipped ? { action: "unequip", slot: item.slot } : { action: "equip", itemId: item.id }) }).then(() => loadGroup()).catch((err) => setError(err.message))}>
                                {equipped ? "Unequip" : "Equip"}
                              </button>
                            )}
                          </div>
                        );
                      })}
                      {(group.shop.credits ?? 0) >= 100 ? (
                        <>
                          <input value={customLabel} onChange={(e) => setCustomLabel(e.target.value)} placeholder="Custom title" maxLength={16} />
                          <div className="seat-actions">
                            <button className={customKind === "badge" ? "primary" : "ghost"} type="button" onClick={() => setCustomKind("badge")}>Badge</button>
                            <button className={customKind === "title" ? "primary" : "ghost"} type="button" onClick={() => setCustomKind("title")}>Title</button>
                          </div>
                          <button className="primary" type="button" onClick={() => void api<ShopState>("/api/shop", { method: "POST", body: JSON.stringify({ action: "custom", kind: customKind, label: customLabel, color: customColor, icon: customIcon }) }).then(() => loadGroup()).catch((err) => setError(err.message))}>
                            Save custom
                          </button>
                        </>
                      ) : (
                        <p className="hint">Custom unlocks at 100 movies</p>
                      )}
                    </div>
                    </Fold>
                  ) : null}
                </>
              )}
            </div>
          ) : null}
        </div>
      ) : null}

      {ready && showWelcome && !profile && !mustJoinShare ? (
        <div className="welcome-wrap">
          <div className="welcome stack welcome-first">
            <img src={assetUrl("/rot-community-cover.jpg")} alt="" />
            <h2>ROT Community</h2>
            <p className="hint">Sign in to an existing profile, join, or browse movies.</p>
            <label className="label">
              First name
              <input value={signFirst} onChange={(e) => setSignFirst(e.target.value)} placeholder="First name" />
            </label>
            <label className="label">
              Nickname, optional
              <input value={signNick} onChange={(e) => setSignNick(e.target.value)} placeholder="Nickname" />
            </label>
            <label className="label">
              Password
              <input type="password" value={signPassword} onChange={(e) => setSignPassword(e.target.value)} placeholder="Password" />
            </label>
            <button
              className="primary"
              type="button"
              onClick={() =>
                void api<{ profile: Profile }>("/api/profile/signin", {
                  method: "POST",
                  body: JSON.stringify({ firstName: signFirst, nickname: signNick, password: signPassword }),
                })
                  .then(async () => {
                    setSignPassword("");
                    const me = await api<{ featureAccess?: FeatureAccess }>("/api/me");
                    if (me.featureAccess) setFeatureAccess(me.featureAccess);
                    if (shareToken) await loadGroup();
                    else await openCommunity();
                    setShowWelcome(false);
                  })
                  .catch((err) => setError(err.message))
              }
            >
              Sign in
            </button>
            <button
              className="ghost"
              type="button"
              onClick={() => {
                try { sessionStorage.setItem("rot_launch_dismissed", "1"); } catch { /* ignore */ }
                setShowWelcome(false);
                setShowJoin(true);
              }}
            >
              Join
            </button>
            <button
              className="ghost"
              type="button"
              onClick={() => {
                try { sessionStorage.setItem("rot_launch_dismissed", "1"); } catch { /* ignore */ }
                setShowWelcome(false);
              }}
            >
              Browse movies
            </button>
            {error ? <p className="error">{error}</p> : null}
          </div>
        </div>
      ) : null}

      {factOpen ? (
        <div className="dialog-backdrop" role="dialog" aria-labelledby="seen-fact-title">
          <div className="welcome seen-fact stack">
            <h3 id="seen-fact-title">Answer a fact about this movie</h3>
            <p className="hint">{movies.find((movie) => movie.slug === factMovie)?.title || "This movie"}</p>
            {factChallenge ? <p className="seen-fact-prompt">{factChallenge.prompt}</p> : <p className="hint">Loading the question…</p>}
            {factChallenge && !factPassed ? (
              <div className="seen-fact-choices">
                {factChallenge.choices.map((choice) => (
                  <button
                    key={choice.id}
                    className={factChoice === choice.id ? "primary" : "ghost"}
                    type="button"
                    onClick={() => setFactChoice(choice.id)}
                  >
                    {choice.label}
                  </button>
                ))}
              </div>
            ) : null}
            {factHint ? <p className="seen-fact-hint" role="status">Hint: {factHint}</p> : null}
            {factNote ? <p className="hint" role="status">{factNote}</p> : null}
            {factPassed ? (
              <div className="seat-actions">
                <select value={seenYear} onChange={(e) => setSeenYear(Number(e.target.value))} aria-label="Year seen">
                  {Array.from({ length: 40 }, (_, index) => chicagoYear() - index).map((year) => (
                    <option key={year} value={year}>{year}</option>
                  ))}
                </select>
                <button className="primary" type="button" onClick={() => void setSeen(factMovie, true).catch((err) => setFactNote(err.message))}>
                  Save
                </button>
              </div>
            ) : (
              <button className="primary" type="button" disabled={!factChoice || factBusy} onClick={() => void submitSeenFact()}>
                Check answer
              </button>
            )}
            <button className="ghost" type="button" onClick={() => stepBack({ ...currentView(), dialog: "" })}>
              Close
            </button>
          </div>
        </div>
      ) : null}
      {showJoin && !mustJoinShare ? <div className="dialog-backdrop">{joinForm}</div> : null}

      {boxOpen && group && profile ? (
        <div className="box-office" role="dialog" aria-labelledby="box-office-title">
          {boxDone || (!boxItem && !boxBridge) ? (
            <div className="box-office-card stack">
              <h2 id="box-office-title">Ticket summary</h2>
              {boxResults.length === 0 ? <p className="hint">No movies in this visit.</p> : null}
              {boxResults.map((row) => (
                <p className="box-summary-row" key={`${row.group}-${row.showingId}`}>
                  <strong>{row.title}</strong>
                  <span>{row.group === "going" ? "Going" : "Interested"} · {row.when}</span>
                  <span>{row.skipped ? "Skipped" : row.seat ? `Seat ${row.seat}` : "Ticket saved"}</span>
                </p>
              ))}
              <button className="primary" type="button" onClick={() => stepBack({ ...currentView(), tab: "plans", dialog: "" })}>
                Done
              </button>
            </div>
          ) : boxBridge ? (
            <div className="box-office-card stack">
              <p className="box-group">Going</p>
              <h2 id="box-office-title">Going is finished</h2>
              <p className="box-when">Next: Interested</p>
              <p className="hint">The interested movies come next in this same visit.</p>
              <button className="primary" type="button" onClick={() => continueCounterGroup()}>
                Continue to Interested
              </button>
            </div>
          ) : boxItem && !boxShowing ? (
            <div className="box-office-card stack">
              <p className="box-group">Interested</p>
              <p className="hint">{boxIndex + 1} of {boxQueue.length}</p>
              <h2 id="box-office-title">{displayTitle(boxItem.movie.title)}</h2>
              <p className="box-when">Pick a showing</p>
              <div className="box-picks">
                {boxItem.movie.showings
                  .filter((showing) => !today || showing.show_date >= today)
                  .map((showing) => (
                    <button
                      className="ghost"
                      type="button"
                      key={showing.id}
                      onClick={() => {
                        setBoxPick(showing.id);
                        setSeatDraft("");
                      }}
                    >
                      {formatDay(showing.show_date)} · {showing.time_label}
                    </button>
                  ))}
              </div>
              <button
                className="ghost"
                type="button"
                onClick={() =>
                  advanceCounter({
                    showingId: boxItem.key,
                    title: displayTitle(boxItem.movie.title),
                    when: "No showing picked",
                    seat: "",
                    skipped: true,
                    group: "interested",
                  })
                }
              >
                Skip
              </button>
            </div>
          ) : boxItem && boxShowing ? (
            <div className="box-office-card stack">
              <p className="box-group">{boxItem.group === "going" ? "Going" : "Interested"}</p>
              <p className="hint">{boxIndex + 1} of {boxQueue.length}</p>
              {planNeedsTicket(boxItem.hasTicket) ? <p className="need-ticket">Need ticket</p> : null}
              <h2 id="box-office-title">{displayTitle(boxItem.movie.title)}</h2>
              <p className="box-when">{formatDay(boxShowing.show_date)}</p>
              <p className="box-when">{boxShowing.time_label} CT</p>
              <div className="box-people">
                {peopleFor(boxShowing.id).filter((row) => row.status === "going").length === 0 ? (
                  <p className="hint">No one else is marked going.</p>
                ) : (
                  peopleFor(boxShowing.id)
                    .filter((row) => row.status === "going")
                    .map((row) => (
                      <p className="box-person" key={row.profile_id}>
                        <MemberFace member={faceFor(group.members, row.profile_id, row.display_name)} size={36} emblem={group.looks?.[row.profile_id]?.emblem || "ticket"} card={group.looks?.[row.profile_id]?.card} rankEmblem={prestigeFor(group.stats?.[row.profile_id]?.seen ?? 0).emblem} compact />
                        <span>{row.seat ? `Seat ${row.seat}` : row.has_ticket ? "Ticket" : "Going"}</span>
                      </p>
                    ))
                )}
              </div>
              <label className="label">
                Your seat
                <input
                  value={seatDraft}
                  onChange={(e) => setSeatDraft(e.target.value)}
                  placeholder="H12"
                  maxLength={6}
                  autoCapitalize="characters"
                />
              </label>
              {error ? <p className="error">{error}</p> : null}
              <button
                className="primary"
                type="button"
                onClick={() =>
                  void (async () => {
                    if (boxItem.group === "interested") await markGoingQuiet(boxShowing.id);
                    await saveTicket(boxShowing.id, true, seatDraft);
                    advanceCounter({
                      showingId: boxShowing.id,
                      title: displayTitle(boxItem.movie.title),
                      when: `${formatDay(boxShowing.show_date)} · ${boxShowing.time_label}`,
                      seat: seatDraft.trim().toUpperCase(),
                      skipped: false,
                      group: boxItem.group,
                    });
                  })().catch((err) => setError(err.message))
                }
              >
                {boxIndex + 1 >= boxQueue.length ? "Save" : "Save and next"}
              </button>
              <button
                className="ghost"
                type="button"
                onClick={() =>
                  advanceCounter({
                    showingId: boxShowing.id,
                    title: displayTitle(boxItem.movie.title),
                    when: `${formatDay(boxShowing.show_date)} · ${boxShowing.time_label}`,
                    seat: "",
                    skipped: true,
                    group: boxItem.group,
                  })
                }
              >
                Skip
              </button>
            </div>
          ) : null}
        </div>
      ) : null}

      {calendarPrompt && !leavePrompt && !ticketPrompt && !boxOpen ? (
        <div className="dialog-backdrop" role="dialog" aria-labelledby="calendar-prompt-title">
          <div className="welcome stack">
            <h2 id="calendar-prompt-title">Add this showing to your calendar?</h2>
            <button
              className="primary"
              type="button"
              onClick={() => {
                const openCalendar = (href: string) => {
                  replaceView({ ...currentView(), dialog: "" });
                  window.open(href, "_blank", "noopener,noreferrer");
                };
                if (selectedMovie && activeShowing) {
                  openCalendar(googleCalendarHref(selectedMovie, activeShowing));
                  return;
                }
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
              Google Calendar
            </button>
            {selectedShowing ? (
              <a
                className="ghost calendar-apple"
                href={appleCalendarHref(selectedShowing)}
                data-skip-leave="1"
                onClick={() => replaceView({ ...currentView(), dialog: "" })}
              >
                Apple Calendar
              </a>
            ) : null}
            <button className="ghost" type="button" onClick={() => replaceView({ ...currentView(), dialog: "" })}>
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
              <button className="ghost" type="button" onClick={() => replaceView({ ...currentView(), dialog: "" })}>
                Stay here
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {ready && !mustJoinShare && !(showWelcome && !profile) ? (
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
              onClick={() => openTab(id)}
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
      <CelebrationFx celebration={celebration} onDismiss={() => setCelebration(null)} />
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
