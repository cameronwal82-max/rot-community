alter table profiles add column if not exists tag_style text;
update profiles set tag_style = 'ticket' where tag_style is null or tag_style = '';
