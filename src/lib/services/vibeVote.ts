import "server-only";
import { sql } from "../db";
import { badRequest, forbidden } from "../errors";
import { normalizeSettings } from "../ranking";
import { notifyEventChanged } from "../realtime";
import type { VibeVoteResults } from "../types";
import { getVibe } from "../vibes";
import { isPreParty, type EventRow } from "./events";
import type { GuestRow } from "./guests";

/** Open for guests: the host has it on and the party isn't still waiting for its start time. */
export const vibeVoteOpen = (e: EventRow) => e.status === "live" && normalizeSettings(e.settings).vibeVote && !isPreParty(e);

export async function vibeVoteResults(event: EventRow): Promise<VibeVoteResults | null> {
  if (!vibeVoteOpen(event)) return null;
  const rows = await sql<{ vibe_id: string; n: number }[]>`
    select v.vibe_id, count(*)::int as n from vibe_votes v join guests g on g.id = v.guest_id
    where v.event_id = ${event.id} and not g.is_blocked
    group by v.vibe_id order by n desc, min(v.created_at)`;
  const results = rows.filter((r) => getVibe(r.vibe_id)).map((r) => ({ id: r.vibe_id, votes: r.n }));
  return { results, total: results.reduce((t, r) => t + r.votes, 0) };
}

export async function myVibeVote(guestId: string): Promise<string | null> {
  const [r] = await sql<{ vibe_id: string }[]>`select vibe_id from vibe_votes where guest_id = ${guestId}`;
  return r?.vibe_id ?? null;
}

export async function setVibeVote(event: EventRow, guest: GuestRow, vibe: string | null) {
  if (!vibeVoteOpen(event)) throw forbidden("The vibe vote isn't open right now.");
  if (vibe === null) {
    await sql`delete from vibe_votes where guest_id = ${guest.id}`;
  } else {
    if (!getVibe(vibe)) throw badRequest("Pick one of the vibes.");
    await sql`insert into vibe_votes (event_id, guest_id, vibe_id) values (${event.id}, ${guest.id}, ${vibe})
              on conflict (guest_id) do update set vibe_id = excluded.vibe_id, created_at = now()`;
  }
  await notifyEventChanged(event.id, "votes");
  return { vibe };
}
