import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Backdrop, Wordmark } from "@/components/Brand";
import { getEventByCode, toPublicEvent } from "@/lib/services/events";
import { currentGuest } from "@/lib/session";

type Props = { params: Promise<{ code: string }> };
export const dynamic = "force-dynamic";
export const metadata = { title: "Pick your vibe" };

/** After an RSVP from the flyer invite: choose one of the host's vibes, then see its songs. */
export default async function VibePage({ params }: Props) {
  const event = await getEventByCode((await params).code);
  if (!event) notFound();
  if (event.status === "ended") redirect(`/e/${event.code}/replay`);
  if (!(await currentGuest(event))) redirect(`/e/${event.code}`);
  const { vibes } = toPublicEvent(event);
  if (vibes.length === 0) redirect(`/e/${event.code}/pick`);
  return (
    <main className="relative mx-auto flex min-h-dvh max-w-md flex-col gap-6 px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-[max(1rem,env(safe-area-inset-top))]">
      <Backdrop />
      <header className="text-center">
        <Wordmark />
      </header>
      <section className="text-center">
        <p className="text-sm text-muted">You&apos;re on the list for {event.name}</p>
        <h1 className="mt-2 font-display text-3xl font-black leading-tight">Pick your vibe</h1>
        <p className="mt-2 text-sm text-muted">Songs for it come up next. You can switch any time.</p>
      </section>
      <ul className="flex flex-col gap-3" aria-label="Vibes">
        {vibes.map((v) => (
          <li key={v.id}>
            <Link href={`/e/${event.code}/pick?vibe=${v.id}`} className="glass flex min-h-16 items-center gap-4 rounded-2xl px-5 py-4 text-lg font-bold hover:bg-white/10">
              <span aria-hidden className="text-2xl">{v.emoji}</span>
              {v.label}
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
