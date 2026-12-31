// The two looks: "/" stays neon, "/gold" is black and gold, per browser tab.
//   WEPARTY_TEST_CATALOG=1 npm run build && WEPARTY_TEST_CATALOG=1 npm start   # one terminal
//   BASE_URL=http://localhost:3000 SHOTS=/tmp/looks node tests/e2e/look-flow.mjs
import fs from "node:fs";
import path from "node:path";
import { chromium, devices } from "playwright";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const SHOTS = process.env.SHOTS ?? "/tmp/looks";
fs.mkdirSync(SHOTS, { recursive: true });
let failures = 0;
const check = (ok, msg) => {
  console.log(`${ok ? "✓" : "✗"} ${msg}`);
  if (!ok) failures++;
};
const pink = (page, sel = "html") => page.locator(sel).first().evaluate((el) => getComputedStyle(el).getPropertyValue("--color-pink").trim());
const GOLD = "#e6b84c";
const NEON = "#ff2e88";
const shot = (page, name, fullPage = true) => page.screenshot({ path: path.join(SHOTS, `${name}.png`), fullPage });

const browser = await chromium.launch();
const limit = (c) => (c.setDefaultTimeout(10_000), c);
try {
  const ctx = limit(await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2 }));
  const errors = [];
  ctx.on("weberror", (e) => errors.push(e.error().message));
  const neon = await ctx.newPage();
  await neon.goto(`${BASE}/`);
  const gold = await ctx.newPage();
  await gold.goto(`${BASE}/gold`);
  check((await pink(neon)) === NEON, "/ is neon");
  check((await pink(gold)) === GOLD, "/gold is gold");
  await shot(neon, "neon-home-desktop", false);
  await shot(gold, "gold-home-desktop", false);
  await neon.reload();
  check((await pink(neon)) === NEON, "/ stays neon while /gold is open in another tab");

  await gold.getByRole("link", { name: "Sign up to host" }).click();
  await gold.waitForURL(`${BASE}/host/signup`);
  check((await pink(gold)) === GOLD, "gold tab stays gold when you tap around");
  await gold.goto(`${BASE}/host/signup`);
  await gold.getByPlaceholder("Your name").fill("Gold Host");
  await gold.getByPlaceholder("Email").fill(`gold+${Date.now()}@test.weparty`);
  await gold.getByPlaceholder("Password (8+ characters)").fill("party-password-1");
  await gold.getByRole("button", { name: "Create account" }).click();
  await gold.waitForURL(`${BASE}/host`);
  await gold.locator('input[name="eventName"]').fill("[TEST] Gold Room");
  const terms = gold.getByRole("checkbox", { name: /host terms/ });
  if (await terms.count()) await terms.check();
  await gold.getByRole("button", { name: "Create event + QR code" }).click();
  await gold.waitForURL(/\/host\/events\/[0-9a-f-]{36}$/);
  const id = gold.url().split("/").pop();
  await gold.getByRole("tab").first().waitFor();
  check((await pink(gold)) === GOLD, "host control room is gold");
  await shot(gold, "gold-host-desktop");
  const { snapshot } = await (await gold.request.get(`${BASE}/api/host/events/${id}/state`)).json();
  const code = snapshot.event.code;
  await gold.goto(`${BASE}/host/events/${id}/poster`);
  await shot(gold, "gold-poster");

  const phone = limit(await browser.newContext({ ...devices["iPhone 13"] }));
  phone.on("weberror", (e) => errors.push(e.error().message));
  const g = await phone.newPage();
  await g.goto(`${BASE}/gold`);
  await shot(g, "gold-home-phone");
  await shot(g, "gold-home-phone-top", false);
  await g.goto(`${BASE}/e/${code}`);
  await g.locator('input[name="instagram"]').waitFor();
  check((await pink(g, "[data-lobby-theme]")) === GOLD, "a party on the standard look turns gold");
  await shot(g, "gold-join-phone");
  await g.locator('input[name="instagram"]').fill(`@gold_${code}`.toLowerCase());
  await g.getByRole("button", { name: /PICK A SONG/ }).click();
  await g.waitForURL(/\/pick$/);
  await g.waitForTimeout(1500);
  await shot(g, "gold-pick-phone", false);
  await g.goto(`${BASE}/e/${code}/party`);
  await g.waitForTimeout(1500);
  await shot(g, "gold-queue-phone", false);

  // Something changes the page before React starts, so React redraws all of it.
  const messy = limit(await browser.newContext({ ...devices["iPhone 13"] }));
  const m = await messy.newPage();
  let redrawn = false;
  m.on("pageerror", () => (redrawn = true));
  await m.addInitScript(() => {
    new MutationObserver((_, o) => {
      const main = document.querySelector("main");
      if (main) { o.disconnect(); main.replaceChildren(document.createElement("hr")); }
    }).observe(document, { childList: true, subtree: true });
  });
  await m.goto(`${BASE}/gold`);
  await m.waitForTimeout(1500);
  check(redrawn && (await pink(m)) === GOLD, "gold survives React redrawing the page");

  // The steps wait off screen, then pop in when scrolled to. Without motion they are just there.
  await g.goto(`${BASE}/gold`);
  await g.locator('[data-slide-state="wait"]').first().waitFor({ state: "attached" });
  for (let i = 0; i < 12; i++) { await g.mouse.wheel(0, 250); await g.waitForTimeout(120); }
  check((await g.locator('[data-slide-state="wait"]').count()) === 0, "every step pops in as you scroll");
  const calm = await limit(await browser.newContext({ ...devices["iPhone 13"], reducedMotion: "reduce" })).newPage();
  await calm.goto(`${BASE}/gold`);
  check((await calm.locator("[data-slide-state], video").count()) === 0, "no motion for people who turned it off");

  const n = await phone.newPage();
  await n.goto(`${BASE}/e/${code}`);
  await n.locator("[data-lobby-theme]").waitFor();
  check((await pink(n, "[data-lobby-theme]")) === NEON, "the normal party link stays neon");
  await n.goto(`${BASE}/`);
  await shot(n, "neon-home-phone-top", false);
  await g.goto(`${BASE}/`);
  check((await pink(g)) === NEON, "typing the normal address goes back to neon");
  check(errors.length === 0, `no page errors ${errors.join(" | ").slice(0, 300)}`);
} finally {
  await browser.close();
}
process.exit(failures ? 1 : 0);
