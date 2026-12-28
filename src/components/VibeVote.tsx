"use client";
import { useState } from "react";
import { useToast } from "./Toast";
import { apiFetch } from "@/lib/client";
import { hapticTap } from "@/lib/native";
import type { VibeVoteResults } from "@/lib/types";
import { getVibe, VIBES } from "@/lib/vibes";

const pct = (n: number, total: number) => (total ? Math.round((n / total) * 100) : 0);

function Bars({ vote, limit, mine }: { vote: VibeVoteResults; limit: number; mine?: string | null }) {
  return (
    <ol className="flex flex-col gap-1.5" aria-label="Vibe vote results">
      {vote.results.slice(0, limit).map((r) => {
        const v = getVibe(r.id)!;
        const p = pct(r.votes, vote.total);
        return (
          <li key={r.id} className="relative overflow-hidden rounded-xl bg-white/5 px-3 py-2 text-sm">
            <span aria-hidden className="absolute inset-y-0 left-0 bg-violet/35" style={{ width: `${p}%` }} />
            <span className="relative flex items-center gap-2">
              <span aria-hidden>{v.emoji}</span>
              <span className="min-w-0 flex-1 truncate font-semibold">{v.label}{mine === r.id && <span className="text-lime"> · you</span>}</span>
              <span className="text-xs text-muted">{r.votes} · {p}%</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}

/** Guests: "What do you want to hear more of?" Pick one, change it any time. */
export function VibeVoteCard({ code, vote, mine, onVoted }: { code: string; vote: VibeVoteResults; mine: string | null; onVoted: () => void }) {
  const toast = useToast();
  const [changing, setChanging] = useState(false);
  const [busy, setBusy] = useState(false);
  const pick = async (id: string) => {
    setBusy(true);
    hapticTap();
    try {
      await apiFetch(`/api/e/${code}/vibe-vote`, { method: "POST", json: { vibe: mine === id ? null : id } });
      setChanging(false);
    } catch (e) {
      toast((e as Error).message, "error");
    } finally {
      setBusy(false);
      onVoted();
    }
  };
  const voting = !mine || changing;
  return (
    <section className="glass mb-4 rounded-3xl p-4" aria-label="Vibe vote">
      <div className="mb-3 flex items-center gap-3">
        <h2 className="min-w-0 flex-1 font-display text-base font-bold">What do you want to hear more of?</h2>
        {mine && (
          <button className="min-h-11 shrink-0 text-xs text-muted underline" onClick={() => setChanging((c) => !c)}>
            {changing ? "Results" : "Change"}
          </button>
        )}
      </div>
      {voting ? (
        <ul className="flex flex-wrap gap-2">
          {VIBES.map((v) => (
            <li key={v.id}>
              <button
                disabled={busy}
                onClick={() => pick(v.id)}
                aria-pressed={mine === v.id}
                className={`min-h-11 rounded-full px-3 text-sm font-semibold ${mine === v.id ? "bg-brand text-white" : "bg-white/10 hover:bg-white/15"}`}
              >
                <span aria-hidden>{v.emoji}</span> {v.label}
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <Bars vote={vote} limit={3} mine={mine} />
      )}
    </section>
  );
}

/** Host and DJ: turn the vote on or off, and watch the results. */
export function VibeVoteHost({ eventId, on, vote, onSaved }: { eventId: string; on: boolean; vote: VibeVoteResults | null; onSaved: () => void }) {
  const toast = useToast();
  const [saving, setSaving] = useState(false);
  const flip = async () => {
    setSaving(true);
    try {
      await apiFetch(`/api/host/events/${eventId}/settings`, { method: "PATCH", json: { vibeVote: !on } });
      toast(on ? "Vibe vote is off" : "Vibe vote is on", "success");
      onSaved();
    } catch (e) {
      toast((e as Error).message, "error");
    } finally {
      setSaving(false);
    }
  };
  return (
    <section className="glass mb-4 rounded-2xl p-3" aria-label="Vibe vote">
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <h2 className="text-sm font-bold">🗳️ Vibe vote {on && vote && <span className="text-lime">· {vote.total} vote{vote.total === 1 ? "" : "s"}</span>}</h2>
          <p className="text-xs text-muted">
            {!on
              ? "Ask the crowd: “What do you want to hear more of?” Each time you turn it on, the vote starts fresh."
              : vote
                ? vote.total === 0 ? "Guests can vote now. Results show here." : "What the crowd wants more of right now:"
                : "Ready. Guests will see it when the party starts."}
          </p>
        </div>
        <button
          role="switch"
          aria-checked={on}
          aria-label="Vibe vote"
          disabled={saving}
          onClick={flip}
          className={`min-h-11 shrink-0 rounded-full px-5 text-sm font-bold ${on ? "bg-lime text-black" : "bg-white/10 text-white"}`}
        >
          {on ? "On" : "Off"}
        </button>
      </div>
      {vote && vote.total > 0 && <div className="mt-3"><Bars vote={vote} limit={5} /></div>}
    </section>
  );
}
