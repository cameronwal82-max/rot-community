create table if not exists co_admins (
  id text primary key,
  label text not null,
  created_at timestamptz not null default now(),
  revoked_at timestamptz
);

create table if not exists co_admin_invites (
  id text primary key,
  co_admin_id text not null references co_admins(id),
  token_hash text not null unique,
  created_at timestamptz not null default now(),
  used_at timestamptz,
  revoked_at timestamptz
);

create table if not exists staff_sessions (
  token_hash text primary key,
  role text not null check (role in ('admin', 'coadmin')),
  co_admin_id text references co_admins(id),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);
