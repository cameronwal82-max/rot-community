alter table profiles add column if not exists password_hash text;
alter table profiles add column if not exists login_key text;
create unique index if not exists profiles_login_key_idx on profiles (login_key) where password_hash is not null and login_key is not null;
