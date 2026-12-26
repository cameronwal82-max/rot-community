alter table profiles add column if not exists letterboxd_username text;

create table if not exists google_connections (
  profile_id text primary key references profiles(id),
  access_token_enc text not null,
  refresh_token_enc text,
  token_expires_at timestamptz,
  calendar_id text,
  calendar_summary text,
  connected_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists google_events (
  profile_id text not null references profiles(id),
  showing_id text not null references showings(id),
  calendar_id text not null,
  event_id text not null,
  created_at timestamptz not null default now(),
  primary key (profile_id, showing_id, calendar_id)
);

create table if not exists oauth_states (
  state text primary key,
  profile_id text not null references profiles(id),
  created_at timestamptz not null default now()
);
