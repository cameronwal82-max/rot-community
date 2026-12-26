create table if not exists watched (
  group_id text not null references groups(id),
  profile_id text not null references profiles(id),
  movie_slug text not null references movies(slug),
  created_at timestamptz not null default now(),
  primary key (group_id, profile_id, movie_slug)
);

create table if not exists recommendations (
  id text primary key,
  group_id text not null references groups(id),
  profile_id text not null references profiles(id),
  movie_slug text references movies(slug),
  title text not null,
  note text,
  created_at timestamptz not null default now()
);

create index if not exists recommendations_group_idx on recommendations (group_id, created_at);
