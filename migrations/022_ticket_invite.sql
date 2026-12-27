alter table profiles add column if not exists ticket_guest boolean not null default false;

alter table ticket_requests add column if not exists admin_seen_at timestamptz;
