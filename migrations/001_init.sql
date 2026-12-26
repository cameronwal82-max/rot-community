create table if not exists profiles (
  id text primary key,
  display_name text not null,
  avatar_emoji text,
  avatar_color text not null default '#8b1e2d',
  token_hash text not null unique,
  restore_hash text unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists groups (
  id text primary key,
  name text not null,
  share_token text not null unique,
  created_by text references profiles(id),
  created_at timestamptz not null default now()
);

create table if not exists group_members (
  group_id text not null references groups(id),
  profile_id text not null references profiles(id),
  joined_at timestamptz not null default now(),
  primary key (group_id, profile_id)
);

create table if not exists movies (
  slug text primary key,
  title text not null,
  link text,
  runtime integer,
  rating text,
  description text,
  poster_url text,
  letterboxd_url text,
  baseline boolean not null default false,
  first_seen_at timestamptz not null default now(),
  details_fetched_at timestamptz,
  updated_at timestamptz not null default now()
);

create table if not exists showings (
  id text primary key,
  movie_slug text not null references movies(slug),
  show_date date not null,
  time_label text not null,
  auditorium text,
  sold_out boolean not null default false,
  ticket_url text,
  start_local text not null,
  end_local text,
  baseline boolean not null default false,
  first_seen_at timestamptz not null default now(),
  active boolean not null default true,
  updated_at timestamptz not null default now()
);

create index if not exists showings_date_idx on showings (show_date, start_local);
create index if not exists showings_movie_idx on showings (movie_slug);

create table if not exists attendance (
  group_id text not null references groups(id),
  showing_id text not null references showings(id),
  profile_id text not null references profiles(id),
  status text not null check (status in ('going', 'interested')),
  updated_at timestamptz not null default now(),
  primary key (group_id, showing_id, profile_id)
);

create table if not exists messages (
  id text primary key,
  group_id text not null references groups(id),
  sender_id text not null references profiles(id),
  recipient_id text references profiles(id),
  body text not null,
  created_at timestamptz not null default now()
);

create index if not exists messages_group_idx on messages (group_id, created_at);
create index if not exists messages_dm_idx on messages (group_id, sender_id, recipient_id, created_at);

create table if not exists app_meta (
  key text primary key,
  value text not null,
  updated_at timestamptz not null default now()
);
