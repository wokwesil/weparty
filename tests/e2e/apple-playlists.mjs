// "Add songs from my Apple Music playlists" with a FAKE Apple MusicKit (no real account needed).
// Usage: start the app with WEPARTY_TEST_CATALOG=1 and any APPLE_* test key (see docs/HOST_PLAYER.md), then
//   BASE_URL=http://localhost:3000 node tests/e2e/apple-playlists.mjs
import fs from "node:fs";
import path from "node:path";
import { chromium, devices } from "playwright";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const SHOTS = process.env.SHOTS ?? path.join(process.cwd(), "tests/e2e/screenshots");
fs.mkdirSync(SHOTS, { recursive: true });
let failures = 0;
const check = (ok, msg) => {
  console.log(`${ok ? "✓" : "✗"} ${msg}`);
  if (!ok) failures++;
};

// Sign-in is remembered in localStorage, like the real MusicKit. authorize() records whether it ran inside the tap.
const FAKE_MK = `
(() => {
  const song = (n) => ({ id: "i.lib" + n, type: "library-songs", attributes: { name: "[TEST] Playlist Song " + n, artistName: "[TEST] Artist " + (n % 7),
    durationInMillis: 200000, genreNames: ["Hip-Hop/Rap"], playParams: { id: "i.lib" + n, isLibrary: true, catalogId: String(5000 + n) } } });
  const upload = { id: "i.upload", type: "library-songs", attributes: { name: "[TEST] My own upload", artistName: "Me", playParams: { id: "i.upload", isLibrary: true } } };
  const inst = {
    isAuthorized: localStorage.getItem("fakeAuth") === "1",
    authorize() {
      window.__authorizedInTap = navigator.userActivation?.isActive && Boolean(window.event);
      if (localStorage.getItem("fakeDeny")) return Promise.reject(Object.assign(new Error("Unauthorized"), { name: "AUTHORIZATION_ERROR" }));
      this.isAuthorized = true; localStorage.setItem("fakeAuth", "1"); return Promise.resolve("token");
    },
    async unauthorize() { this.isAuthorized = false; localStorage.removeItem("fakeAuth"); },
    addEventListener() {}, removeEventListener() {},
    api: { music: async (p) => {
      if (p === "/v1/me/library/playlists") return { data: { data: [["p.1", "[TEST] Party Starters"], ["p.2", "[TEST] Empty one"]].map(([id, name]) => ({ id, attributes: { name } })) } };
      if (p === "/v1/me/library/playlists/p.1/tracks") return { data: { data: [upload, ...Array.from({ length: 10 }, (_, i) => song(i + 1))], next: "/page2" } };
      if (p === "/page2") return { data: { data: Array.from({ length: 10 }, (_, i) => song(i + 11)) } };
      if (p === "/v1/me/library/playlists/p.2/tracks") throw Object.assign(new Error("NOT_FOUND"), { data: { status: 404 } });
      return { data: { data: [] } };
    } },
  };
  window.MusicKit = { configure: async () => inst, getInstance: () => inst };
  document.dispatchEvent(new Event("musickitloaded"));
})();`;
const fakeApple = (ctx) => ctx.route("https://js-cdn.music.apple.com/**", (r) => r.fulfill({ contentType: "text/javascript", body: FAKE_MK }));

