"use client";
/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { Backdrop, Wordmark } from "@/components/Brand";
import { trackStep } from "@/lib/device";
import { TermsNote } from "../join/TermsNote";
import { useJoin } from "../join/useJoin";
import { InviteIntro } from "./InviteIntro";

export function InviteForm({
  code,
  eventName,
  hostName,
  venue,
  startsAt,
  flyerUrl,
  message,
  dressCode,
  next,
  goingAs,
  onSample,
  hostHref = "/gold#how-it-works",
}: {
  code: string;
  eventName: string;
  hostName: string;
  venue: string | null;
  startsAt: string | null;
  flyerUrl: string;
  message: string | null;
  dressCode: string | null;
  /** Where an RSVP goes next. */
  next: "vibe" | "pick";
  /** Set when this phone already RSVP'd: the invite then just shows the details. */
  goingAs: string | null;
  /** The sample invite: an RSVP calls this and nothing is saved. */
  onSample?: () => void;
  /** Where "Host the party" goes: the main page, in the same look as this invite. */
  hostHref?: string;
}) {
  const router = useRouter();
  const [ig, setIg] = useState("");
  // Someone who already RSVP'd is here for the details, so they skip the intro.
  const [intro, setIntro] = useState<"play" | "skipped" | "none">(goingAs ? "none" : "play");
  const skip = useCallback(() => setIntro("skipped"), []);
  const { saved, showSaved, busy, error, join, joinSaved, useAnother } = useJoin({
    code,
    onJoined: () => router.push(`/e/${code}/${next}`),
  });

  useEffect(() => {
    if (!goingAs && !onSample) trackStep(code, "scanned");
    // Only when the invite opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code]);

  // The guest's own clock and time zone, so it is filled in on their phone.
  const [when, setWhen] = useState<string | null>(null);
  useEffect(() => {
    if (!startsAt) return;
    setWhen(new Date(startsAt).toLocaleString("en-US", { weekday: "long", month: "long", day: "numeric", hour: "numeric", minute: "2-digit" }));
  }, [startsAt]);

  return (
    <main className="relative mx-auto flex min-h-dvh max-w-md flex-col gap-4 px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-[max(1rem,env(safe-area-inset-top))]">
      <Backdrop />
      {intro === "play" && <InviteIntro eventName={eventName} onSkip={skip} />}
      <header className="text-center">
        <Wordmark />
      </header>

      <img key={intro} src={flyerUrl} alt={`${eventName} flyer`} data-intro={intro} className="invite-flyer mx-auto max-h-[44dvh] max-w-full rounded-2xl object-contain ring-1 ring-white/15" />

      <section className="text-center">
        <h1 className="font-display text-2xl font-black leading-tight break-words">{eventName}</h1>
        <p className="mt-1 text-sm break-words">
          Hosted by <b>{hostName}</b> featuring <b>We Party</b>
        </p>
        {startsAt && <p className="mt-1 min-h-5 text-sm font-semibold">{when}</p>}
        {venue && <p className="text-sm text-muted">{venue}</p>}
        {message && <p className="mt-3 text-sm text-white/90">{message}</p>}
        {dressCode && <p className="mt-2 text-sm text-muted">Dress code: <span className="text-white">{dressCode}</span></p>}
      </section>

      {goingAs ? (
        <section className="flex flex-col gap-3 text-center">
          <p className="font-semibold">You&apos;re on the list, <span className="text-pink">@{goingAs}</span></p>
          <Link href={`/e/${code}/${next}`} className="btn btn-primary w-full py-4 text-lg">SELECT SONGS</Link>
          <Link href={`/e/${code}/party`} className="tap text-sm text-muted hover:text-white">See the live queue</Link>
        </section>
      ) : showSaved && saved && !onSample ? (
        <section className="flex flex-col gap-3">
          {error && <ErrorNote text={error} />}
          <button className="btn btn-primary w-full py-4 text-lg" onClick={joinSaved} disabled={busy}>
            {busy ? "Sending your RSVP…" : <span className="truncate">RSVP AS @{saved.instagram}</span>}
          </button>
          <button className="tap text-sm text-muted hover:text-white" onClick={useAnother}>Use a different Instagram</button>
          <TermsNote action="RSVPing" />
        </section>
      ) : (
        <form
          className="flex flex-col gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (onSample) return onSample();
            join({ displayName: "", instagram: ig, photo: null });
          }}
        >
          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-semibold">Your Instagram</span>
            <span className="relative">
              <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted" aria-hidden>@</span>
              <input
                className="field pl-9"
                name="instagram"
                value={ig}
                onChange={(e) => setIg(e.target.value)}
                placeholder="yourhandle"
                autoCapitalize="none"
                autoCorrect="off"
                autoComplete="username"
                spellCheck={false}
                enterKeyHint="go"
                required
                maxLength={60}
              />
            </span>
          </label>
          {error && <ErrorNote text={error} />}
          <button className="btn btn-primary w-full py-4 text-lg" disabled={busy || !ig.trim().replace(/^@/, "")}>
            {busy ? "Sending your RSVP…" : "RSVP"}
          </button>
          <p className="text-center text-xs text-muted">
            The host and guests at this party can see your handle. We never log into your Instagram.
          </p>
          <TermsNote action="RSVPing" />
        </form>
      )}

      {/* For guests who want their own party: how We Party works, then the host sign-up right under it. */}
      <Link href={hostHref} className="tap mx-auto text-sm font-bold text-pink underline underline-offset-4 hover:text-white">
        Host the party
      </Link>
    </main>
  );
}

function ErrorNote({ text }: { text: string }) {
  return <p className="rounded-xl bg-rose-500/15 px-4 py-3 text-sm text-rose-200" role="alert">{text}</p>;
}
