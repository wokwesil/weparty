"use client";
import { useEffect, useState } from "react";

/**
 * Pre-party banner: before the party's start time, guests can already join
 * and add songs, so the playlist is built when the party starts. The more
 * people pick a song, the higher it sits. With a song lock on, the top songs
 * (up to 10) lock in as the opening set once the party starts.
 * Shown only in the browser (it needs the guest's own clock and time zone).
 */
export function PreParty({ startsAt, lockCount, className = "" }: { startsAt: string | null; lockCount: number; className?: string }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(t);
  }, []);
  if (!startsAt || now === null) return null;
  const start = new Date(startsAt);
  if (start.getTime() <= now) return null;
  const when = start.toLocaleString("en-US", { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
  return (
    <div className={`rounded-2xl bg-[linear-gradient(120deg,color-mix(in_oklab,var(--color-pink)_22%,transparent),color-mix(in_oklab,var(--color-violet)_22%,transparent))] px-4 py-3 ring-1 ring-white/15 ${className}`}>
      <p className="text-[11px] font-black tracking-[0.3em] text-lime uppercase">Pre-party · starts {when} · {countdown(start.getTime() - now)}</p>
      <p className="mt-1 text-sm">
        Add your songs now. The more people pick a song, the higher it goes.
        {lockCount > 0 && (
          <>
            {" "}
            <strong>The top {lockCount} lock in as the opening playlist</strong> when the party starts.
          </>
        )}
      </p>
    </div>
  );
}

function countdown(ms: number) {
  const mins = Math.ceil(ms / 60_000);
  if (mins < 60) return `in ${mins} min`;
  const hours = Math.round(mins / 60);
  if (hours < 48) return `in ${hours} hour${hours === 1 ? "" : "s"}`;
  return `in ${Math.round(hours / 24)} days`;
}
