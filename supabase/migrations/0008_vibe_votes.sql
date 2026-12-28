-- "What do you want to hear more of?": guests vote for a vibe during the party.
-- One current vote per guest; the host turns the vote on and off.
-- Same security model as before: RLS on, no public policies.
-- Safe to run more than once.
create table if not exists vibe_votes (
  event_id   uuid not null references events(id) on delete cascade,
  guest_id   uuid primary key references guests(id) on delete cascade,
  vibe_id    text not null check (char_length(vibe_id) between 1 and 40),
  created_at timestamptz not null default now()
);
create index if not exists vibe_votes_event_idx on vibe_votes (event_id);
alter table vibe_votes enable row level security;

insert into schema_migrations (version) values ('0008_vibe_votes') on conflict do nothing;
