// Browser test for Kickback Mode with a FAKE Apple MusicKit (no Apple account needed).
// Start the app like docs/HOST_PLAYER.md says, but WITHOUT FEATURE_HOST_PLAYER, then
//   BASE_URL=http://localhost:3000 node tests/e2e/kickback.mjs
import { chromium } from "playwright";
import fs from "node:fs";
const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const SHOTS = "tests/e2e/screenshots";
fs.mkdirSync(SHOTS, { recursive: true });
const FAKE_MK = `
(() => {
  const listeners = {};
  const inst = {
    isAuthorized: false, playbackState: 0, currentPlaybackTime: 0, currentPlaybackDuration: 0, volume: 1,
    log: [],
    async authorize() { this.isAuthorized = true; return "user-token"; },
    async setQueue(o) { this.log.push("queue:" + o.song); this.currentPlaybackTime = 0; if (o.startPlaying) this._set(2); this.currentPlaybackDuration = 200; },
    async play() { this.log.push("play"); this._set(2); },
    pause() { this.log.push("pause"); this._set(3); },
    stop() { this.log.push("stop"); this._set(4); },
    _set(s) { this.playbackState = s; (listeners.playbackStateDidChange || []).forEach(f => f({ state: s })); },
    addEventListener(n, f) { (listeners[n] ||= []).push(f); },
    removeEventListener(n, f) { listeners[n] = (listeners[n] || []).filter(x => x !== f); },
    api: { music: async () => ({ data: { data: [] } }) },
  };
  window.__mk = inst;
  window.MusicKit = { configure: async () => inst, getInstance: () => inst };
  document.dispatchEvent(new Event("musickitloaded"));
})();`;
let passed = 0;
const check = (c, l) => { if (!c) throw new Error("FAILED: " + l); passed++; console.log("  ✓ " + l); };
const browser = await chromium.launch();
try {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 860 } });
  await ctx.route("https://js-cdn.music.apple.com/**", (r) => r.fulfill({ contentType: "text/javascript", body: FAKE_MK }));
  const host = await ctx.newPage();
  await host.goto(`${BASE}/host/signup`);
  await host.getByPlaceholder("Your name").fill("Test Host");
  await host.getByPlaceholder("Email").fill(`host+${Date.now()}@test.weparty`);
  await host.getByPlaceholder("Password (8+ characters)").fill("party-password-1");
  await host.getByRole("button", { name: "Create account" }).click();
  await host.waitForURL(`${BASE}/host`);
  await host.locator('input[name="eventName"]').fill("[TEST] Kickback");
  await host.getByRole("button", { name: "Create event + QR code" }).click();
  await host.waitForURL(/\/host\/events\/[0-9a-f-]{36}$/);
  const eventId = host.url().split("/").pop();
  const api = (path, data, method = "POST") => host.request.fetch(`${BASE}/api/host/events/${eventId}${path}`, { method, headers: { Origin: BASE }, data });
  const add = async (id, t) => {
    const r = await api("/songs", { song: { appleId: id, title: `[TEST] ${t}`, artist: "[TEST] Artist", album: null, artworkUrl: null, durationMs: 200000, isrc: null, appleUrl: null, previewUrl: null, explicit: false } });
    if (!r.ok()) throw new Error(await r.text());
  };
  const plays = () => host.evaluate(() => window.__mk.log.filter((l) => l.startsWith("queue:")));
  const waitPlays = (n) => host.waitForFunction((n) => window.__mk.log.filter((l) => l.startsWith("queue:")).length >= n, n, { timeout: 20000 });
  const title = () => host.locator('section[aria-label="WeParty player"] p.font-semibold').textContent();
  const at = (t) => host.evaluate((t) => { window.__mk.currentPlaybackTime = t; }, t);
  const vol = () => host.evaluate(() => window.__mk.volume);

  check((await host.locator('section[aria-label="WeParty player"]').count()) === 0, "no player until Kickback Mode is on");
  await add("1001", "Song A");
  await add("1002", "Song B");
  await host.getByRole("tab", { name: /Kickback Mode/ }).click();
  await host.getByRole("switch", { name: /Kickback Mode/ }).click();
  await host.getByText("Ready. Tap “Start the kickback”").waitFor();
  check(true, "host turns Kickback Mode on");
  await host.screenshot({ path: `${SHOTS}/kickback-on.png` });
  await host.getByRole("button", { name: "▶ Start the kickback" }).click();
  await waitPlays(1);
  check((await plays()).length === 1, "one tap starts the top song, once");
  await at(60);
  await host.waitForFunction(() => window.__mk.volume === 1, null, { timeout: 8000 });
  check(true, "the song fades up to full volume");
  await at(197);
  await host.waitForTimeout(700);
  check((await vol()) > 0.3 && (await vol()) < 0.7, `the ending fades down (${await vol()})`);
  const t1 = await title();
  await host.evaluate(() => { window.__mk.currentPlaybackTime = 199.5; });
  await waitPlays(2);
  await at(10);
  await host.waitForTimeout(1500);
  check((await plays()).length === 2 && (await title()) !== t1, `moves to the next song by itself, once (${t1} → ${await title()})`);
  await host.getByRole("tab", { name: "Live queue" }).click();
  await host.screenshot({ path: `${SHOTS}/kickback-playing.png` });
  // Queue runs dry, then somebody adds a song
  await at(199.5);
  await host.getByText("The music starts again as soon as somebody adds a song.").waitFor({ timeout: 15000 });
  check(true, "queue runs dry and the party waits");
  await at(0);
  await add("1003", "Song C");
  await waitPlays(3);
  check((await title()).includes("Song C"), "a new song starts the music again by itself");
  await at(10);
  // A song Apple can't play is skipped
  await add("test-1", "Cannot Play");
  await add("1004", "Song D");
  for (let i = 0; i < 2 && !(await title()).includes("Song D"); i++) {
    const n = (await plays()).length;
    await at(199.5);
    await host.waitForFunction((n) => window.__mk.log.filter((l) => l.startsWith("queue:")).length > n, n, { timeout: 20000 });
    await at(10);
  }
  await host.waitForFunction(() => document.querySelector('section[aria-label="WeParty player"] p.font-semibold')?.textContent.includes("Song D"), null, { timeout: 20000 });
  check(true, "a song Apple can't play is skipped");
  // Guest screen
  const code = (await (await api("/state", undefined, "GET")).json()).snapshot.event.code;
  const phone = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage();
  const errs = [];
  phone.on("pageerror", (e) => errs.push(String(e)));
  await phone.goto(`${BASE}/e/${code}`);
  check((await phone.title()).length > 0 && errs.length === 0, "the guest link opens cleanly");
  // DJ Mode and Kickback Mode never run together
  await api("/settings", { djMode: true }, "PATCH");
  let set = (await (await api("/state", undefined, "GET")).json()).settings;
  check(set.djMode && !set.kickback, "turning DJ Mode on turns Kickback Mode off");
  await api("/settings", { kickback: true }, "PATCH");
  set = (await (await api("/state", undefined, "GET")).json()).settings;
  check(set.kickback && !set.djMode, "turning Kickback Mode on turns DJ Mode off");
  console.log(`${passed} checks passed`);
} finally { await browser.close(); }
