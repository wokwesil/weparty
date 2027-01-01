"use client";
import { useEffect, useState } from "react";
import { useToast } from "@/components/Toast";
import { apiFetch } from "@/lib/client";
import { kickbackReadiness } from "@/lib/musickit";
import type { PartySettings } from "@/lib/ranking";

/** Turns Kickback Mode on and off, and says plainly what it needs. */
export function KickbackPanel({ eventId, settings, onSaved }: { eventId: string; settings: PartySettings; onSaved: () => void }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState<"checking" | "ready" | "no-key" | "in-app">("checking");
  const on = settings.kickback;

  useEffect(() => {
    kickbackReadiness().then(setReady).catch(() => setReady("no-key"));
  }, []);

  const toggle = async () => {
    setBusy(true);
    try {
      await apiFetch(`/api/host/events/${eventId}/settings`, { method: "PATCH", json: { kickback: !on } });
      toast(on ? "Kickback Mode off" : "Kickback Mode on", "success");
      onSaved();
    } catch (e) {
      toast((e as Error).message, "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="grid gap-6 lg:grid-cols-2">
      <div className="flex flex-col gap-3">
        <button
          role="switch"
          aria-checked={on}
          disabled={busy}
          onClick={toggle}
          className="flex min-h-14 w-full items-center gap-4 rounded-2xl border border-white/10 bg-black/40 p-4 text-left"
        >
          <span className="min-w-0 flex-1">
            <span className="block text-base font-bold text-white">🔥 Kickback Mode</span>
            <span className="text-sm text-white/60">
              No DJ needed. Everybody adds songs and votes, and We Party plays the top song and fades into the next one.
              {settings.djMode && " Turning this on turns DJ Mode off."}
            </span>
          </span>
          <span className={`relative h-8 w-14 shrink-0 rounded-full transition ${on ? "bg-lime" : "bg-white/20"}`}>
            <span className={`absolute top-1 h-6 w-6 rounded-full bg-white shadow transition-all ${on ? "left-7" : "left-1"}`} />
          </span>
        </button>
        {ready === "no-key" && (
          <p className="rounded-2xl bg-amber-500/10 p-4 text-sm text-amber-100">
            Music can&apos;t play yet. We Party still needs its Apple Music key. Guests can already add songs and vote.
          </p>
        )}
        {ready === "in-app" && (
          <p className="rounded-2xl bg-amber-500/10 p-4 text-sm text-amber-100">
            Open this party in Safari or Chrome on a laptop to play the music. It can&apos;t play inside the app yet.
          </p>
        )}
        {ready === "ready" && on && <p className="rounded-2xl bg-lime/10 p-4 text-sm text-lime">Ready. Tap “Start the kickback” at the bottom of this page.</p>}
      </div>
      <div className="rounded-2xl border border-white/10 bg-black/40 p-4">
        <h2 className="text-base font-bold text-white">What you need</h2>
        <ol className="mt-2 flex list-decimal flex-col gap-2 pl-5 text-sm text-white/70">
          <li>A laptop plugged into the speakers, with this page left open.</li>
          <li>Your own paid Apple Music plan. Your guests don&apos;t need one.</li>
          <li>The QR code up where people can scan it.</li>
        </ol>
        <p className="mt-3 text-xs text-white/50">
          For house parties. Bars, clubs and paid events need their own music licenses.
        </p>
      </div>
    </section>
  );
}
