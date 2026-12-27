create table if not exists chat_reads (
  profile_id text not null references profiles(id),
  group_id text not null references groups(id),
  conversation text not null,
  last_read_at timestamptz not null default now(),
  primary key (profile_id, group_id, conversation)
);
