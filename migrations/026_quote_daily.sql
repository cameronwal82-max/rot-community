create table if not exists quote_daily (
  profile_id text not null references profiles(id),
  quote_date text not null,
  quote_id text not null,
  guesses integer not null default 0,
  solved boolean not null default false,
  revealed boolean not null default false,
  awarded boolean not null default false,
  last_choice text,
  updated_at timestamptz not null default now(),
  primary key (profile_id, quote_date)
);
