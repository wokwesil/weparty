import "server-only";
import { sql } from "../db";
import { randomEventCode } from "../security";
import type { EventRow } from "./events";
import type { GuestRow } from "./guests";

/**
 * Guests inviting friends. Each guest gets a personal link to the same party
 * (/e/<party>?f=<their code>), so the owner dashboard can show how many
 * friends scanned it, joined from it and picked songs.
 */
export const SHARE_CODE = /^[a-z0-9]{6,12}$/;

/** The guest's personal invite code, made the first time they share. */
export async function shareCodeFor(guest: GuestRow): Promise<string> {
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      const [row] = await sql<{ share_code: string }[]>`
        update guests set share_code = coalesce(share_code, ${randomEventCode(8)})
        where id = ${guest.id} returning share_code`;
      return row.share_code;
    } catch (e: unknown) {
      if ((e as { code?: string }).code !== "23505") throw e; // that code is taken: try another
    }
  }
  throw new Error("Could not create a share code");
}

/** The guest behind an invite code, if they are still at this party. */
export async function findSharer(eventId: string, code: unknown) {
  if (typeof code !== "string" || !SHARE_CODE.test(code)) return null;
  const [g] = await sql<{ id: string; instagram: string }[]>`
    select id, instagram_username as instagram from guests
    where share_code = ${code} and event_id = ${eventId} and not is_blocked`;
  return g ?? null;
}

export async function recordShare(event: EventRow, guest: GuestRow, kind: "open" | "sent") {
  await sql`insert into share_events (event_id, guest_id, kind) values (${event.id}, ${guest.id}, ${kind})`;
}

/** A friend's phone opened an invite link. Counted once per phone, per sharer. */
export async function recordScan(eventId: string, code: unknown, device: string | null) {
  if (!device) return;
  const sharer = await findSharer(eventId, code);
  if (!sharer) return;
  await sql`
    insert into share_events (event_id, guest_id, kind, device_id) values (${eventId}, ${sharer.id}, 'scan', ${device})
    on conflict do nothing`;
}

const SHARE_DAYS = 30;
/** A live party this old with nobody in it is worth a nudge, and this old is past helping. */
const QUIET_AFTER_HOURS = 2;
const QUIET_UNTIL_DAYS = 60;

/** Sharing numbers for the owner dashboard. */
export async function getShareStats() {
  const since = sql`now() - make_interval(days => ${SHARE_DAYS})`;
  const [totals] = await sql<{ shared: number; scanned: number; joined: number; picked: number }[]>`
    select
      (select count(*)::int from share_events where kind in ('open','sent') and created_at >= ${since}) as shared,
      (select count(*)::int from share_events where kind = 'scan' and created_at >= ${since}) as scanned,
      (select count(*)::int from guests where invited_by is not null and created_at >= ${since}) as joined,
      (select count(*)::int from guests g where g.invited_by is not null and g.created_at >= ${since}
         and exists (select 1 from song_requests r where r.guest_id = g.id)) as picked`;
  const sharers = await sql<{ name: string; instagram: string; friends: number }[]>`
    select min(s.display_name) as name, s.instagram_username as instagram, count(*)::int as friends
    from guests g join guests s on s.id = g.invited_by
    where g.created_at >= ${since}
    group by s.instagram_username order by friends desc, instagram limit 5`;
  return { days: SHARE_DAYS, ...totals, sharers: [...sharers] };
}

/** Hosts who made a party that nobody has joined, so the owner can reach out. */
export async function getQuietParties() {
  const rows = await sql<{ code: string; name: string; created_at: Date; host: string; email: string }[]>`
    select e.code, e.name, e.created_at, h.display_name as host, h.email
    from events e join hosts h on h.id = e.created_by
    where e.status = 'live' and not h.is_platform_admin
      and e.created_at < now() - make_interval(hours => ${QUIET_AFTER_HOURS})
      and e.created_at > now() - make_interval(days => ${QUIET_UNTIL_DAYS})
      and not exists (select 1 from guests g where g.event_id = e.id)
    order by e.created_at desc limit 20`;
  return rows.map((r) => ({ code: r.code, name: r.name, host: r.host, email: r.email, createdAt: r.created_at.toISOString() }));
}
