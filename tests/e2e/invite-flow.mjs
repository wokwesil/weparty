// Flyer invite end to end: host uploads a flyer and copies the invite, a guest
// RSVPs with Instagram, picks a vibe, selects a song. The normal link has no flyer.
//   WEPARTY_TEST_CATALOG=1 npm run build && WEPARTY_TEST_CATALOG=1 npm start   # one terminal
//   BASE_URL=http://localhost:3000 FLYER=/path/to/flyer.png node tests/e2e/invite-flow.mjs
// Screenshots go to SHOTS (default /tmp/invite).
import fs from "node:fs";
import path from "node:path";
import { chromium, devices } from "playwright";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const SHOTS = process.env.SHOTS ?? "/tmp/invite";
const FLYER = process.env.FLYER ?? path.join(process.cwd(), "public/icons/icon-512.png");
fs.mkdirSync(SHOTS, { recursive: true });
let failures = 0;
const check = (ok, msg) => {
  console.log(`${ok ? "✓" : "✗"} ${msg}`);
  if (!ok) failures++;
};
const a11y = async (page, name) => {
  await page.addScriptTag({ path: path.join(process.cwd(), "node_modules/axe-core/axe.min.js") });
  const bad = await page.evaluate(async () => (await window.axe.run()).violations.filter((v) => ["serious", "critical"].includes(v.impact)).map((v) => `${v.id}: ${v.nodes[0].html}`));
  check(bad.length === 0, `${name}: no serious accessibility problems ${bad.join(" | ")}`);
};
const shot = (page, name) => page.screenshot({ path: path.join(SHOTS, `${name}.png`) });
const accent = (page) => page.locator("main").evaluate((el) => getComputedStyle(el).getPropertyValue("--color-pink").trim());
const GOLD = "#e6b84c";
const HOST = process.env.HOST_NAME ?? "Test Host";
const PARTY = process.env.PARTY_NAME ?? "[TEST] Flyer Party";

