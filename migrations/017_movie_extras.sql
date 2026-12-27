create table if not exists shop_generated (
  id text primary key,
  slot text not null,
  name text not null,
  cost integer not null,
  movie_slug text,
  seen_count integer,
  created_at timestamptz not null default now()
);

create table if not exists tag_suggestions (
  tag text primary key,
  movie_slug text,
  created_at timestamptz not null default now()
);
