create table if not exists movie_interest (
  group_id text not null references groups(id),
  profile_id text not null references profiles(id),
  movie_slug text not null references movies(slug),
  updated_at timestamptz not null default now(),
  primary key (group_id, profile_id, movie_slug)
);
