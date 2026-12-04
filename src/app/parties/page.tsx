import type { Metadata } from "next";
import Link from "next/link";
import { PoweredBy, Wordmark } from "@/components/Brand";
import { listUpcomingParties, type UpcomingParty } from "@/lib/services/events";
import { UpcomingList } from "./UpcomingList";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Upcoming parties",
  description: "Find your next night out. Parties where the crowd picks the music, on WE PARTY.",
};

/** Public Upcoming Parties page: only parties whose owner chose "List on Upcoming Parties". */
export default async function PartiesPage() {
  let parties: UpcomingParty[] = [];
  let failed = false;
  try {
    parties = await listUpcomingParties();
  } catch (err) {
    console.error("[parties] could not load upcoming parties", err);
    failed = true;
  }

  return (
    <main className="relative min-h-dvh bg-[#08070a] px-4 pb-16 pt-[max(1rem,env(safe-area-inset-top))] sm:px-8">
      <div className="pointer-events-none absolute inset-x-0 top-0 -z-0 h-[480px] bg-[radial-gradient(ellipse_at_50%_0%,rgba(226,184,87,0.16),transparent_65%)]" aria-hidden />
      <div className="relative mx-auto max-w-6xl">
        <header className="flex items-center justify-between gap-3 py-2">
          <Link href="/" aria-label="WE PARTY home"><Wordmark size="sm" /></Link>
          <Link href="/host" className="rounded-full border border-white/15 px-4 py-2 text-xs font-semibold tracking-wide hover:bg-white/10">
            Host a party
          </Link>
        </header>

        <section className="mx-auto max-w-2xl pb-8 pt-12 text-center sm:pt-16">
          <p className="text-[11px] font-semibold tracking-[0.45em] text-[#e2b857] uppercase">WE PARTY presents</p>
          <h1 className="mt-4 font-['Playfair_Display_Variable',serif] text-[clamp(2.5rem,9vw,4.75rem)] leading-[1.02] font-semibold italic">
            Upcoming parties
          </h1>
          <div className="mx-auto mt-5 h-px w-24 bg-gradient-to-r from-transparent via-[#e2b857] to-transparent" aria-hidden />
          <p className="mt-5 text-base text-white/70">
            Find your next night out. At every party here, the crowd picks the music: pick your songs, heart the best ones, and the queue follows the room.
          </p>
        </section>

        {failed ? (
          <p className="glass mx-auto max-w-md rounded-3xl p-6 text-center text-muted">We couldn&apos;t load parties right now. Try again in a minute.</p>
        ) : (
          <UpcomingList parties={parties} />
        )}

        <footer className="mt-20 flex flex-col items-center gap-4 text-center">
          <p className="max-w-md text-sm text-muted">
            Throwing one? Hosting is free. Pick a lobby design for your party, then switch on <span className="text-white">List on Upcoming Parties</span>.
          </p>
          <Link href="/host" className="btn btn-ghost">Host your party →</Link>
          <PoweredBy className="mt-6" />
        </footer>
      </div>
    </main>
  );
}
