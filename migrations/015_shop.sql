create table if not exists seen_credits (
  profile_id text not null references profiles(id),
  movie_slug text not null,
  created_at timestamptz not null default now(),
  primary key (profile_id, movie_slug)
);

insert into seen_credits (profile_id, movie_slug)
select distinct profile_id, movie_slug from watched
on conflict do nothing;

create table if not exists shop_owned (
  profile_id text not null references profiles(id),
  item_id text not null,
  bought_at timestamptz not null default now(),
  primary key (profile_id, item_id)
);

create table if not exists shop_equipped (
  profile_id text not null references profiles(id),
  slot text not null,
  item_id text not null,
  primary key (profile_id, slot)
);

create table if not exists shop_custom (
  profile_id text primary key references profiles(id),
  kind text not null,
  label text not null,
  color text not null,
  icon text not null,
  updated_at timestamptz not null default now()
);
