"use client";
/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { getTheme, lobbyStyle } from "@/lib/lobby";
import type { UpcomingParty } from "@/lib/services/events";

type Filter = "all" | "tonight" | "weekend" | "live";
const FILTERS: [Filter, string][] = [
  ["all", "All"],
  ["live", "Live now"],
  ["tonight", "Tonight"],
  ["weekend", "This weekend"],
];

const dayKey = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;

/**
 * Dates are grouped and shown in the visitor's own time zone, so the list is
 * drawn in the browser (the server doesn't know the visitor's time zone).
 */
export function UpcomingList({ parties }: { parties: UpcomingParty[] }) {
  const [filter, setFilter] = useState<Filter>("all");
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => setNow(new Date()), []);

  const shown = useMemo(() => {
    if (!now) return parties;
    const today = dayKey(now);
    // "This weekend" = from Friday 5pm to the end of Sunday, this week.
    const day = now.getDay(); // 0 = Sunday
    const fri = new Date(now);
    fri.setDate(now.getDate() + (day === 6 ? -1 : day === 0 ? -2 : 5 - day));
    fri.setHours(17, 0, 0, 0);
    const monday = new Date(fri);
    monday.setDate(fri.getDate() + 3);
    monday.setHours(0, 0, 0, 0);
    return parties.filter((p) => {
      const d = new Date(p.startsAt);
      if (filter === "live") return p.live;
      if (filter === "tonight") return p.live || (dayKey(d) === today && d.getTime() > now.getTime() - 8 * 3600_000);
      if (filter === "weekend") return p.live || (d >= fri && d < monday);
      return true;
    });
  }, [parties, filter, now]);

  const groups = useMemo(() => {
    const out: { label: string; items: UpcomingParty[] }[] = [];
    for (const p of shown) {
      const label = p.live ? "Happening now" : dayLabel(new Date(p.startsAt), now);
      const g = out.find((x) => x.label === label);
      if (g) g.items.push(p);
      else out.push({ label, items: [p] });
    }
    return out;
  }, [shown, now]);

  if (parties.length === 0) {
    return (
      <div className="mx-auto max-w-md rounded-3xl border border-white/10 bg-white/[0.03] p-8 text-center">
        <p className="font-['Playfair_Display_Variable',serif] text-2xl italic">No parties listed yet</p>
        <p className="mt-2 text-sm text-muted">Hosts choose whether their party shows up here. Check back soon, or throw the first one.</p>
      </div>
    );
  }

  if (!now) {
    return (
      <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true" aria-label="Loading parties">
        {parties.slice(0, 3).map((p) => (
          <li key={p.code} className="aspect-[4/6] animate-pulse rounded-[1.75rem] bg-white/[0.04]" />
        ))}
      </ul>
    );
  }

  return (
    <div>
      <nav className="no-scrollbar -mx-4 mb-8 flex justify-start gap-2 overflow-x-auto px-4 sm:justify-center" aria-label="Filter parties">
        {FILTERS.map(([id, label]) => (
          <button
            key={id}
            onClick={() => setFilter(id)}
            aria-pressed={filter === id}
            className={`min-h-10 shrink-0 rounded-full px-5 text-sm font-semibold transition ${
              filter === id ? "bg-[#f4e3b2] text-[#0b0a08]" : "border border-white/15 text-white/75 hover:bg-white/10"
            }`}
          >
            {id === "live" && <span className="mr-1.5 inline-block h-2 w-2 rounded-full bg-rose-500 align-middle" aria-hidden />}
            {label}
          </button>
        ))}
      </nav>

      {groups.length === 0 ? (
        <p className="py-10 text-center text-muted">Nothing here for that filter. Try “All”.</p>
      ) : (
        groups.map((g) => (
          <section key={g.label} className="mb-12" aria-label={g.label}>
            <div className="mb-5 flex items-center gap-4">
              <h2 className="font-['Playfair_Display_Variable',serif] text-2xl font-semibold italic sm:text-3xl">{g.label}</h2>
              <span className="h-px flex-1 bg-gradient-to-r from-white/20 to-transparent" aria-hidden />
            </div>
            <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {g.items.map((p) => (
                <li key={p.code}>
                  <PartyCard p={p} />
                </li>
              ))}
            </ul>
          </section>
        ))
      )}
    </div>
  );
}

/** Groups: tonight, the next 7 days, then later. Each card shows its own date. */
function dayLabel(d: Date, now: Date | null) {
  if (!now) return "Coming up";
  if (dayKey(d) === dayKey(now)) return "Tonight";
  const week = new Date(now);
  week.setDate(now.getDate() + 7);
  week.setHours(23, 59, 59, 999);
  return d <= week ? "This week" : "Later";
}

