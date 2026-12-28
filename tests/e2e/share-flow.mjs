// A guest shares their QR, a friend scans it and joins, and the owner sees it.
// Usage: start the app (WEPARTY_TEST_CATALOG=1), then
//   DATABASE_URL=... BASE_URL=http://localhost:3000 node tests/e2e/share-flow.mjs
// DATABASE_URL must be a test database: the script makes the test host an owner.
import { chromium, devices } from "playwright";
import fs from "node:fs";
import path from "node:path";
import postgres from "postgres";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
if (!/localhost|127\.0\.0\.1/.test(process.env.DATABASE_URL ?? "")) throw new Error("Point DATABASE_URL at a local test database.");
const SHOTS = path.join(process.cwd(), "tests/e2e/screenshots");
fs.mkdirSync(SHOTS, { recursive: true });
const check = (cond, label) => {
  if (!cond) throw new Error(`FAILED: ${label}`);
  console.log(`  ✓ ${label}`);
};
const sql = postgres(process.env.DATABASE_URL, { max: 1, onnotice: () => {} });
const browser = await chromium.launch();
const stamp = Date.now().toString(36);
const shot = (page, name, fullPage = false) => page.screenshot({ path: path.join(SHOTS, `${name}.png`), fullPage });

async function newHost(name, email, party) {
  // Visit counting skips "Headless" browsers, so look like a normal one.
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, userAgent: devices["Desktop Chrome"].userAgent });
  const page = await ctx.newPage();
  await page.goto(`${BASE}/host/signup`);
  await page.getByPlaceholder("Your name").fill(name);
  await page.getByPlaceholder("Email").fill(email);
  await page.getByPlaceholder("Password (8+ characters)").fill("party-password-1");
  await page.getByRole("button", { name: "Create account" }).click();
  await page.waitForURL(`${BASE}/host`);
  await page.locator('input[name="eventName"]').fill(party);
  await page.getByRole("button", { name: "Create event + QR code" }).click();
  await page.waitForURL(/\/host\/events\/[0-9a-f-]{36}$/);
  const id = page.url().split("/").pop();
  const [{ code }] = await sql`select code from events where id = ${id}`;
  return { page, id, code };
}

async function join(url, ig, name, song) {
  const ctx = await browser.newContext({ ...devices["iPhone 13"], permissions: ["clipboard-read", "clipboard-write"] });
  const page = await ctx.newPage();
  await page.goto(url);
  await page.locator('input[name="instagram"]').fill(ig);
  await page.locator('input[name="displayName"]').fill(name);
  if (song === "peek") return page;
  await page.getByRole("button", { name: /NEXT: PICK A SONG/ }).click();
  await page.waitForURL(/\/pick/);
  return page;
}

try {
  const owner = await newHost("Will", `owner-${stamp}@test.weparty`, "Friday on the Roof");
  await sql`update hosts set is_platform_admin = true where email = ${`owner-${stamp}@test.weparty`}`;
  const stuck = await newHost("Dee", `dee-${stamp}@test.weparty`, "Block Party on 33rd");
  await sql`update events set created_at = now() - interval '2 days' where id = ${stuck.id}`;

  const tasha = await join(`${BASE}/e/${owner.code}`, `tasha_${stamp}`, "Tasha");
  await tasha.goto(`${BASE}/e/${owner.code}/party`);
  await shot(tasha, "19-party-room-with-share");
  await tasha.getByRole("button", { name: "Share", exact: true }).click();
  const qr = tasha.getByRole("img", { name: /QR code to join/ });
  await qr.waitFor();
  await shot(tasha, "20-guest-share-qr");
  const [{ share_code }] = await sql`select share_code from guests where instagram_username = ${`tasha_${stamp}`}`;
  check(/^[a-z0-9]{8}$/.test(share_code), "the guest has their own invite code");
  await tasha.getByRole("button", { name: "Done" }).click();
  check(!(await qr.isVisible()), "the QR closes");

  const link = `${BASE}/e/${owner.code}?f=${share_code}`;
  const dre = await join(link, `dre_${stamp}`, "Dre", "peek");
  check(await dre.getByText(`@tasha_${stamp}`).isVisible(), "the friend sees who invited them");
  await shot(dre, "21-friend-welcome");
  await dre.getByRole("button", { name: /NEXT: PICK A SONG/ }).click();
  await dre.waitForURL(/\/pick/);
  const [row] = await sql`select s.instagram_username as by from guests g join guests s on s.id = g.invited_by where g.instagram_username = ${`dre_${stamp}`}`;
  check(row?.by === `tasha_${stamp}`, "the friend is credited to the guest who shared");

  const bad = await join(`${BASE}/e/${owner.code}?f=nope`, "x", "x", "peek");
  check(await bad.getByText("You're invited to").isVisible(), "a broken invite code still opens the party");

  const noGuest = await browser.newContext();
  const denied = await noGuest.request.post(`${BASE}/api/e/${owner.code}/share`, { data: { kind: "open" }, headers: { origin: BASE } });
  check(denied.status() === 401 || denied.status() === 403, "someone who hasn't joined can't make a share code");

  await owner.page.goto(`${BASE}/admin`);
  await owner.page.getByText("Block Party on 33rd").first().waitFor();
  const mail = await owner.page.getByRole("link", { name: "Email a tip" }).first().getAttribute("href");
  check(mail.startsWith("mailto:") && decodeURIComponent(mail).includes(`/e/${stuck.code}`), "the tip email has the host's party link");
  check(await owner.page.getByText(`@tasha_${stamp}`).first().isVisible(), "the owner sees who is bringing friends");
  await shot(owner.page, "22-owner-dashboard", true);
  await owner.page.getByRole("button", { name: /^Hosts/ }).click();
  check((await owner.page.getByText("Dee", { exact: true }).count()) > 0, "hosts can be listed on their own");
  const phone = await browser.newContext({ ...devices["iPhone 13"], storageState: await owner.page.context().storageState() });
  const small = await phone.newPage();
  await small.goto(`${BASE}/admin`);
  await small.getByText("Block Party on 33rd").first().waitFor();
  check((await small.evaluate(() => document.documentElement.scrollWidth - innerWidth)) <= 0, "the dashboard fits a phone");
  await shot(small, "23-owner-dashboard-phone", true);
  const anon = await noGuest.newPage();
  await anon.goto(`${BASE}/admin`);
  check(anon.url().includes("/host/login"), "nobody else can open the dashboard");
  console.log("All share checks passed.");
} finally {
  await browser.close();
  await sql.end();
}
