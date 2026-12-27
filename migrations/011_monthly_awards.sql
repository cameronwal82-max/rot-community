create table if not exists recommendation_votes (
  recommendation_id text not null references recommendations(id),
  profile_id text not null references profiles(id),
  month text not null,
  created_at timestamptz not null default now(),
  primary key (recommendation_id, profile_id, month)
);

create table if not exists monthly_awards (
  group_id text not null references groups(id),
  month text not null,
  recommendation_id text,
  movie_slug text,
  title text not null,
  recommender_id text,
  recommender_name text not null,
  vote_count integer not null,
  awarded_at timestamptz not null default now(),
  primary key (group_id, month)
);
