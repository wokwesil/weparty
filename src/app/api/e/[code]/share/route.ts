import QRCode from "qrcode";
import { AppError, badRequest } from "@/lib/errors";
import { deviceId } from "@/lib/ip";
import { rateLimit } from "@/lib/security";
import { requireEventByCode } from "@/lib/services/events";
import { recordScan, recordShare, shareCodeFor } from "@/lib/services/shares";
import { api, assertSameOrigin, readJson, requireGuest } from "@/lib/session";
import { eventJoinUrl } from "@/lib/urls";

type Ctx = { params: Promise<{ code: string }> };

/**
 * Inviting friends.
 *   kind "open": a guest opened their QR code (returns the QR and link)
 *   kind "sent": they sent or copied the link
 *   kind "scan": a friend's phone opened someone's link (no sign-in needed)
 */
export const POST = api(async (req: Request, ctx: Ctx) => {
  assertSameOrigin(req);
  const event = await requireEventByCode((await ctx.params).code);
  const body = await readJson(req);

  if (body.kind === "scan") {
    const device = await deviceId();
    if (device && (await rateLimit(`scan:${device}`, 20, 600))) await recordScan(event.id, body.from, device);
    return { ok: true };
  }

  const guest = await requireGuest(event);
  if (event.status === "ended") throw badRequest("This party has ended.");
  if (!(await rateLimit(`share:${guest.id}`, 40, 600))) throw new AppError(429, "Give it a minute, then try again.", "rate_limited");
  if (body.kind === "sent") {
    await recordShare(event, guest, "sent");
    return { ok: true };
  }
  if (body.kind !== "open") throw badRequest("Unknown share.");
  const url = `${await eventJoinUrl(event.code)}?f=${await shareCodeFor(guest)}`;
  const svg = await QRCode.toString(url, { type: "svg", margin: 2, errorCorrectionLevel: "M", color: { dark: "#07060c", light: "#ffffff" } });
  await recordShare(event, guest, "open");
  return { url, qr: `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}` };
});