const browser = await chromium.launch();
try {
  const hostCtx = await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2 });
  const host = await hostCtx.newPage();
  await host.goto(`${BASE}/host/signup`);
  await host.getByPlaceholder("Your name").fill(HOST);
  await host.getByPlaceholder("Email").fill(`invite+${Date.now()}@test.weparty`);
  await host.getByPlaceholder("Password (8+ characters)").fill("party-password-1");
  await host.getByRole("button", { name: "Create account" }).click();
  await host.waitForURL(`${BASE}/host`);
  await host.locator('input[name="eventName"]').fill(PARTY);
  const terms = host.getByRole("checkbox", { name: /host terms/ });
  if (await terms.count()) await terms.check();
  await host.getByRole("button", { name: "Create event + QR code" }).click();
  await host.waitForURL(/\/host\/events\/[0-9a-f-]{36}$/);
  const id = host.url().split("/").pop();
  const api = `${BASE}/api/host/events/${id}`;
  const headers = { Origin: BASE };
  await host.request.patch(api, { headers, data: { name: PARTY, venueName: "The Rooftop", startsAt: new Date(Date.now() + 5 * 864e5).toISOString() } });
  await host.request.patch(`${api}/settings`, { headers, data: { vibes: ["rnb", "afrobeats", "hip-hop-now"] } });
  const { code } = (await (await host.request.get(`${api}/state`)).json()).snapshot.event;

  const phone = async () => (await browser.newContext({ ...devices["iPhone 13"] })).newPage();
  const early = await phone();
  await early.goto(`${BASE}/e/${code}/invite`);
  check(early.url() === `${BASE}/e/${code}`, "no flyer yet: the invite opens the normal party page");

  await host.reload();
  await host.getByRole("tab", { name: /Flyer invite/ }).click();
  await host.getByText("Upload a flyer to get your invite link.").waitFor();
  await host.locator('input[type="file"]').setInputFiles(FLYER);
  await host.getByRole("button", { name: "Send invite" }).waitFor();
  await host.getByText(`/e/${code}/invite`).waitFor();
  check(true, "host uploads a flyer and gets the invite link");
  await host.getByText("Flyer uploaded.").waitFor({ state: "hidden" });
  await shot(host, "1-host-send-invite");
  await a11y(host, "host invite tab");

  const page = await phone();
  await page.goto(`${BASE}/e/${code}`);
  await page.locator('input[name="instagram"]').waitFor();
  check((await page.getByRole("img", { name: /flyer/ }).count()) === 0, "the normal party link has no flyer");
  check((await accent(page)) === "#ff2e88", "the normal party link keeps the first look");

  await page.goto(`${BASE}/e/${code}/invite`);
  const flyer = page.getByRole("img", { name: /flyer/ });
  await flyer.waitFor();
  const intro = page.locator(".invite-intro");
  check(await intro.isVisible(), "the invite opens on the intro");
  check(/WE\s*PARTY[\s\S]*Where we\s*control\s*the vibes[\s\S]*You've been invited to/i.test(await intro.innerText()), "the intro says who we are and what they're invited to");
  await intro.waitFor({ state: "hidden", timeout: 8000 });
  await page.waitForTimeout(700);
  check(await flyer.evaluate((i) => getComputedStyle(i).opacity === "1"), "then the flyer pops in");
  check(await flyer.evaluate((i) => i.complete && i.naturalWidth > 0), "the invite shows the flyer");
  check((await page.locator("main").innerText()).includes(`Hosted by ${HOST} featuring We Party`), "says who hosts, featuring We Party");
  check((await accent(page)) === GOLD, "the invite is black and gold");
  const og = await page.locator('meta[property="og:image"]').getAttribute("content");
  check(/\/api\/e\/.+\/cover/.test(og ?? "") && (await page.request.get(`${BASE}${new URL(og).pathname}`)).ok(), "the flyer is the link preview");
  check(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "nothing runs off the side of the phone");
  await shot(page, "2-guest-invite");
  await a11y(page, "invite");
  await page.locator('input[name="instagram"]').fill("@not a handle!");
  await page.getByRole("button", { name: "RSVP", exact: true }).click();
  await page.locator('main [role="alert"]').waitFor();
  check(true, "a bad username gets an error");
  await page.locator('input[name="instagram"]').fill("@kay.dances");
  await page.getByRole("button", { name: "RSVP", exact: true }).click();
  await page.waitForURL(/\/vibe$/);
  await page.getByRole("heading", { name: "Pick your vibe" }).waitFor();
  check((await accent(page)) === GOLD, "pick your vibe is black and gold");
  await shot(page, "3-pick-your-vibe");
  await a11y(page, "pick your vibe");
  await page.getByRole("link", { name: /Afrobeats/ }).click();
  await page.waitForURL(/\/pick\?vibe=afrobeats$/);
  check((await page.getByRole("tab", { name: /Afrobeats/ }).getAttribute("aria-selected")) === "true", "songs open on the vibe they picked");
  await page.getByRole("list", { name: /Afrobeats.* songs/ }).getByRole("button", { name: /^Add \[TEST\]/ }).first().click();
  check((await accent(page)) === GOLD, "song picking is black and gold");
  await shot(page, "4-select-songs");
  await a11y(page, "song picking");
  await page.getByRole("button", { name: /JOIN WITH 1 SONG/ }).click();
  await page.waitForURL(/\/party/);
  check(true, "guest is in with a song");
  await page.goto(`${BASE}/e/${code}/invite`);
  await page.getByText("You're on the list").waitFor();
  check((await page.locator(".invite-intro").count()) === 0, "no intro for someone who already RSVP'd");
  check(true, "opening the invite again shows they're on the list");

  const people = (await (await host.request.get(`${api}/state`)).json()).people;
  check(people.some((p) => p.instagram === "kay.dances"), "host sees the RSVP in Guests");

  // Same phone, another party's invite: one tap. With no vibes set, straight to songs.
  await host.request.patch(`${api}/settings`, { headers, data: { vibes: [] } });
  await host.request.delete(`${api}/guests/${people[0].id}`, { headers });
  await page.goto(`${BASE}/e/${code}/invite`);
  await page.getByRole("button", { name: /RSVP AS @kay\.dances/ }).click();
  await page.waitForURL(/\/pick$/);
  check(true, "returning guest RSVPs in one tap; vibes off goes straight to songs");

  const sample = await phone();
  await sample.goto(`${BASE}/sample-invite`);
  await sample.locator(".invite-intro").click();
  await sample.locator(".invite-intro").waitFor({ state: "detached", timeout: 1000 });
  check(true, "a tap skips the intro");
  const posts = [];
  sample.on("request", (r) => /\/api\/e\//.test(r.url()) && posts.push(r.url()));
  await sample.locator('input[name="instagram"]').fill("someone");
  await sample.waitForTimeout(800);
  await shot(sample, "sample");
  await a11y(sample, "sample");
  await sample.getByRole("button", { name: "RSVP", exact: true }).click();
  await sample.getByRole("button", { name: /Afrobeats/ }).click();
  await sample.getByRole("button", { name: "PLAY IT AGAIN" }).click();
  await sample.locator(".invite-intro").waitFor();
  check(posts.length === 0, "the sample runs start to finish and saves nothing");
  await sample.locator(".invite-intro").click();
  await sample.getByRole("link", { name: "Host the party" }).click();
  await sample.waitForURL(/\/gold#how-it-works$/);
  await sample.waitForTimeout(1500);
  check(await sample.getByRole("heading", { name: "How it works" }).evaluate((h) => { const y = h.getBoundingClientRect().top; return y >= 0 && y < innerHeight / 2; }), "Host the party opens on how We Party works");
  check((await accent(sample)) === GOLD, "and stays black and gold");
  await shot(sample, "host-1-how-it-works");
  await sample.locator("#host").scrollIntoViewIfNeeded();
  await sample.waitForTimeout(1500);
  await shot(sample, "host-2-sign-up-button");
  await sample.locator("footer").scrollIntoViewIfNeeded();
  await sample.waitForTimeout(800);
  await shot(sample, "host-3-bottom");
  check(await sample.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "main page fits the phone");
  await a11y(sample, "main page");
  check((await sample.getByRole("link", { name: "Host the party" }).getAttribute("href")) === "/host/signup", "the bottom of the main page links to host sign-up");
  await sample.getByRole("link", { name: "Sign up to host" }).click();
  await sample.waitForURL(`${BASE}/host/signup`);
  await sample.getByPlaceholder("Your name").fill("New Host");
  await sample.getByPlaceholder("Email").fill(`newhost+${Date.now()}@test.weparty`);
  await sample.getByPlaceholder("Password (8+ characters)").fill("party-password-1");
  await shot(sample, "host-4-sign-up");
  await sample.getByRole("button", { name: "Create account" }).click();
  await sample.waitForURL(`${BASE}/host`);
  check(true, "someone who opened an invite signs up as a host");

  // The same sample in the first look, opened in a tab that was gold.
  const NEON = "#ff2e88";
  await sample.goto(`${BASE}/sample-invite-neon`);
  check((await accent(sample)) === NEON, "the second sample is neon, even in a gold tab");
  await sample.locator(".invite-intro").click();
  await sample.waitForTimeout(800);
  await shot(sample, "neon-0-invite");
  await a11y(sample, "neon sample");
  await sample.getByRole("link", { name: "Host the party" }).click();
  await sample.waitForURL(`${BASE}/#how-it-works`);
  await sample.waitForTimeout(800);
  check((await accent(sample)) === NEON, "its Host the party opens the main page in neon");
  await shot(sample, "neon-1-how-it-works");
  await sample.locator("#host").scrollIntoViewIfNeeded();
  await sample.waitForTimeout(500);
  await shot(sample, "neon-2-sign-up-button");
  await a11y(sample, "neon main page");

  const still = await (await browser.newContext({ ...devices["iPhone 13"], reducedMotion: "reduce" })).newPage();
  await still.goto(`${BASE}/sample-invite`);
  check(!(await still.locator(".invite-intro").isVisible()), "no intro for people who turned off motion");

  await host.request.patch(`${api}/settings`, { headers, data: { lobby: { theme: "afro-heat", background: "glow" } } });
  const later = await phone();
  await later.goto(`${BASE}/e/${code}/invite`);
  check((await accent(later)) === "#ffb703", "a look the host picked wins over gold");
} finally {
  await browser.close();
}
if (failures) {
  console.error(`${failures} check(s) failed`);
  process.exit(1);
}
console.log("Invite flow OK");
