import { AppError } from "@/lib/errors";
import { rateLimit } from "@/lib/security";
import { requireEventByCode } from "@/lib/services/events";
import { setVibeVote } from "@/lib/services/vibeVote";
import { api, assertSameOrigin, readJson, requireGuest } from "@/lib/session";

type Ctx = { params: Promise<{ code: string }> };

/** "What do you want to hear more of?": one vote per guest, changeable. vibe: null takes it back. */
export const POST = api(async (req: Request, ctx: Ctx) => {
  assertSameOrigin(req);
  const event = await requireEventByCode((await ctx.params).code);
  const guest = await requireGuest(event);
  if (!(await rateLimit(`vibevote:${guest.id}`, 20, 60))) throw new AppError(429, "Easy there! Try again in a moment.", "rate_limited");
  const body = await readJson(req);
  return setVibeVote(event, guest, body.vibe === null ? null : String(body.vibe ?? ""));
});
