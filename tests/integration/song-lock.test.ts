/**
 * 10-song lock without DJ Mode: the host lines up an opening set before
 * guests arrive and it stays in order. Run with: TEST_DATABASE_URL=postgres://... npm test
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const url = process.env.TEST_DATABASE_URL;
const d = url ? describe : describe.skip;
process.env.DATABASE_URL = url ?? "";

type Mods = {
  sql: typeof import("../../src/lib/db").sql;
  hosts: typeof import("../../src/lib/services/hosts");
  events: typeof import("../../src/lib/services/events");
  guests: typeof import("../../src/lib/services/guests");
  queue: typeof import("../../src/lib/services/queue");
};
let m: Mods;
const song = (n: number) => ({ appleId: `lk-${n}`, title: `[TEST] Lock Song ${n}`, artist: `[TEST] Artist ${n}` });

d("10-song lock (database)", () => {
  let hostId: string;
  let orgId: string;
  let eventId: string;
  const ev = async () => (await m.events.getEventById(eventId))!;
  const snap = async () => m.queue.getSnapshot(await ev());

  beforeAll(async () => {
    m = {
      sql: (await import("../../src/lib/db")).sql,
      hosts: await import("../../src/lib/services/hosts"),
      events: await import("../../src/lib/services/events"),
      guests: await import("../../src/lib/services/guests"),
      queue: await import("../../src/lib/services/queue"),
    };
    hostId = await m.hosts.signupHost({ email: `lock-${Date.now()}@test.weparty`, password: "correct horse", displayName: "Lock Test" });
    orgId = (await m.hosts.getHostAccount(hostId))!.orgs[0].id;
    eventId = await m.events.createEvent(hostId, orgId, { name: "[TEST] Lock Night" });
  });

  afterAll(async () => {
    if (eventId) await m.sql`delete from events where id = ${eventId}`;
    if (hostId) await m.sql`delete from hosts where id = ${hostId}`;
    if (orgId) await m.sql`delete from organizations where id = ${orgId}`;
    await m.sql.end();
  });

  it("keeps the host's 10 pre-loaded songs in order, guest picks go after", async () => {
    await m.events.updateSettings(hostId, eventId, { lockCount: 10 });
    expect((await ev()).settings).toMatchObject({ djMode: false, lockCount: 10 });
    for (let n = 1; n <= 10; n++) await m.queue.hostAddSong(hostId, eventId, song(n));
    let s = await snap();
    const opening = s.queue.map((q) => q.appleSongId);
    expect(opening).toEqual(Array.from({ length: 10 }, (_, i) => `lk-${i + 1}`));
    expect(s.queue.every((q) => q.locked)).toBe(true);
    expect(s.event.lockCount).toBe(10);

    // Guests arrive, pick songs and heart them: the opening set doesn't move.
    const ana = (await m.guests.registerGuest(await ev(), { displayName: "ana", instagram: "ana.lock" })).guest;
    const ben = (await m.guests.registerGuest(await ev(), { displayName: "ben", instagram: "ben.lock" })).guest;
    await m.queue.submitSongs(await ev(), ana, [song(50)]);
    const guestSong = (await snap()).queue.find((q) => q.appleSongId === "lk-50")!;
    await m.queue.setVote(await ev(), ben, guestSong.id, true);
    s = await snap();
    expect(s.queue.slice(0, 10).map((q) => q.appleSongId)).toEqual(opening);
    expect(s.queue[10].appleSongId).toBe("lk-50");
  });

  it("before the party the most-picked song climbs; once it starts, repeats are already picked", async () => {
    const id = await m.events.createEvent(hostId, orgId, { name: "[TEST] Pre-party", startsAt: new Date(Date.now() + 86400_000).toISOString() });
    try {
      const e = async () => (await m.events.getEventById(id))!;
      const order = async () => (await m.queue.getSnapshot(await e())).queue;
      await m.events.updateSettings(hostId, id, { lockCount: 3 });
      const guests = [];
      for (let i = 0; i < 6; i++) guests.push((await m.guests.registerGuest(await e(), { displayName: `g${i}`, instagram: `early.g${i}` })).guest);
      for (let i = 0; i < 4; i++) await m.queue.submitSongs(await e(), guests[i], [song(100 + i)]);
      // The last song in gets picked by 3 more people. The same person again doesn't count twice.
      for (const g of [guests[0], guests[1], guests[4], guests[4]]) await m.queue.submitSongs(await e(), g, [song(103)]);
      let q = await order();
      expect(q[0]).toMatchObject({ appleSongId: "lk-103", requests: 4 });
      expect(q.some((x) => x.locked)).toBe(false);

      // Start time passes: order holds, repeats are turned away, new songs are welcome.
      await m.sql`update events set starts_at = now() - interval '1 minute' where id = ${id}`;
      await expect(m.queue.submitSongs(await e(), guests[5], [song(103)])).rejects.toThrow(/already picked/);
      await m.queue.setVote(await e(), guests[5], q[0].id, true);
      await m.queue.submitSongs(await e(), guests[5], [song(200)]);
      q = await order();
      expect(q[0]).toMatchObject({ appleSongId: "lk-103", requests: 4, votes: 1 });
      expect(q.slice(0, 3).every((x) => x.locked)).toBe(true);
      await m.queue.hostQueueAction(hostId, id, { type: "next" });
      await m.queue.hostQueueAction(hostId, id, { type: "next" });
      await expect(m.queue.submitSongs(await e(), guests[5], [song(103)])).rejects.toThrow(/already had its turn/);
    } finally {
      await m.sql`delete from events where id = ${id}`;
    }
  });

  it("vibe vote: host switch, one vote each, never before the party, fresh each time", async () => {
    const { setVibeVote } = await import("../../src/lib/services/vibeVote");
    const id = await m.events.createEvent(hostId, orgId, { name: "[TEST] Vibe vote", startsAt: new Date(Date.now() + 86400_000).toISOString() });
    try {
      const e = async () => (await m.events.getEventById(id))!;
      const vote = async () => (await m.queue.getSnapshot(await e())).vibeVote;
      const ga = (await m.guests.registerGuest(await e(), { displayName: "a", instagram: "vote.a" })).guest;
      const gb = (await m.guests.registerGuest(await e(), { displayName: "b", instagram: "vote.b" })).guest;
      await m.events.updateSettings(hostId, id, { vibeVote: true });
      expect(await vote()).toBeNull();
      await expect(setVibeVote(await e(), ga, "rnb")).rejects.toThrow(/isn't open/);
      await m.sql`update events set starts_at = now() - interval '1 minute', version = version + 1 where id = ${id}`;
      await setVibeVote(await e(), ga, "rnb");
      await setVibeVote(await e(), ga, "go-go");
      await setVibeVote(await e(), gb, "go-go");
      expect(await vote()).toEqual({ results: [{ id: "go-go", votes: 2 }], total: 2 });
      await expect(setVibeVote(await e(), ga, "polka")).rejects.toThrow(/Pick one/);
      await m.events.updateSettings(hostId, id, { vibeVote: false });
      expect(await vote()).toBeNull();
      await m.events.updateSettings(hostId, id, { vibeVote: true });
      expect(await vote()).toEqual({ results: [], total: 0 });
    } finally {
      await m.sql`delete from events where id = ${id}`;
    }
  });

  it("caps the lock at 10", async () => {
    const out = await m.events.updateSettings(hostId, eventId, { lockCount: 25 });
    expect(out.lockCount).toBe(10);
  });
});
