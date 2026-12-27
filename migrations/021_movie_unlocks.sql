create table if not exists movie_unlocks (
  slug text primary key,
  title text not null,
  avatar_name text not null,
  tag text not null,
  motif text not null,
  card_name text not null,
  updated_at timestamptz not null default now()
);
