-- Guests share the party with their own QR code / link, and we can see which
-- friends came from it.
--
-- Plain English:
--   * guests.share_code: the short code in a guest's personal invite link
--     (/e/<party>?f=<share_code>). Made the first time they tap Share.
--   * guests.invited_by: the guest whose link this person joined from.
--   * share_events: one row each time a QR is opened, a link is sent, or a
--     friend's phone opens the link (counted once per phone, per sharer).
--   * Same security model as before: RLS on, no public policies.
-- Safe to run more than once. (0006 is used by the party lobby update.)

alter table guests add column if not exists share_code text check (share_code ~ '^[a-z0-9]{6,12}$');
create unique index if not exists guests_share_code_uq on guests (share_code) where share_code is not null;
alter table guests add column if not exists invited_by uuid references guests(id) on delete set null;
create index if not exists guests_invited_by_idx on guests (invited_by) where invited_by is not null;

create table if not exists share_events (
  id         bigint generated always as identity primary key,
  event_id   uuid not null references events(id) on delete cascade,
  guest_id   uuid references guests(id) on delete set null,
  kind       text not null check (kind in ('open','sent','scan')),
  device_id  text check (device_id ~ '^[A-Za-z0-9_-]{8,64}$'),
  created_at timestamptz not null default now()
);
create index if not exists share_events_created_idx on share_events (created_at desc);
create unique index if not exists share_events_scan_uq on share_events (guest_id, device_id) where kind = 'scan';
alter table share_events enable row level security;

insert into schema_migrations (version) values ('0007_guest_shares') on conflict do nothing;
