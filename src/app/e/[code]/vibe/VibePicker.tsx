import Link from "next/link";
import { Backdrop, Wordmark } from "@/components/Brand";
import type { VibeTag } from "@/lib/vibes";

const ROW = "glass flex min-h-16 w-full items-center gap-4 rounded-2xl px-5 py-4 text-left text-lg font-bold hover:bg-white/10";

/** The "Pick your vibe" screen. Links to song picking, or calls `onPick` in the sample. */
export function VibePicker({ code, eventName, vibes, onPick }: { code: string; eventName: string; vibes: VibeTag[]; onPick?: () => void }) {
  return (
    <main className="relative mx-auto flex min-h-dvh max-w-md flex-col gap-6 px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-[max(1rem,env(safe-area-inset-top))]">
      <Backdrop />
      <header className="text-center">
        <Wordmark />
      </header>
      <section className="text-center">
        <p className="text-sm text-muted">You&apos;re on the list for {eventName}</p>
        <h1 className="mt-2 font-display text-3xl font-black leading-tight">Pick your vibe</h1>
        <p className="mt-2 text-sm text-muted">Songs for it come up next. You can switch any time.</p>
      </section>
      <ul className="flex flex-col gap-3" aria-label="Vibes">
        {vibes.map((v) => {
          const label = (
            <>
              <span aria-hidden className="text-2xl">{v.emoji}</span>
              {v.label}
            </>
          );
          return (
            <li key={v.id}>
              {onPick ? (
                <button type="button" className={ROW} onClick={onPick}>{label}</button>
              ) : (
                <Link href={`/e/${code}/pick?vibe=${v.id}`} className={ROW}>{label}</Link>
              )}
            </li>
          );
        })}
      </ul>
    </main>
  );
}
