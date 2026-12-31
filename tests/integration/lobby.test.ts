/**
 * Lobby looks, flyers and the Upcoming Parties listing against a real Postgres database.
 * Run with: TEST_DATABASE_URL=postgres://... npm test
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const url = process.env.TEST_DATABASE_URL;
const d = url ? describe : describe.skip;
process.env.DATABASE_URL = url ?? "";

type Mods = {
  sql: typeof import("../../src/lib/db").sql;
  hosts: typeof import("../../src/lib/services/hosts");
  events: typeof import("../../src/lib/services/events");
};
let m: Mods;

// Smallest valid PNG header bytes are enough for the type check.
const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(64)]);

d("Lobby looks + Upcoming Parties (database)", () => {
  let hostId: string;
  let orgId: string;
  const ids: string[] = [];

  beforeAll(async () => {
    m = {
      sql: (await import("../../src/lib/db")).sql,
      hosts: await import("../../src/lib/services/hosts"),
      events: await import("../../src/lib/services/events"),
    };
    hostId = await m.hosts.signupHost({ email: `lobby-${Date.now()}@test.weparty`, password: "correct horse", displayName: "Lobby Test" });
    orgId = (await m.hosts.getHostAccount(hostId))!.orgs[0].id;
  });

  afterAll(async () => {
    for (const id of ids) await m.sql`delete from events where id = ${id}`;
    if (hostId) await m.sql`delete from hosts where id = ${hostId}`;
    if (orgId) await m.sql`delete from organizations where id = ${orgId}`;
    await m.sql.end();
  });

  const make = async (name: string, startsAt: string | null) => {
    const id = await m.events.createEvent(hostId, orgId, { name, startsAt });
    ids.push(id);
    return id;
  };

  it("saves a look, and other settings changes keep it", async () => {
    const id = await make("[TEST] Lobby Look", null);
    await m.events.updateSettings(hostId, id, { lobby: { theme: "black-card", accent: "", font: "", background: "glow", message: "Dress to impress", dressCode: "All black", listed: false } });
    await m.events.updateSettings(hostId, id, { vibes: ["rnb"] });
    const pub = m.events.toPublicEvent((await m.events.getEventById(id))!);
    expect(pub.lobby).toMatchObject({ theme: "black-card", message: "Dress to impress", dressCode: "All black", coverUrl: null });
  });

  it("the flyer invite names the host's account", async () => {
    const id = await make("[TEST] Hosted By", null);
    expect(await m.events.hostedBy((await m.events.getEventById(id))!)).toBe("Lobby Test");
  });

  it("won't list a party with no date", async () => {
    const id = await make("[TEST] No Date", null);
    await expect(
      m.events.updateSettings(hostId, id, { lobby: { ...(await m.events.getEventById(id).then((e) => m.events.toPublicEvent(e!).lobby)), listed: true } as never }),
    ).rejects.toThrow(/date/);
  });

  it("lists only parties the owner listed, that haven't ended", async () => {
    const soon = new Date(Date.now() + 2 * 86400_000).toISOString();
    const listed = await make("[TEST] Listed Party", soon);
    const hidden = await make("[TEST] Unlisted Party", soon);
    const ended = await make("[TEST] Ended Party", soon);
    const look = { theme: "afro-heat", accent: "", font: "", background: "flyer", message: "", dressCode: "", listed: true } as const;
    await m.events.updateSettings(hostId, listed, { lobby: look });
    await m.events.updateSettings(hostId, ended, { lobby: look });
    await m.events.endEvent(hostId, ended);
    await m.events.setCover(hostId, listed, PNG);

    const names = (await m.events.listUpcomingParties()).map((p) => p.name);
    expect(names).toContain("[TEST] Listed Party");
    expect(names).not.toContain("[TEST] Unlisted Party");
    expect(names).not.toContain("[TEST] Ended Party");
    void hidden;

    const p = (await m.events.listUpcomingParties()).find((x) => x.name === "[TEST] Listed Party")!;
    expect(p.hostName).toBeTruthy();
    expect(p.live).toBe(false);
    expect(p.lobby.background).toBe("flyer");
    expect(p.lobby.coverUrl).toMatch(/\/cover\?v=1$/);
    expect((await m.events.getCover(listed))!.mime).toBe("image/png");

    await m.events.removeCover(hostId, listed);
    expect(await m.events.getCover(listed)).toBeNull();
    expect(m.events.toPublicEvent((await m.events.getEventById(listed))!).lobby.background).toBe("glow");
  });

  it("rejects flyers that aren't images", async () => {
    const id = await make("[TEST] Bad Flyer", null);
    await expect(m.events.setCover(hostId, id, Buffer.from("<script>alert(1)</script>"))).rejects.toThrow(/JPEG, PNG or WebP/);
  });
});