function PartyCard({ p }: { p: UpcomingParty }) {
  const d = new Date(p.startsAt);
  const style = lobbyStyle(p.lobby) as CSSProperties;
  const theme = getTheme(p.lobby.theme);
  const time = d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  return (
    <Link
      href={`/e/${p.code}`}
      style={style}
      className="group block overflow-hidden rounded-[1.75rem] bg-night-2 ring-1 ring-white/10 transition duration-300 hover:-translate-y-1 hover:ring-white/30 focus-visible:ring-2 focus-visible:ring-white"
    >
      {/* Flyer, or a poster drawn in the party's theme */}
      <div className="relative aspect-[4/5] overflow-hidden bg-night">
        {p.lobby.coverUrl ? (
          <img src={p.lobby.coverUrl} alt={`${p.name} flyer`} loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]" />
        ) : (
          <div className="absolute inset-0" aria-hidden>
            {p.lobby.background === "crowd" && (
              <div className="absolute inset-0 bg-cover bg-center opacity-45" style={{ backgroundImage: "var(--lobby-photo)" }} />
            )}
            <div className="absolute -left-1/4 -top-1/4 h-3/4 w-3/4 rounded-full bg-pink/45 blur-3xl" />
            <div className="absolute -right-1/4 top-1/3 h-2/3 w-2/3 rounded-full bg-violet/45 blur-3xl" />
            <div className="absolute bottom-0 left-1/4 h-1/2 w-1/2 rounded-full bg-cyan/25 blur-3xl" />
            <div className="absolute inset-0 flex flex-col justify-end p-6">
              <p className="text-[10px] font-semibold tracking-[0.4em] text-white/70 uppercase">{p.hostName} presents</p>
              <p className="mt-2 font-display text-[2.6rem] leading-[0.95] font-black break-words" style={{ color: theme.colors.cyan }}>
                {p.name}
              </p>
              {p.lobby.message && <p className="mt-3 line-clamp-3 text-sm text-white/80">{p.lobby.message}</p>}
            </div>
          </div>
        )}
        <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/60 to-transparent" aria-hidden />
        {/* Date badge */}
        <div className="absolute left-4 top-4 flex min-w-14 flex-col items-center rounded-2xl bg-black/55 px-3 py-2 text-center backdrop-blur-md ring-1 ring-white/15">
          <span className="text-[10px] font-bold tracking-[0.2em] text-pink uppercase">{d.toLocaleDateString("en-US", { month: "short" })}</span>
          <span className="font-display text-2xl leading-none font-black">{d.getDate()}</span>
        </div>
        {p.live && (
          <span className="absolute right-4 top-4 flex items-center gap-1.5 rounded-full bg-rose-600 px-3 py-1 text-[11px] font-bold tracking-wider uppercase">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-white" aria-hidden /> Live now
          </span>
        )}
      </div>

      <div className="flex flex-col gap-2 p-5">
        <p className="text-xs font-semibold tracking-wide text-pink uppercase">
          {d.toLocaleDateString("en-US", { weekday: "short" })} · {time}
          {p.venueName ? ` · ${p.venueName}` : ""}
        </p>
        <h3 className="font-display text-xl leading-tight font-black break-words">{p.name}</h3>
        <p className="text-sm text-muted">Hosted by {p.hostName}</p>
        {p.lobby.dressCode && <p className="text-xs text-white/70">👗 {p.lobby.dressCode}</p>}
        {p.vibes.length > 0 && (
          <ul className="flex flex-wrap gap-1.5" aria-label="Vibes">
            {p.vibes.slice(0, 4).map((v) => (
              <li key={v.id} className="rounded-full bg-white/8 px-2.5 py-1 text-[11px] font-semibold ring-1 ring-white/10">
                <span aria-hidden>{v.emoji}</span> {v.label}
              </li>
            ))}
            {p.vibes.length > 4 && <li className="px-1 py-1 text-[11px] text-muted">+{p.vibes.length - 4}</li>}
          </ul>
        )}
        <div className="mt-2 flex items-center justify-between border-t border-white/10 pt-3">
          <span className="text-xs text-muted">{p.guests > 0 ? `${p.guests} in the party` : "Be the first in"}</span>
          <span className="rounded-full bg-[linear-gradient(120deg,var(--color-pink),var(--color-violet))] px-4 py-1.5 text-xs font-bold text-[var(--btn-ink)] transition group-hover:brightness-110">
            {p.live ? "Join now →" : "Add your songs →"}
          </span>
        </div>
      </div>
    </Link>
  );
}
