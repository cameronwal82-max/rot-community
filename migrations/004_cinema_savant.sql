alter table profiles add column if not exists cinema_savant boolean;

create table if not exists ticket_requests (
  id text primary key,
  requester_id text not null references profiles(id),
  showing_id text references showings(id),
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists ticket_requests_requester_idx on ticket_requests (requester_id, created_at);

create table if not exists ticket_messages (
  id text primary key,
  request_id text not null references ticket_requests(id),
  sender_id text not null references profiles(id),
  body text not null,
  created_at timestamptz not null default now()
);

create index if not exists ticket_messages_request_idx on ticket_messages (request_id, created_at);
