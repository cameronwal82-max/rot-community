alter table watched add column if not exists seen_year integer;
update watched
set seen_year = cast(substr(created_at, 1, 4) as integer)
where seen_year is null;
