alter table attendance add column if not exists joined_at timestamptz;

update attendance set joined_at = updated_at where joined_at is null;

alter table activity_credits add column if not exists points integer;
alter table activity_credits add column if not exists reversed_at timestamptz;
alter table activity_credits add column if not exists showing_id text;
alter table activity_credits add column if not exists grandfathered boolean not null default false;

update activity_credits
set points = case kind
  when 'seen' then 10
  when 'review' then 6
  when 'award' then 3
  when 'recommend' then 2
  when 'together' then 1
  else 0
end
where points is null;

update activity_credits set grandfathered = true where points is not null;

create table if not exists together_confirms (
  group_id text not null references groups(id),
  showing_id text not null references showings(id),
  profile_id text not null references profiles(id),
  companion_id text not null references profiles(id),
  created_at timestamptz not null default now(),
  primary key (group_id, showing_id, profile_id, companion_id)
);
