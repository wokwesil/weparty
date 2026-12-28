"use client";
/* eslint-disable @next/next/no-img-element */
import { useEffect, useRef, useState } from "react";
import { useToast } from "@/components/Toast";
import { apiFetch } from "@/lib/client";
import { shareLink } from "@/lib/native";

/** A guest's own QR code for this party, so friends can scan it off their phone. */
export function ShareParty({ code, eventName, instagram }: { code: string; eventName: string; instagram: string }) {
  const toast = useToast();
  const ref = useRef<HTMLDialogElement>(null);
  const [invite, setInvite] = useState<{ url: string; qr: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isOpen, setOpen] = useState(false);

  // Keep the page behind from scrolling while the QR is up.
  useEffect(() => {
    if (!isOpen) return;
    const before = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = before;
    };
  }, [isOpen]);

  const load = async () => {
    setError(null);
    try {
      setInvite(await apiFetch(`/api/e/${code}/share`, { method: "POST", json: { kind: "open" } }));
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const open = () => {
    ref.current?.showModal();
    setOpen(true);
    load();
  };

  const send = async () => {
    if (!invite) return;
    const how = await shareLink({ title: eventName, text: `Come to ${eventName} and pick the songs with me.`, url: invite.url });
    if (how === "cancelled") return;
    if (how === "copied") toast("Link copied. Paste it to a friend.", "success");
    apiFetch(`/api/e/${code}/share`, { method: "POST", json: { kind: "sent" } }).catch(() => {});
  };

  return (
    <>
      <button type="button" onClick={open} className="btn btn-primary min-h-11 shrink-0 px-4 py-2 text-sm">
        Share
      </button>
      <dialog
        ref={ref}
        aria-labelledby="share-title"
        onClose={() => setOpen(false)}
        onClick={(e) => e.target === ref.current && ref.current.close()}
        className="m-auto max-h-[calc(100dvh-1.5rem)] w-[min(23rem,calc(100vw-2rem))] overflow-y-auto rounded-3xl border border-white/15 bg-night p-0 text-center text-white backdrop:bg-black/75"
      >
        <div className="flex flex-col gap-3 p-5">
          <p className="text-sm text-muted">@{instagram} wants you at</p>
          <h2 id="share-title" className="font-display text-2xl font-black leading-tight">{eventName}</h2>
          <div className="grid aspect-square w-full place-items-center overflow-hidden rounded-2xl bg-white text-night">
            {invite ? (
              <img src={invite.qr} alt={`QR code to join ${eventName}`} className="h-full w-full" />
            ) : error ? (
              <div className="p-6">
                <p>{error}</p>
                <button type="button" className="mt-3 min-h-11 px-4 font-semibold underline" onClick={load}>Try again</button>
              </div>
            ) : (
              <p>Making your QR code…</p>
            )}
          </div>
          <p>Let a friend scan this. They land right in the party and can start picking songs.</p>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" className="btn btn-primary min-h-12" onClick={send} disabled={!invite}>Send link</button>
            <button type="button" className="btn btn-ghost min-h-12" onClick={() => ref.current?.close()}>Done</button>
          </div>
        </div>
      </dialog>
    </>
  );
}
