create table if not exists movie_reviews (
  group_id text not null references groups(id),
  profile_id text not null references profiles(id),
  movie_slug text not null references movies(slug),
  stars integer not null,
  body text not null default '',
  updated_at timestamptz not null default now(),
  primary key (group_id, profile_id, movie_slug)
);

create table if not exists activity_credits (
  profile_id text not null references profiles(id),
  kind text not null,
  movie_key text not null,
  created_at timestamptz not null default now(),
  primary key (profile_id, kind, movie_key)
);

insert into activity_credits (profile_id, kind, movie_key)
select distinct profile_id, 'seen', movie_slug from watched
on conflict do nothing;

insert into activity_credits (profile_id, kind, movie_key)
select distinct profile_id, 'recommend', coalesce(movie_slug, title) from recommendations
on conflict do nothing;

insert into activity_credits (profile_id, kind, movie_key)
select recommender_id, 'award', month from monthly_awards
where recommender_id is not null
on conflict do nothing;

insert into activity_credits (profile_id, kind, movie_key)
select distinct a.profile_id, 'together', s.movie_slug
from attendance a
join showings s on s.id = a.showing_id
where a.status = 'going'
  and (
    select count(*) from attendance b
    where b.group_id = a.group_id and b.showing_id = a.showing_id and b.status = 'going'
  ) >= 2
on conflict do nothing;
