import { getCover, getEventByCode } from "@/lib/services/events";

type Ctx = { params: Promise<{ code: string }> };

/** The party flyer (public, like the lobby itself). The URL changes with each upload, so it caches forever. */
export async function GET(_req: Request, ctx: Ctx) {
  const event = await getEventByCode((await ctx.params).code);
  const p = event ? await getCover(event.id) : null;
  if (!p) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(p.data), {
    headers: { "Content-Type": p.mime, "Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff" },
  });
}
