alter table watched add column if not exists seen_year integer;
update watched
set seen_year = cast(extract(year from (created_at at time zone 'America/Chicago')) as integer)
where seen_year is null;
