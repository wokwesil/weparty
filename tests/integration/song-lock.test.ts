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

  it("before the party, the first guest picks lock in as the opening playlist", async () => {
    const id = await m.events.createEvent(hostId, orgId, { name: "[TEST] Pre-party", startsAt: new Date(Date.now() + 86400_000).toISOString() });
    try {
      const e = async () => (await m.events.getEventById(id))!;
      await m.events.updateSettings(hostId, id, { lockCount: 3 });
      const guests = [];
      for (let i = 0; i < 4; i++) guests.push((await m.guests.registerGuest(await e(), { displayName: `g${i}`, instagram: `early.g${i}` })).guest);
      for (let i = 0; i < 4; i++) await m.queue.submitSongs(await e(), guests[i], [song(100 + i)]);
      // Everyone hearts the 4th song, but the first 3 are locked in.
      for (let i = 0; i < 3; i++) {
        const last = (await m.queue.getSnapshot(await e())).queue.find((q) => q.appleSongId === "lk-103")!;
        await m.queue.setVote(await e(), guests[i], last.id, true);
      }
      const q = (await m.queue.getSnapshot(await e())).queue;
      expect(q.map((x) => x.appleSongId)).toEqual(["lk-100", "lk-101", "lk-102", "lk-103"]);
      expect(q.slice(0, 3).every((x) => x.locked)).toBe(true);
    } finally {
      await m.sql`delete from events where id = ${id}`;
    }
  });

  it("caps the lock at 10", async () => {
    const out = await m.events.updateSettings(hostId, eventId, { lockCount: 25 });
    expect(out.lockCount).toBe(10);
  });
});
