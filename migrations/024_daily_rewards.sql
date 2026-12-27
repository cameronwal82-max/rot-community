alter table profiles add column if not exists couples_pass boolean not null default false;

create table if not exists daily_reward_claims (
  profile_id text not null references profiles(id),
  show_date text not null,
  movie_slug text not null,
  showing_id text not null,
  claim_kind text not null,
  created_at timestamptz not null default now(),
  primary key (profile_id, show_date, movie_slug)
);

create unique index if not exists daily_reward_first_idx
  on daily_reward_claims (profile_id, show_date)
  where claim_kind = 'first';

create table if not exists extra_movie_requests (
  id text primary key,
  profile_id text not null references profiles(id),
  group_id text not null references groups(id),
  movie_slug text not null,
  showing_id text not null,
  show_date text not null,
  reason text not null default 'full_price',
  status text not null default 'pending',
  created_at timestamptz not null default now(),
  decided_at timestamptz,
  unique (profile_id, movie_slug)
);

create index if not exists extra_movie_requests_status_idx
  on extra_movie_requests (status, created_at);