const browser = await chromium.launch();
try {
  const hostCtx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  await fakeApple(hostCtx);
  const host = await hostCtx.newPage();
  await host.goto(`${BASE}/host/signup`);
  await host.getByPlaceholder("Your name").fill("Playlist Host");
  await host.getByPlaceholder("Email").fill(`playlists+${Date.now()}@test.weparty`);
  await host.getByPlaceholder("Password (8+ characters)").fill("party-password-1");
  await host.getByRole("button", { name: "Create account" }).click();
  await host.waitForURL(`${BASE}/host`);
  await host.locator('input[name="eventName"]').fill("[TEST] Playlist Party");
  await host.getByRole("button", { name: "Create event + QR code" }).click();
  await host.waitForURL(/\/host\/events\/[0-9a-f-]{36}$/);
  const eventId = host.url().split("/").pop();
  const { snapshot } = await (await host.request.get(`${BASE}/api/host/events/${eventId}/state`)).json();
  const code = snapshot.event.code;

  const ctx = await browser.newContext({ ...devices["iPhone 13"] });
  await fakeApple(ctx);
  const page = await ctx.newPage();
  const shot = (name) => page.screenshot({ path: path.join(SHOTS, `${name}.png`) });
  await page.goto(`${BASE}/e/${code}`);
  await page.locator('input[name="instagram"]').fill(`@pl_${code}`);
  await page.getByRole("button", { name: /PICK A SONG/ }).click();
  await page.waitForURL(/\/pick$/);

  const connect = page.getByRole("button", { name: "Connect Apple Music", exact: true });
  await connect.waitFor();
  check(true, "guest lands on My Apple Music without typing");
  await shot("apple-01-connect");

  await page.evaluate(() => localStorage.setItem("fakeDeny", "1"));
  await connect.click();
  await page.getByText(/active Apple Music subscription/).waitFor();
  check(true, "refused sign-in explains why and offers search");
  await page.evaluate(() => localStorage.removeItem("fakeDeny"));
  await connect.click();
  check(await page.evaluate(() => window.__authorizedInTap), "Apple's sign-in opens straight from the tap (Safari needs this)");

  await page.getByRole("button", { name: /Empty one/ }).click();
  await page.getByText("No Apple Music catalog songs here.").waitFor();
  check(true, "an empty playlist doesn't show an error");
  await page.getByRole("button", { name: /Back to my playlists/ }).click();
  await shot("apple-02-playlists");

  await page.getByRole("button", { name: /Party Starters/ }).click();
  const list = page.getByRole("list", { name: /Songs in/ });
  await list.waitFor();
  check((await list.getByRole("listitem").count()) === 20, "all 20 songs load across pages; the personal upload is left out");
  await page.getByLabel("Find in this playlist").fill("song 17");
  check((await list.getByRole("listitem").count()) === 1, "find inside a playlist");
  await page.getByLabel("Find in this playlist").fill("");

  for (let i = 1; i <= 15; i++) {
    await list.getByRole("button", { name: `Add [TEST] Playlist Song ${i}`, exact: true }).click();
    if (i === 3) await shot("apple-03-tap-add");
  }
  await page.getByText("15 picked · up to 15").waitFor();
  check(true, "15 songs added with 15 taps");
  await list.getByRole("button", { name: "Add [TEST] Playlist Song 16", exact: true }).click();
  await page.getByText("That's your limit of 15 songs. Tap a picked song to swap it.").waitFor();
  check(true, "the 16th song is stopped");

  await page.getByRole("tab", { name: "Search all music" }).click();
  await page.getByLabel("Search songs").waitFor();
  await page.getByRole("tab", { name: /My Apple Music/ }).click();
  check(await list.isVisible(), "switching to search and back keeps the open playlist");
  await shot("apple-04-fifteen");

  await page.getByRole("button", { name: /JOIN WITH 15 SONGS/ }).click();
  await page.waitForURL(/\/party/);
  const after = await (await host.request.get(`${BASE}/api/host/events/${eventId}/state`)).json();
  const ids = new Set(JSON.stringify(after.snapshot).match(/"50\d\d"/g));
  check(ids.size === 15, `all 15 songs are in the party queue (${ids.size})`);

  // Host: same thing from the control room, already signed in, so no Connect step.
  await host.evaluate(() => localStorage.setItem("fakeAuth", "1"));
  await host.reload();
  await host.getByRole("button", { name: /Add a? ?song/i }).first().click();
  await host.getByRole("button", { name: /Party Starters/ }).click();
  await host.getByRole("button", { name: "Add [TEST] Playlist Song 18", exact: true }).click();
  await host.getByText(/Added \[TEST\] Playlist Song 18/).first().waitFor();
  check(true, "signed-in host goes straight to playlists and adds a song");
  await host.screenshot({ path: path.join(SHOTS, "apple-05-host.png") });
} finally {
  await browser.close();
}
if (failures) {
  console.error(`${failures} check(s) failed`);
  process.exit(1);
}
console.log("Apple playlists flow OK");
