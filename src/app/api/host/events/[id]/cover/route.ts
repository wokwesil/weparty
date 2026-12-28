import { removeCover, setCover } from "@/lib/services/events";
import { api, assertSameOrigin, requireHostId } from "@/lib/session";

type Ctx = { params: Promise<{ id: string }> };

/** Upload the party flyer (already resized on the host's phone). */
export const POST = api(async (req: Request, ctx: Ctx) => {
  assertSameOrigin(req);
  const hostId = await requireHostId();
  const buf = Buffer.from(await req.arrayBuffer());
  await setCover(hostId, (await ctx.params).id, buf);
  return { ok: true };
});

export const DELETE = api(async (req: Request, ctx: Ctx) => {
  assertSameOrigin(req);
  await removeCover(await requireHostId(), (await ctx.params).id);
  return { ok: true };
});
