/**
 * Guests sharing their QR code, and the "nobody joined" alert.
 * Run with: TEST_DATABASE_URL=postgres://... npm test
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const url = process.env.TEST_DATABASE_URL;
const d = url ? describe : describe.skip;
process.env.DATABASE_URL = url ?? "";

d("sharing (database)", () => {
  let sql: typeof import("../../src/lib/db").sql;
  let hosts: typeof import("../../src/lib/services/hosts");
  let events: typeof import("../../src/lib/services/events");
  let guests: typeof import("../../src/lib/services/guests");
  let shares: typeof import("../../src/lib/services/shares");
  let analytics: typeof import("../../src/lib/services/analytics");
  let hostId: string;
  let orgId: string;
  let a: string;
  let b: string;
  const stamp = Date.now().toString(36);

  beforeAll(async () => {
    sql = (await import("../../src/lib/db")).sql;
    hosts = await import("../../src/lib/services/hosts");
    events = await import("../../src/lib/services/events");
    guests = await import("../../src/lib/services/guests");
    shares = await import("../../src/lib/services/shares");
    analytics = await import("../../src/lib/services/analytics");
    hostId = await hosts.signupHost({ email: `share-${stamp}@test.weparty`, password: "correct horse", displayName: "Share Host" });
    orgId = (await hosts.getHostAccount(hostId))!.orgs[0].id;
    a = await events.createEvent(hostId, orgId, { name: "[TEST] Share A" });
    b = await events.createEvent(hostId, orgId, { name: "[TEST] Share B" });
  });
  afterAll(async () => {
    await sql`delete from site_visitors where visitor_id like ${`kind-${stamp}%`}`;
    await sql`delete from events where id in (${a}, ${b})`;
    await sql`delete from hosts where id = ${hostId}`;
    await sql`delete from organizations where id = ${orgId}`;
    await sql.end();
  });

  it("follows a friend from scan to joined", async () => {
    const [ea, eb] = [(await events.getEventById(a))!, (await events.getEventById(b))!];
    const { guest } = await guests.registerGuest(ea, { displayName: "Tasha", instagram: `tasha_${stamp}` });
    const code = await shares.shareCodeFor(guest);
    expect(await shares.shareCodeFor(guest)).toBe(code); // the same QR every time
    const before = await shares.getShareStats();

    await shares.recordShare(ea, guest, "open");
    await shares.recordScan(a, code, `phone-${stamp}-1`);
    await shares.recordScan(a, code, `phone-${stamp}-1`); // same phone: counted once
    await shares.recordScan(a, code, `phone-${stamp}-2`);
    await shares.recordScan(b, code, `phone-${stamp}-3`); // someone else's party: ignored
    await shares.recordScan(a, "' or 1=1", `phone-${stamp}-4`);
    expect(await shares.findSharer(eb.id, code)).toBeNull();
    const sharer = (await shares.findSharer(a, code))!;
    const friend = (await guests.registerGuest(ea, { displayName: "Dre", instagram: `dre_${stamp}`, invitedBy: sharer.id })).guest;

    const after = await shares.getShareStats();
    expect(after.shared - before.shared).toBe(1);
    expect(after.scanned - before.scanned).toBe(2);
    expect(after.joined - before.joined).toBe(1);
    expect(after.sharers.find((s) => s.instagram === `tasha_${stamp}`)?.friends).toBe(1);

    // The guest who shared deletes themself: their friend stays.
    await guests.deleteGuestSelf(guest);
    const [row] = await sql<{ invited_by: string | null }[]>`select invited_by from guests where id = ${friend.id}`;
    expect(row.invited_by).toBeNull();
  });

  it("flags a live party nobody joined, after a couple of hours", async () => {
    const codeB = (await events.getEventById(b))!.code;
    const flagged = async () => (await shares.getQuietParties()).some((p) => p.code === codeB);
    expect(await flagged()).toBe(false); // brand new: give them time
    await sql`update events set created_at = now() - interval '3 hours' where id = ${b}`;
    expect(await flagged()).toBe(true);
    await guests.registerGuest((await events.getEventById(b))!, { displayName: "First", instagram: `first_${stamp}` });
    expect(await flagged()).toBe(false);
  });

  it("counts guests, hosts and people who only visited", async () => {
    const before = (await analytics.getDashboard(null)).kinds;
    const { guest } = await guests.registerGuest((await events.getEventById(a))!, { displayName: "Kay", instagram: `kay_${stamp}` });
    const hit = (n: number, who: { hostId?: string; guestId?: string }) =>
      analytics.recordHit({
        visitorId: `kind-${stamp}-${n}`, path: "/", kind: "view", referrer: null, device: "Phone", browser: "Safari",
        country: "US", region: "MD", city: "Baltimore", hostId: who.hostId ?? null, guestId: who.guestId ?? null, eventCode: null,
      });
    await hit(1, { hostId });
    await hit(2, { hostId }); // same host, second phone
    await hit(3, { guestId: guest.id });
    await hit(4, {});
    const dash = await analytics.getDashboard(null);
    expect(dash.kinds).toEqual({ hosts: before.hosts + 1, guests: before.guests + 1, visitors: before.visitors + 1 });
    expect(dash.recent.find((p) => p.visitorId === `kind-${stamp}-3`)).toMatchObject({ who: "Kay", kind: "guest", place: "Baltimore, MD, US" });
  });
});
