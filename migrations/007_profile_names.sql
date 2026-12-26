alter table profiles add column if not exists first_name text;
alter table profiles add column if not exists nickname text;
update profiles set first_name = display_name where first_name is null;
