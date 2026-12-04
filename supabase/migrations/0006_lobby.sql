-- Party lobby looks + Upcoming Parties.
-- The look itself (theme, colours, message, "list on Upcoming Parties") is
-- saved in events.settings.lobby, so it needs no columns. This adds the
-- host's party flyer (resized on the phone before upload) and an index for
-- the public Upcoming Parties page.

alter table events add column if not exists cover_version integer not null default 0;

create table if not exists event_covers (
  event_id   uuid primary key references events(id) on delete cascade,
  mime       text not null check (mime in ('image/jpeg','image/png','image/webp')),
  data       bytea not null check (octet_length(data) <= 1000000),
  updated_at timestamptz not null default now()
);

alter table event_covers enable row level security;

create index if not exists events_listed_idx on events (starts_at)
  where (settings -> 'lobby' ->> 'listed') = 'true';

do $$
begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    execute 'revoke all on all tables in schema public from anon';
  end if;
  if exists (select 1 from pg_roles where rolname = 'authenticated') then
    execute 'revoke all on all tables in schema public from authenticated';
  end if;
end $$;
