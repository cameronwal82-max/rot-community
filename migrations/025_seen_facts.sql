create table if not exists seen_fact_challenges (
  id text primary key,
  profile_id text not null,
  movie_slug text not null,
  prompt text not null,
  choices_json text not null,
  correct_id text not null,
  created_at timestamptz not null default now(),
  solved_at timestamptz
);

create index if not exists seen_fact_challenges_member_idx
  on seen_fact_challenges (profile_id, movie_slug, created_at);

create table if not exists seen_fact_attempts (
  profile_id text not null,
  movie_slug text not null,
  wrong_count integer not null default 0,
  last_attempt_at timestamptz,
  locked_until timestamptz,
  primary key (profile_id, movie_slug)
);

create table if not exists movie_fact_cache (
  movie_slug text primary key,
  prompt text not null,
  correct text not null,
  wrong_json text not null,
  source text not null,
  updated_at timestamptz not null default now()
);
